#!/usr/bin/env node
// Migración de schema compartido v43 (sección 07.3) a las lecciones de
// Secure-T (campus/cursos/*/semana-*.md).
// Añade front-matter YAML a las semanas que aún no lo tienen, con campos
// derivados del propio archivo. Los mapeos (nice_roles, cis_controls, etc.)
// se dejan en []: honestidad, no se afirma relación que no existe.
// Si una semana no tiene sección de objetivos, usa placeholder explícito.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = "C:/Users/USER/Documents/PROYECTOS/02_educacion/secure-t";
const coursesRoot = path.join(root, "campus", "cursos");

// Año derivado del mapa curricular v43 (sección 07.4), no inventado.
const YEAR_BY_SLUG = {
  "ciber-ofensiva": 3,
  "ciber-defensiva": 4,
  "ia-aplicada-segura": 5,
  "gobernanza-compliance": 4,
};

function extractObjectives(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) =>
    l.trim().toLowerCase().startsWith("## objetivos de aprendizaje")
  );
  if (start === -1) return null;
  const body = [];
  for (const l of lines.slice(start + 1)) {
    if (/^##\s/.test(l)) break;
    if (l.trim().startsWith("- ")) body.push(l.trim().slice(2).trim());
  }
  return body.filter(Boolean);
}

function stripWeekPrefix(title) {
  return title.replace(/^Semana\s+\d+\s*[:Â·-]\s*/i, "").trim();
}

let processed = 0;
let skipped = 0;

for (const slug of readdirSync(coursesRoot, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)) {
  const dir = path.join(coursesRoot, slug);
  const year = YEAR_BY_SLUG[slug] ?? 1;
  const weekFiles = readdirSync(dir)
    .filter((n) => /^semana-\d+\.md$/.test(n))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

  for (const file of weekFiles) {
    const full = path.join(dir, file);
    const text = readFileSync(full, "utf8");
    if (/^---\s*\r?\n/.test(text)) {
      skipped++;
      continue;
    }
    const weekNum = Number(file.match(/semana-(\d+)/)?.[1] ?? 0);
    const semester = weekNum <= 10 ? (year - 1) * 2 + 1 : (year - 1) * 2 + 2;
    const h1 = text.match(/^#\s+(.+)$/m);
    const rawTitle = h1 ? h1[1].trim() : file;
    const titulo = stripWeekPrefix(rawTitle);
    const objectives = extractObjectives(text);
    const id = `${slug}-${String(weekNum).padStart(2, "0")}`;
    const fm = `---
id: ${id}
titulo: ${titulo}
year: ${year}
semester: ${semester}
module: ${slug}
prerequisites: []
objectives: ${JSON.stringify(
      objectives && objectives.length
        ? objectives
        : ["Contenido de la semana (ver material completa)"]
    )}
nice_roles: []
cis_controls: []
attack_techniques: []
owasp_items: []
nist_csf: []
quiz_count: 0
estado: published
idiomas: ["es"]
---
`;
    writeFileSync(full, fm + text, "utf8");
    processed++;
  }
}

console.log(
  `Migración schema v43: ${processed} semanas con front-matter añadido, ${skipped} ya lo tenían.`
);
