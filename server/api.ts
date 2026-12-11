import { randomBytes } from "node:crypto";
import { Router, type Request, type Response } from "express";
import type { Db } from "./db.ts";
import { audit } from "./db.ts";
import { CAMPUS_PROGRAMS } from "../client/src/data/campus.generated.ts";
import { campusItems, progressId } from "../client/src/lib/progress.ts";

const programs = new Map(CAMPUS_PROGRAMS.map(program => [
  program.slug, {
    title: program.title,
    required: campusItems(program.weeks.length).map(item => progressId(program.slug, item)),
  },
]));
const allowedProgress = new Set([...programs.values()].flatMap(program => program.required));
import {
  clearLoginAttempts,
  clearSessionCookie,
  createSession,
  createUser,
  destroySession,
  findUserByEmail,
  findUserById,
  loginAllowed,
  sameOrigin,
  sessionToken,
  setSessionCookie,
  toUser,
  userFromRequest,
  verifyPassword,
  type Role,
  type User,
} from "./auth.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{1,59}$/;
const ROLES: Role[] = ["student", "faculty", "admin"];

type ProgressMap = Record<string, true>;

function fail(res: Response, status: number, error: string, extra?: object): void {
  res.status(status).json({ error, ...extra });
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

function readProgress(db: Db, userId: string): ProgressMap {
  const rows = db
    .prepare("SELECT item_id FROM progress WHERE user_id = ? AND done = 1")
    .all(userId) as { item_id: string }[];
  return Object.fromEntries(rows.map((row) => [row.item_id, true])) as ProgressMap;
}

function notify(
  db: Db,
  userId: string,
  kind: string,
  title: string,
  body: string,
): void {
  db.prepare(
    `INSERT INTO notifications (id, user_id, kind, title, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(randomBytes(10).toString("hex"), userId, kind, title, body, new Date().toISOString());
}

function credentialCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(10);
  let out = "";
  for (const byte of bytes) out += alphabet[byte % alphabet.length];
  return `ST-${out.slice(0, 5)}-${out.slice(5)}`;
}

export function createApi(db: Db): Router {
  const api = Router();

  api.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD" && !sameOrigin(req)) {
      return fail(res, 403, "Cross-site request blocked");
    }
    next();
  });

  const requireUser = (req: Request, res: Response): User | null => {
    const user = userFromRequest(db, req);
    if (!user) fail(res, 401, "Authentication required");
    return user;
  };

  api.get("/health", (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  api.post("/auth/register", (req, res) => {
    const email = text(req.body?.email, 254)?.toLowerCase() ?? "";
    const name = text(req.body?.name, 80);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!EMAIL.test(email)) return fail(res, 400, "Invalid email address");
    if (!name || name.length < 2) return fail(res, 400, "Name must have at least 2 characters");
    if (password.length < 10) return fail(res, 400, "Password must have at least 10 characters");
    if (findUserByEmail(db, email)) return fail(res, 409, "Email already registered");

    const row = createUser(db, { email, name, password });
    const { token } = createSession(db, row.id);
    setSessionCookie(res, token);
    audit(db, row.id, "auth.register", { email });
    notify(
      db,
      row.id,
      "account",
      "Cuenta creada",
      "Tu progreso, credenciales y notificaciones ya se guardan en el servidor.",
    );
    res.status(201).json({ user: toUser(row) });
  });

  api.post("/auth/login", (req, res) => {
    const email = text(req.body?.email, 254)?.toLowerCase() ?? "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const key = `${req.ip}:${email}`;

    if (!loginAllowed(key)) return fail(res, 429, "Too many attempts. Try again later.");

    const row = findUserByEmail(db, email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      audit(db, row?.id ?? null, "auth.login_failed", { email });
      return fail(res, 401, "Invalid email or password");
    }

    clearLoginAttempts(key);
    db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      row.id,
    );
    const { token } = createSession(db, row.id);
    setSessionCookie(res, token);
    audit(db, row.id, "auth.login", { email });
    res.json({ user: toUser(row) });
  });

  api.post("/auth/logout", (req, res) => {
    const token = sessionToken(req);
    if (token) destroySession(db, token);
    clearSessionCookie(res);
    res.status(204).end();
  });

  api.get("/auth/me", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    res.json({ user });
  });

  api.get("/me/progress", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    res.json({ items: readProgress(db, user.id) });
  });

  api.post("/me/progress", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;

    const items = req.body?.items;
    if (!items || typeof items !== "object" || Array.isArray(items)) {
      return fail(res, 400, "items must be an object");
    }
    const entries = Object.entries(items as Record<string, unknown>);
    if (entries.length === 0 || entries.length > 500) {
      return fail(res, 400, "items must contain between 1 and 500 entries");
    }

    const now = new Date().toISOString();
    const upsert = db.prepare(
      `INSERT INTO progress (user_id, item_id, done, updated_at) VALUES (?, ?, 1, ?)
       ON CONFLICT (user_id, item_id) DO UPDATE SET done = 1, updated_at = excluded.updated_at`,
    );
    const remove = db.prepare("DELETE FROM progress WHERE user_id = ? AND item_id = ?");

    // Validate the entire batch before writing any progress.
    for (const [id, value] of entries) {
      if (!allowedProgress.has(id)) return fail(res, 400, "Unknown progress item id");
      if (typeof value !== "boolean") return fail(res, 400, "Progress values must be boolean");
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const [id, value] of entries) {
        if (value) upsert.run(user.id, id, now);
        else remove.run(user.id, id);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    res.json({ items: readProgress(db, user.id) });
  });

  api.get("/me/credentials", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const rows = db
      .prepare(
        `SELECT code, program_slug, program_title, issued_at, revoked_at
         FROM credentials WHERE user_id = ? ORDER BY issued_at DESC`,
      )
      .all(user.id) as {
      code: string;
      program_slug: string;
      program_title: string;
      issued_at: string;
      revoked_at: string | null;
    }[];
    res.json({
      credentials: rows.map((row) => ({
        code: row.code,
        programSlug: row.program_slug,
        programTitle: row.program_title,
        issuedAt: row.issued_at,
        revoked: row.revoked_at !== null,
      })),
    });
  });

  api.post("/me/credentials", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;

    const slug = text(req.body?.programSlug, 60);
    if (!slug || !SLUG.test(slug)) return fail(res, 400, "Invalid program slug");
    const program = programs.get(slug);
    if (!program) return fail(res, 404, "Unknown program");
    const title = program.title;
    const done = readProgress(db, user.id);
    // Client-supplied titles and requiredItems never authorize issuance.
    const missing = program.required.filter(item => done[item] !== true);
    if (missing.length > 0) {
      return fail(res, 409, "Program is not complete", { missing: missing.length });
    }

    const existing = db
      .prepare("SELECT * FROM credentials WHERE user_id = ? AND program_slug = ?")
      .get(user.id, slug) as
      | { code: string; program_title: string; issued_at: string; revoked_at: string | null }
      | undefined;

    if (existing) {
      return res.json({
        credential: {
          code: existing.code,
          programSlug: slug,
          programTitle: existing.program_title,
          issuedAt: existing.issued_at,
          revoked: existing.revoked_at !== null,
        },
        created: false,
      });
    }

    const code = credentialCode();
    const issuedAt = new Date().toISOString();
    db.prepare(
      `INSERT INTO credentials (id, code, user_id, program_slug, program_title, issued_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(randomBytes(12).toString("hex"), code, user.id, slug, title, issuedAt);

    audit(db, user.id, "credential.issue", { slug, code });
    notify(
      db,
      user.id,
      "credential",
      "Credencial emitida",
      `${title} · código ${code}`,
    );

    res.status(201).json({
      credential: { code, programSlug: slug, programTitle: title, issuedAt, revoked: false },
      created: true,
    });
  });

  api.get("/credentials/:code", (req, res) => {
    const row = db
      .prepare(
        `SELECT c.code, c.program_slug, c.program_title, c.issued_at, c.revoked_at, u.name
         FROM credentials c JOIN users u ON u.id = c.user_id
         WHERE c.code = ?`,
      )
      .get(req.params.code) as
      | {
          code: string;
          program_slug: string;
          program_title: string;
          issued_at: string;
          revoked_at: string | null;
          name: string;
        }
      | undefined;

    if (!row) return fail(res, 404, "Credential not found");
    res.json({
      valid: row.revoked_at === null,
      code: row.code,
      holder: row.name,
      programSlug: row.program_slug,
      programTitle: row.program_title,
      issuedAt: row.issued_at,
    });
  });

  api.get("/me/notifications", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const rows = db
      .prepare(
        `SELECT id, kind, title, body, read_at, created_at FROM notifications
         WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
      )
      .all(user.id) as {
      id: string;
      kind: string;
      title: string;
      body: string;
      read_at: string | null;
      created_at: string;
    }[];
    res.json({
      notifications: rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        title: row.title,
        body: row.body,
        read: row.read_at !== null,
        createdAt: row.created_at,
      })),
      unread: rows.filter((row) => row.read_at === null).length,
    });
  });

  api.post("/me/notifications/read-all", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    db.prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").run(
      new Date().toISOString(),
      user.id,
    );
    res.status(204).end();
  });

  api.post("/me/notifications/:id/read", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const result = db
      .prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?")
      .run(new Date().toISOString(), req.params.id, user.id);
    if (result.changes === 0) return fail(res, 404, "Notification not found");
    res.status(204).end();
  });

  api.get("/me/export", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const credentials = db
      .prepare("SELECT code, program_slug, program_title, issued_at FROM credentials WHERE user_id = ?")
      .all(user.id);
    const notifications = db
      .prepare("SELECT kind, title, body, created_at FROM notifications WHERE user_id = ?")
      .all(user.id);
    audit(db, user.id, "account.export");
    res.json({
      exportedAt: new Date().toISOString(),
      user,
      progress: readProgress(db, user.id),
      credentials,
      notifications,
    });
  });

  api.delete("/me", (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const row = findUserById(db, user.id);
    if (!row || !verifyPassword(password, row.password_hash)) {
      return fail(res, 403, "Password does not match");
    }
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
    audit(db, null, "account.delete", { email: user.email });
    clearSessionCookie(res);
    res.status(204).end();
  });

  const requireAdmin = (req: Request, res: Response): User | null => {
    const user = requireUser(req, res);
    if (!user) return null;
    if (user.role !== "admin") {
      fail(res, 403, "Administrator role required");
      return null;
    }
    return user;
  };

  api.get("/admin/stats", (req, res) => {
    if (!requireAdmin(req, res)) return;
    const count = (sql: string): number =>
      (db.prepare(sql).get() as { n: number }).n;
    res.json({
      stats: {
        users: count("SELECT COUNT(*) AS n FROM users"),
        students: count("SELECT COUNT(*) AS n FROM users WHERE role = 'student'"),
        faculty: count("SELECT COUNT(*) AS n FROM users WHERE role = 'faculty'"),
        admins: count("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'"),
        credentials: count("SELECT COUNT(*) AS n FROM credentials WHERE revoked_at IS NULL"),
        progressItems: count("SELECT COUNT(*) AS n FROM progress WHERE done = 1"),
        activeSessions: count(
          `SELECT COUNT(*) AS n FROM sessions WHERE expires_at > '${new Date().toISOString()}'`,
        ),
        newUsers7d: count(
          `SELECT COUNT(*) AS n FROM users WHERE created_at > '${new Date(
            Date.now() - 7 * 24 * 60 * 60 * 1000,
          ).toISOString()}'`,
        ),
      },
    });
  });

  api.get("/admin/users", (req, res) => {
    if (!requireAdmin(req, res)) return;
    const rows = db
      .prepare(
        `SELECT u.id, u.email, u.name, u.role, u.created_at, u.last_login_at,
                (SELECT COUNT(*) FROM progress p WHERE p.user_id = u.id AND p.done = 1) AS done,
                (SELECT COUNT(*) FROM credentials c WHERE c.user_id = u.id) AS credentials
         FROM users u ORDER BY u.created_at DESC LIMIT 200`,
      )
      .all() as {
      id: string;
      email: string;
      name: string;
      role: Role;
      created_at: string;
      last_login_at: string | null;
      done: number;
      credentials: number;
    }[];
    res.json({
      users: rows.map((row) => ({
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
        createdAt: row.created_at,
        lastLoginAt: row.last_login_at,
        progressItems: row.done,
        credentials: row.credentials,
      })),
    });
  });

  api.patch("/admin/users/:id/role", (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const role = req.body?.role as Role;
    if (!ROLES.includes(role)) return fail(res, 400, "Invalid role");
    if (req.params.id === admin.id) return fail(res, 400, "You cannot change your own role");
    const result = db
      .prepare("UPDATE users SET role = ? WHERE id = ?")
      .run(role, req.params.id);
    if (result.changes === 0) return fail(res, 404, "User not found");
    audit(db, admin.id, "admin.role_change", { target: req.params.id, role });
    res.status(204).end();
  });

  api.use((_req, res) => fail(res, 404, "Not found"));

  return api;
}
