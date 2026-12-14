# AGENTS.md — secure-t

## ¿Qué es este repositorio?

`secure-t` es la plataforma de seguridad y campus educativo del ecosistema BELENTANI / NOIACORE / PVC-U: aplicación React con campus formativo en español (4 programas, 80 semanas, 32 recursos generados desde `campus/`).

## Stack real

- React 19.3 + Vite 8 + TypeScript 5.6 + Tailwind CSS 4 (`client/`, alias `@` → `client/src`, `@shared` → `shared`)
- API Express 4 en `server/` con SQLite (`node:sqlite`), sesiones con cookie HttpOnly y contraseñas con `scrypt`
- Vitest 5 para tests unitarios; `node --test` para integridad y API en `tests/`
- Despliegue: Vercel (`vercel.json`, salida `dist/public`, rewrites SPA para las 11 rutas). La API necesita un host Node (`npm start`)

## Cómo ejecutar

```bash
npm ci --no-audit --no-fund --legacy-peer-deps
npm run dev          # genera datos del campus, sincroniza superficies estáticas y levanta Vite
npm run build        # ídem + vite build -> dist/public
npm run typecheck    # tsc --noEmit (regenera el currículo antes)
npm test             # vitest run
npm run quality:check  # typecheck + tests node + vitest + build + verify-bundle (puerta completa)
npm start              # API + cliente compilado en http://localhost:3000
bash scripts/e2e-check.sh  # registro, progreso, credencial y verificación reales
```

`npm run dev`/`build`/`test`/`typecheck` regeneran siempre `client/src/data/campus.generated.ts` desde `campus/` vía `scripts/generate-campus-data.mjs`; no editar ese archivo a mano.

## Estructura

- `client/src/` — aplicación (páginas, i18n en `locales/`, datos generados)
- `server/` — `db.ts` (esquema SQLite), `auth.ts` (scrypt, sesiones), `api.ts` (rutas), `app.ts` (Express + estáticos)
- `data/secure-t.db` — base de datos local, ignorada por Git
- `campus/`, `conceptos/`, `academic/`, `education/`, `ui/` — material formativo; `scripts/sync-campus.mjs` lo publica en `client/public`
- `scripts/verify-bundle.mjs` — verifica bundle React real, assets existentes y rutas del campus en `dist/public`
- `tests/*.test.mjs` — integridad de despliegue, entrada React y reproducibilidad (20261121)

## Despliegue

Vercel: `installCommand: npm ci --legacy-peer-deps`, `buildCommand: npm run build && node scripts/verify-bundle.mjs`, `outputDirectory: dist/public`. `vercel.json` incluye rewrites de `/campus`, `/progress`, `/mentor`, `/services`, `/notifications`, `/record`, `/credentials`, `/research`, `/faculty`, `/admin`, `/settings` a `index.html` y cabeceras de seguridad (CSP, HSTS, nosniff, frame-ancestors vía X-Frame-Options). La publicación real en Vercel no queda verificada solo por existir `vercel.json` (ver README).

## Seguridad

- No commitear `.env`, claves ni secretos; plantilla en `.env.example`. Escaneo: `.gitleaks.toml`.
- `.gitignore` impide que entren `dist/`, `node_modules/` y archivos `.env` privados.

## Limitaciones (declaradas en README)

Pantallas de demostración del producto; IA, credenciales, autenticación y notificaciones reales requieren integraciones externas. No se emiten diplomas oficiales. Los tests de compilación no sustituyen la navegación visual.

## Licencia

MIT (código del ecosistema © Pedro Marcos Santos Belentani).

## Idioma de documentación

Português > Español > English + Català


---

## Stack GK aplicado (gk.txt) — especificación complementaria

Este repositorio sigue el dossier `C:\Users\USER\Desktop\gk.txt` (Python 3.15 + WebGL/WebGPU + MCP + bases de datos + big data de sonido). Resumen normativo:

### Frontend / WebGL
- TypeScript / ES Modules; Three.js r187+ con WebGPURenderer -> fallback WebGL2.
- Shaders GLSL ES 3.00 / WGSL (TSL). Texturas KTX2 (Basis Universal); geometría GLB (glTF 2.0/2.1) + Meshopt/Draco.
- Presupuestos UHD 620: <100-150k triángulos visibles, <100 draw calls, KTX2 <=2048^2.

### Backend / Python
- Python 3.12+ (objetivo 3.15: lazy imports, UTF-8 por defecto, free-threading opcional); uv gestiona dependencias.
- FastAPI/Starlette + Pydantic v2 en APIs; validación en frontera.

### Agentes / MCP
- MCP Python SDK v2.3.0 (MCPServer, mcp-types, OpenTelemetry); protocolo MCP 2026-07-28 stateless.
- Transportes stdio (local) y Streamable HTTP (remoto con auth).

### Datos / Big Data
- SQLite (.db, WAL) para estado/OLTP; DuckDB (.duckdb) para analítica; PostgreSQL+pgvector en producción.
- LanceDB/Qdrant para embeddings (CLAP 512d); Parquet (Zstd) y Arrow IPC zero-copy para intercambio columnar.
- WebDataset (.tar shards) para datasets multimedia masivos.

### Audio / DSP
- Web Audio API + AudioWorklet (128 muestras @48 kHz); PannerNode HRTF.
- Salida web: Opus 96 kbps (~0.7-1.4 MiB/min); archivo: FLAC (-8) desde WAV/BWF 44.1/48 kHz 24-bit.
- Loudness: loudnorm I=-14 LUFS, TP=-1.5 dBTP (Spotify). Fórmula: bytes=sr*ch*(bits/8)*seg.
- Python: librosa, soundfile, pyloudnorm, ffmpeg; features mel/MFCC/CLAP.

### Seguridad
- Nunca commitear .env, *.pem, id_rsa*; gitleaks obligatorio (ver hygiene.yml / .gitleaks.toml).
- Secrets solo en variables de entorno de usuario (Windows); citar nombre + últimos 4 chars.
