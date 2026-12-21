import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const root = process.cwd();
const runtimeRoots = ["client", "campus", "public", "assets", "conceptos", "dist/public"];
const extensions = new Set([".html", ".css", ".js", ".mjs", ".ts", ".tsx", ".json", ".svg"]);
const ignored = [/node_modules/, /dist\//, /_deploy\//, /package-lock\.json$/, /pnpm-lock\.yaml$/, /\.git\//, /client\/public\/__manus__\//];
const remote = /https?:\/\/[^\s"'<>`)]+/gi;
const forbidden = /(?:manus\.(?:space|im|app|computer)|files\.manus|cdn\.tailwindcss\.com|unpkg\.com|jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|freebuff\.site)/i;
const local = /^(?:https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?|https?:\/\/secure-t\.vercel\.app|https?:\/\/belentani7\.github\.io\/secure-t)/i;

function walk(dir) {
  const out = [];
  if (!statSafe(dir)) return out;
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (ignored.some((rx) => rx.test(file))) continue;
    const st = statSafe(file);
    if (!st) continue;
    if (st.isDirectory()) out.push(...walk(file));
    else if (extensions.has(path.extname(file).toLowerCase())) out.push(file);
  }
  return out;
}
function statSafe(file) { try { return statSync(file); } catch { return null; } }
function rel(file) { return path.relative(root, file).replaceAll(path.sep, "/"); }
function digest(file) { return createHash("sha256").update(readFileSync(file)).digest("hex"); }

const findings = [];
for (const file of runtimeRoots.flatMap((dir) => walk(path.join(root, dir)))) {
  const name = rel(file);
  const text = readFileSync(file, "utf8");
  if (forbidden.test(text)) findings.push({ file: name, kind: "FORBIDDEN_PROVIDER", value: "provider marker" });
  // Bibliographic URLs are allowed as inert data/citations. Only active resource
  // loads are runtime dependencies and therefore fail the sovereign gate.
  const active = /(?:\b(?:src|poster|action)\s*=|<link\b[^>]*\bhref\s*=)\s*["'](https?:\/\/[^"']+)|@import\s+url\(\s*["']?(https?:\/\/[^\s"')]+)|(?:fetch|import)\(\s*["'](https?:\/\/[^"']+)/gi;
  for (const match of text.matchAll(active)) {
    const value = match.slice(1).find(Boolean);
    if (value && !local.test(value)) findings.push({ file: name, kind: "REMOTE_RUNTIME_URL", value });
  }
  if (/(?:manus\.(?:space|im|app|computer)|files\.manus)/i.test(text)) findings.push({ file: name, kind: "MANUS_REFERENCE", value: "provider marker" });
}

mkdirSync(path.join(root, "_ops"), { recursive: true });
const report = { generated_at: new Date().toISOString(), policy: { remote_runtime_urls: 0, sha256: true }, findings };
writeFileSync(path.join(root, "_ops", "sovereignty-report.json"), JSON.stringify(report, null, 2) + "\n");
const lockPath = path.join(root, "assets.lock.json");
const tracked = ["assets/favicon.svg", "assets/a11y.css", "assets/brand.css", "assets/css/styles.css", "assets/css/variables.css", "assets/js/app.js", "public/belentani-edu-terminal.js", "campus/vendor/fuse.min.js"];
const files = tracked.filter((name) => statSafe(path.join(root, name))).map((name) => ({ path: name, sha256: digest(path.join(root, name)), bytes: statSafe(path.join(root, name)).size, status: "VERIFIED", source_url: "local repository", license: name.includes("fuse") ? "Apache-2.0 (see campus/vendor/FUSE-LICENSE)" : "project-owned" }));
const existing = statSafe(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : {};
writeFileSync(lockPath, JSON.stringify({ manifest: "secure-t · sovereign runtime v1", generated_at: new Date().toISOString(), policy: { hash_algorithm: "sha256", runtime_remote_urls: "forbidden", allowed_local_origins: ["self", "http://127.0.0.1:11434", "http://localhost:*"] }, files, pending: existing.pending ?? [], repos: existing.repos ?? [] }, null, 2) + "\n");
if (findings.length) { console.error(`SOVEREIGNTY FAIL: ${findings.length} runtime findings`); for (const item of findings.slice(0, 80)) console.error(`${item.kind} ${item.file}: ${item.value}`); process.exit(1); }
console.log(`SOVEREIGNTY PASS: ${files.length} local assets hashed; 0 remote runtime URLs`);
