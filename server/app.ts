import { timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import express from "express";
import { createApi } from "./api.ts";
import { createUser, findUserByEmail } from "./auth.ts";
import { defaultDbPath, openDb, type Db } from "./db.ts";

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

  app.use("/api", createApi(db));

  // Local tutor. It is protected by SECURE_T_TUTOR_API_KEY in production.
  app.post("/api/tutor", async (req, res) => {
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const context = typeof req.body?.context === "string" ? req.body.context.slice(0, 80) : "cybersecurity";
    if (!message || message.length > 2000) {
      return res.status(400).json({ error: "Message must have 1 to 2000 characters" });
    }

    const secret = process.env.SECURE_T_TUTOR_API_KEY;
    if (process.env.NODE_ENV === "production" && !secret) {
      return res.status(503).json({ error: "Tutor is not configured for public access" });
    }
    if (secret) {
      const presented = req.get("x-secure-t-key") || "";
      const actual = Buffer.from(secret);
      const candidate = Buffer.from(presented);
      if (candidate.length !== actual.length || !timingSafeEqual(candidate, actual)) {
        return res.status(401).json({ error: "Unauthorized" });
      }
    }

    const ollamaUrl = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
    const model = process.env.OLLAMA_MODEL || "llama3.2:3b";
    const system = `You are Astra, the secure T academic mentor. Teach ${context} using Socratic questioning, evidence, safe lab boundaries, and precise feedback. Never fabricate grades, credentials, accreditation, or source citations. Escalate safety, mental-health, legal, or personal-data issues to a human faculty member.`;

    try {
      const response = await fetch(`${ollamaUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [
            { role: "system", content: system },
            { role: "user", content: message },
          ],
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error(`Ollama ${response.status}`);
      const data = (await response.json()) as { message?: { content?: string } };
      return res.json({
        reply: data.message?.content || "Vamos a convertir esa intuición en una hipótesis comprobable.",
        engine: "ollama-local",
      });
    } catch {
      return res.json({
        reply:
          "Buena pregunta. Separa la evidencia de la hipótesis y decide qué dato validarías primero. Puedes pedir una pista o abrir el laboratorio asociado.",
        engine: "safe-fallback",
      });
    }
  });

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
