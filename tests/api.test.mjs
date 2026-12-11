import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../server/app.ts";
import { CAMPUS_PROGRAMS } from "../client/src/data/campus.generated.ts";
import { campusItems, progressId } from "../client/src/lib/progress.ts";
const program = CAMPUS_PROGRAMS.find(p => p.slug === "ciber-defensiva");
assert.ok(program);
const required = campusItems(program.weeks.length).map(item => progressId(program.slug,item));

const dir = mkdtempSync(path.join(tmpdir(), "secure-t-api-"));
const { server, db } = createApp({
  dbPath: path.join(dir, "test.db"),
  staticDir: path.join(dir, "missing"),
  seedAdmin: { email: "admin@secure-t.test", password: "admin-password-123" },
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

async function call(pathname, { method = "GET", body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const response = await fetch(base + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await response.text();
  return {
    status: response.status,
    data: raw ? JSON.parse(raw) : null,
    cookies: response.headers.getSetCookie?.() ?? [],
  };
}

const session = (result) => result.cookies[0]?.split(";")[0] ?? "";

test("health endpoint answers", async () => {
  const result = await call("/api/health");
  assert.equal(result.status, 200);
  assert.equal(result.data.status, "ok");
});

test("unknown API route returns JSON 404", async () => {
  const result = await call("/api/does-not-exist");
  assert.equal(result.status, 404);
  assert.equal(result.data.error, "Not found");
});

let studentCookie = "";

test("register creates a student session", async () => {
  const result = await call("/api/auth/register", {
    method: "POST",
    body: { email: "ana@secure-t.test", name: "Ana", password: "correct-horse-battery" },
  });
  assert.equal(result.status, 201);
  assert.equal(result.data.user.email, "ana@secure-t.test");
  assert.equal(result.data.user.role, "student");
  assert.equal(result.data.user.password_hash, undefined);
  studentCookie = session(result);
  assert.ok(studentCookie.startsWith("st_session="));
});

test("register rejects a duplicate email", async () => {
  const result = await call("/api/auth/register", {
    method: "POST",
    body: { email: "ana@secure-t.test", name: "Ana", password: "correct-horse-battery" },
  });
  assert.equal(result.status, 409);
});

test("register rejects a short password", async () => {
  const result = await call("/api/auth/register", {
    method: "POST",
    body: { email: "short@secure-t.test", name: "Short", password: "123" },
  });
  assert.equal(result.status, 400);
});

test("me returns the signed-in user", async () => {
  const result = await call("/api/auth/me", { cookie: studentCookie });
  assert.equal(result.status, 200);
  assert.equal(result.data.user.name, "Ana");
});

test("me rejects an anonymous request", async () => {
  const result = await call("/api/auth/me");
  assert.equal(result.status, 401);
});

test("login rejects a wrong password", async () => {
  const result = await call("/api/auth/login", {
    method: "POST",
    body: { email: "ana@secure-t.test", password: "wrong-password-123" },
  });
  assert.equal(result.status, 401);
});

test("login returns a new session", async () => {
  const result = await call("/api/auth/login", {
    method: "POST",
    body: { email: "ana@secure-t.test", password: "correct-horse-battery" },
  });
  assert.equal(result.status, 200);
  assert.ok(session(result).startsWith("st_session="));
});

test("progress round-trips through the database", async () => {
  const saved = await call("/api/me/progress", {
    method: "POST",
    cookie: studentCookie,
    body: { items: { "ciber-defensiva/semana-01": true, "ciber-defensiva/quiz": true } },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.items["ciber-defensiva/semana-01"], true);

  const removed = await call("/api/me/progress", {
    method: "POST",
    cookie: studentCookie,
    body: { items: { "ciber-defensiva/quiz": false } },
  });
  assert.equal(removed.data.items["ciber-defensiva/quiz"], undefined);

  const read = await call("/api/me/progress", { cookie: studentCookie });
  assert.deepEqual(Object.keys(read.data.items), ["ciber-defensiva/semana-01"]);
});

test("progress rejects invalid payloads", async () => {
  const result = await call("/api/me/progress", {
    method: "POST",
    cookie: studentCookie,
    body: { items: { "ciber-defensiva/semana-01": "yes" } },
  });
  assert.equal(result.status, 400);
});

test("credential is refused while the program is incomplete", async () => {
  const result = await call("/api/me/credentials", {
    method: "POST",
    cookie: studentCookie,
    body: {
      programSlug: "ciber-defensiva",
      programTitle: "Ciberdefensiva",
      requiredItems: ["ciber-defensiva/semana-01", "ciber-defensiva/semana-02"],
    },
  });
  assert.equal(result.status, 409);
  assert.equal(result.data.missing, required.length - 1);
});

test("credential rejects unknown programs and ignores shortened client requirements", async () => {
  const unknown = await call("/api/me/credentials", {
    method: "POST", cookie: studentCookie,
    body: { programSlug: "invented-course", programTitle: "Fake", requiredItems: [required[0]] },
  });
  assert.equal(unknown.status, 404);
  const shortened = await call("/api/me/credentials", {
    method: "POST", cookie: studentCookie,
    body: { programSlug: program.slug, programTitle: "Fake", requiredItems: [required[0]] },
  });
  assert.equal(shortened.status, 409);
});
test("invalid progress batch writes nothing", async () => {
  const before = await call("/api/me/progress", { cookie: studentCookie });
  const result = await call("/api/me/progress", {
    method: "POST", cookie: studentCookie,
    body: { items: { [required[1]]: true, "invented-course/quiz": true } },
  });
  assert.equal(result.status, 400);
  const after = await call("/api/me/progress", { cookie: studentCookie });
  assert.deepEqual(after.data.items, before.data.items);
});

let credentialCode = "";

test("credential is issued when every required item is done", async () => {
  await call("/api/me/progress", {
    method: "POST",
    cookie: studentCookie,
    body: { items: Object.fromEntries(required.map(id => [id, true])) },
  });
  const result = await call("/api/me/credentials", {
    method: "POST",
    cookie: studentCookie,
    body: {
      programSlug: "ciber-defensiva",
      programTitle: "Ciberdefensiva",
      requiredItems: ["ciber-defensiva/semana-01", "ciber-defensiva/semana-02"],
    },
  });
  assert.equal(result.status, 201);
  assert.equal(result.data.created, true);
  assert.equal(result.data.credential.programTitle, program.title);
  credentialCode = result.data.credential.code;
  assert.match(credentialCode, /^ST-[A-Z0-9]{5}-[A-Z0-9]{5}$/);

  const again = await call("/api/me/credentials", {
    method: "POST",
    cookie: studentCookie,
    body: {
      programSlug: "ciber-defensiva",
      programTitle: "Ciberdefensiva",
      requiredItems: ["ciber-defensiva/semana-01", "ciber-defensiva/semana-02"],
    },
  });
  assert.equal(again.status, 200);
  assert.equal(again.data.created, false);
  assert.equal(again.data.credential.code, credentialCode);
});

test("public verification resolves the credential", async () => {
  const result = await call(`/api/credentials/${credentialCode}`);
  assert.equal(result.status, 200);
  assert.equal(result.data.valid, true);
  assert.equal(result.data.holder, "Ana");
  assert.equal(result.data.programSlug, "ciber-defensiva");
});

test("public verification rejects an unknown code", async () => {
  const result = await call("/api/credentials/ST-AAAAA-BBBBB");
  assert.equal(result.status, 404);
});

test("credential issuance creates a notification", async () => {
  const result = await call("/api/me/notifications", { cookie: studentCookie });
  assert.equal(result.status, 200);
  assert.ok(result.data.notifications.some((item) => item.kind === "credential"));
  assert.ok(result.data.unread >= 1);
});

test("admin endpoints reject a student", async () => {
  const stats = await call("/api/admin/stats", { cookie: studentCookie });
  assert.equal(stats.status, 403);
  const users = await call("/api/admin/users", { cookie: studentCookie });
  assert.equal(users.status, 403);
});

let adminCookie = "";

test("admin sees platform statistics and users", async () => {
  const login = await call("/api/auth/login", {
    method: "POST",
    body: { email: "admin@secure-t.test", password: "admin-password-123" },
  });
  assert.equal(login.status, 200);
  adminCookie = session(login);

  const stats = await call("/api/admin/stats", { cookie: adminCookie });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.stats.users, 2);
  assert.equal(stats.data.stats.credentials, 1);

  const users = await call("/api/admin/users", { cookie: adminCookie });
  assert.equal(users.status, 200);
  assert.equal(users.data.users.length, 2);
});

test("admin can promote a student to faculty", async () => {
  const users = await call("/api/admin/users", { cookie: adminCookie });
  const ana = users.data.users.find((user) => user.email === "ana@secure-t.test");
  const result = await call(`/api/admin/users/${ana.id}/role`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { role: "faculty" },
  });
  assert.equal(result.status, 204);

  const me = await call("/api/auth/me", { cookie: studentCookie });
  assert.equal(me.data.user.role, "faculty");
});

test("admin cannot change their own role", async () => {
  const users = await call("/api/admin/users", { cookie: adminCookie });
  const admin = users.data.users.find((user) => user.role === "admin");
  const result = await call(`/api/admin/users/${admin.id}/role`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { role: "student" },
  });
  assert.equal(result.status, 400);
});

test("export returns the account data", async () => {
  const result = await call("/api/me/export", { cookie: studentCookie });
  assert.equal(result.status, 200);
  assert.equal(result.data.user.email, "ana@secure-t.test");
  assert.equal(result.data.credentials.length, 1);
});

test("logout destroys the session", async () => {
  const result = await call("/api/auth/logout", { method: "POST", cookie: studentCookie });
  assert.equal(result.status, 204);
  const me = await call("/api/auth/me", { cookie: studentCookie });
  assert.equal(me.status, 401);
});

test("account deletion requires the password", async () => {
  const login = await call("/api/auth/login", {
    method: "POST",
    body: { email: "ana@secure-t.test", password: "correct-horse-battery" },
  });
  const cookie = session(login);

  const wrong = await call("/api/me", {
    method: "DELETE",
    cookie,
    body: { password: "nope" },
  });
  assert.equal(wrong.status, 403);

  const deleted = await call("/api/me", {
    method: "DELETE",
    cookie,
    body: { password: "correct-horse-battery" },
  });
  assert.equal(deleted.status, 204);

  const me = await call("/api/auth/me", { cookie });
  assert.equal(me.status, 401);
});

test.after(() => {
  server.close();
  db.close();
  rmSync(dir, { recursive: true, force: true });
});
