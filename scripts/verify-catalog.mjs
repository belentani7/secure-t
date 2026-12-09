/**
 * verify-catalog.mjs — Comprueba que cada entrada de catalog.json resuelve a un
 * archivo existente en dist/ (o devuelve 200 si se le pasa una base URL).
 *
 * Uso local (sin servidor):
 *   node scripts/verify-catalog.mjs
 *
 * Uso contra un sitio desplegado:
 *   BASE=https://belentani7.github.io/secure-t/ node scripts/verify-catalog.mjs
 *
 * Sale con código 1 si cualquier entrada del catálogo falta o devuelve 404.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const BASE = process.env.BASE || null;
const catalogPath = BASE ? null : __dirname + '/../dist/public/catalog.json';

async function main() {
  const raw = readFileSync(catalogPath, 'utf8');
  const catalog = JSON.parse(raw);
  const cursos = catalog.cursos || [];
  let failures = 0;

  for (const curso of cursos) {
    const url = curso.url;
    if (BASE) {
      const res = await fetch(BASE + url, { redirect: 'manual' });
      if (res.status === 404 || res.status >= 500) {
        console.error(`404/ERROR: ${curso.id} -> ${url} (HTTP ${res.status})`);
        failures++;
      } else {
        console.log(`OK: ${curso.id} -> ${url} (HTTP ${res.status})`);
      }
    } else {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');
      const filePath = path.resolve(__dirname, '..', 'dist/public', url);
      try {
        await fs.access(filePath);
        console.log(`OK: ${curso.id} -> ${url} (archivo existe)`);
      } catch {
        console.error(`FALTA: ${curso.id} -> ${url} (no existe en dist/public)`);
        failures++;
      }
    }
  }

  console.log(`\n${cursos.length} curso(s) revisado(s), ${failures} fallo(s).`);
  process.exit(failures > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Error verificando catálogo:', err.message);
  process.exit(1);
});
