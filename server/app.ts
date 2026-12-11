
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import express from "express";
import { createApi } from "./api.ts";
import { createUser, findUserByEmail } from "./auth.ts";
import { defaultDbPath, openDb, type Db } from "./db.ts";
import { createTutor } from "./tutor.ts";

const SPA_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const LEGACY_CAMPUS_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://unpkg.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export type AppOptions = {
  dbPath?: string;
  staticDir?: string;
  seedAdmin?: { email: string; password: string; name?: string };
  db?: Db;
};

export function createApp(options: AppOptions = {}) {
  const db = options.db ?? openDb(options.dbPath ?? defaultDbPath());
  const staticPath = options.staticDir ?? path.resolve(process.cwd(), "dist", "public");

  if (options.seedAdmin) {
    const email = options.seedAdmin.email.trim().toLowerCase();
    if (!findUserByEmail(db, email)) {
      createUser(db, {
        email,
        name: options.seedAdmin.name ?? "Administrador",
        password: options.seedAdmin.password,
        role: "admin",
      });
    }
  }

  const app = express();
  const server = createServer(app);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    );
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Content-Security-Policy", SPA_CSP);
    next();
  });
  app.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  // Specific tutor route must precede the general API router's 404.
  app.post("/api/tutor", createTutor(db));
  app.use("/api", createApi(db));

  if (existsSync(staticPath)) {
    app.use(
      "/assets",
      express.static(path.join(staticPath, "assets"), { immutable: true, maxAge: "1y" }),
    );
    app.use(
      express.static(staticPath, {
        redirect: false,
        setHeaders(res, filePath) {
          const inLegacyCampus =
            filePath.includes(`${path.sep}campus${path.sep}full${path.sep}`) ||
            filePath.includes(`${path.sep}conceptos${path.sep}`) ||
            filePath.endsWith("404.html");
          if (inLegacyCampus) res.setHeader("Content-Security-Policy", LEGACY_CAMPUS_CSP);
          if (/\.html?$/i.test(filePath)) res.setHeader("Cache-Control", "no-cache");
        },
      }),
    );
    app.get("*", (_req, res) => res.sendFile(path.join(staticPath, "index.html")));
  } else {
    app.get("*", (_req, res) =>
      res
        .status(503)
        .type("text/plain")
        .send("Build the client first: npm run build"),
    );
  }

  return { app, server, db };
}
