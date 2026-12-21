# Verificación ejecutada

Fecha de la última ejecución: 2026-12-21 (entorno sandbox). El checkout se instaló con `pnpm install --frozen-lockfile` usando pnpm 11.25.0, Node v22.23.4 y Python 3.12.3.

| Gate | Comando | Resultado | Evidencia |
|---|---|---|---|
| Instalación reproducible | `pnpm install --frozen-lockfile` | PASS | lockfile aceptado; árbol actualizado |
| TypeScript | `pnpm run typecheck` | PASS | 80/80 semanas con front-matter válido |
| Tests Node | `node --test tests/*.test.mjs` | PASS | 16/16 |
| Tests Vitest | `pnpm test` | PASS | 25/25 |
| Bundle | `pnpm run build` + `node scripts/verify-bundle.mjs` | PASS | React + assets educativos presentes |
| Soberanía | `pnpm run audit:sovereignty` | PASS | 0 cargas remotas; 8 assets locales hashados |
| Currículo estructural | `pnpm run content:audit` | PASS estructural | 4 programas, 80 semanas, 240 vistas, 10 ítems por banco de quiz |
| Publicación Python | `python3 scripts/unify_platform.py` | PASS | 80 semanas, 240 vistas, 5.416 enlaces internos verificados |
| Runtime local | `python3 scripts/unify_platform.py --serve` + `/secure-t/api/health` | PASS | `{"status":"ok","runtime":"python","mode":"read-only"}` |

## Limitación editorial declarada

El inventario también encontró 43 de las 80 fuentes semanales por debajo del objetivo editorial de 900 palabras; el mínimo observado fue 291 palabras. Esto no se oculta ni se convierte en “reader completo” por contar una vista generada. Los bancos de quiz sí fueron ampliados a 10 preguntas explicadas por programa. El siguiente gate académico es redactar y revisar esas 43 semanas por olas, con referencias locales verificadas, antes de llamar al currículo editorialmente completo.

Los modelos grandes de voz, STT y Python WASM permanecen pendientes de Release assets propios con hash y licencia. No se commitean binarios ni se simula su disponibilidad.
