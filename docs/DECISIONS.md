# Decisiones de arquitectura

## 2026-12-21 — pnpm como gestor único

El repositorio declara `pnpm@11.25.0`, contiene `pnpm-lock.yaml` y el pipeline de GitHub Pages ya usa pnpm. Se eliminó la ambigüedad operativa: README, CI y Vercel usan `pnpm install --frozen-lockfile` y scripts `pnpm run`. `package-lock.json` es histórico y no forma parte del contrato.

La instalación ejecutada en este entorno observó Node `v22.23.4`, Python `3.12.3`, pnpm `11.25.0`, React `19.3.0`, TypeScript `5.9.3`, Vite `8.3.5` y Vitest `5.0.5`.

## 2026-12-21 — soberanía runtime

El runtime no puede cargar Google Fonts, CDN, Manus ni proveedores de assets. Las citas bibliográficas pueden conservar URL como texto de referencia; no se consideran recursos cargados. `scripts/audit-sovereignty.mjs` genera `_ops/sovereignty-report.json` y actualiza hashes locales en `assets.lock.json`.

## 2026-12-21 — estado curricular

La fuente canónica tiene 4 programas y 80 semanas. La publicación Python materializa 3 vistas por semana (240 vistas). `scripts/content-audit.mjs` mide además la calidad editorial por semana y no convierte una vista generada en un reader editorial de 900 palabras: cualquier déficit queda reportado.
