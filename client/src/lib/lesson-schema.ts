/**
 * Schema compartido de lección (BELENTANI OMEGA v43, sección 07.3).
 *
 * Es la fuente de verdad para el front-matter YAML de cada lección en
 * `campus/cursos/<slug>/semana-<n>.md`. Ninguna lección se publica sin este
 * completo y válido. Se valida en build (generate-campus-data.mjs).
 *
 * Campos obligatorios salvo que se indique lo contrario. Arrays vacíos están
 * permitidos (no se inventan relaciones que no existen en el material).
 */
export type LessonLab = {
  /** Plataforma de laboratorio autorizada (p. ej. TryHackMe, PortSwagger, propia). */
  plataforma: string;
  /** Alcance autorizado del laboratorio (solo activos propios o plataformas permitidas). */
  alcanceAutorizado: string;
};

export type LessonEstado = "draft" | "review" | "published";

export type LessonSchema = {
  /** Identificador único de la lección (ej. "ofensiva-01"). */
  id: string;
  /** Título de la lección. */
  titulo: string;
  /** Año del itinerario (1-5). */
  year: number;
  /** Semestre (1-10). */
  semester: number;
  /** Módulo/curso al que pertenece (slug del curso en campus/cursos). */
  module: string;
  /** Prerrequisitos (ids de lecciones previas). */
  prerequisites: string[];
  /** Objetivos de aprendizaje con verbos observables (taxonomía de Bloom). */
  objectives: string[];
  /** Roles NIST NICE SP 800-181r1 mapeados. */
  nice_roles: string[];
  /** Controles CIS v8.1 mapeados. */
  cis_controls: string[];
  /** Técnicas MITRE ATT&CK mapeadas (solo si la lección las trata). */
  attack_techniques: string[];
  /** Ítems OWASP Top 10 / LLM v2.0 mapeados (solo si la lección los trata). */
  owasp_items: string[];
  /** Funciones NIST CSF 2.0 mapeadas. */
  nist_csf: string[];
  /** Laboratorio asociado (opcional; solo alcance autorizado). */
  lab?: LessonLab;
  /** Número de ítems del quiz de esta lección. */
  quiz_count: number;
  /** Estado de publicación. */
  estado: LessonEstado;
  /** Idiomas disponibles para esta lección. */
  idiomas: string[];
};

export type LessonFrontMatter = LessonSchema & {
  /** Ruta al archivo fuente de la lección. */
  source: string;
  /** Errores de validación (vacío si es válida). */
  errors: string[];
};

/**
 * Parsea un bloque de front-matter YAML delimitado por `---` al inicio del
 * markdown. Sin dependencias externas (regex sobre el bloque, parseo clave:valor
 * sencillo para los tipos usados aquí: string, number, boolean, array).
 */
export function parseLessonFrontMatter(raw: string): LessonFrontMatter {
  const errors: string[] = [];
  let body = raw;
  let front: Record<string, unknown> = {};

  const fmMatch = raw.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n/);
  if (fmMatch) {
    body = raw.slice(fmMatch[0].length);
    const block = fmMatch[1];
    for (const line of block.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const sep = trimmed.indexOf(":");
      if (sep === -1) continue;
      const key = trimmed.slice(0, sep).trim();
      const rawValue = trimmed.slice(sep + 1).trim();
      let value: unknown = rawValue;
      if (rawValue.startsWith("[") && rawValue.endsWith("]")) {
        try {
          const parsed: unknown = JSON.parse(rawValue);
          value = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          const inner = rawValue.slice(1, -1).trim();
          value = inner
            ? inner
                .split(",")
                .map((v) => v.trim().replace(/^"|"$/, ""))
                .filter(Boolean)
            : [];
        }
      } else if (rawValue === "true" || rawValue === "false") {
        value = rawValue === "true";
      } else if (!isNaN(Number(rawValue)) && rawValue !== "") {
        value = Number(rawValue);
      } else if ((rawValue.startsWith('"') && rawValue.endsWith('"')) || (rawValue.startsWith("'") && rawValue.endsWith("'"))) {
        value = rawValue.slice(1, -1);
      }
      front[key] = value;
    }
  }

  const schema: LessonSchema = {
    id: (front.id as string) ?? "",
    titulo: (front.titulo as string) ?? "",
    year: (front.year as number) ?? 0,
    semester: (front.semester as number) ?? 0,
    module: (front.module as string) ?? "",
    prerequisites: Array.isArray(front.prerequisites) ? (front.prerequisites as string[]) : [],
    objectives: Array.isArray(front.objectives) ? (front.objectives as string[]) : [],
    nice_roles: Array.isArray(front.nice_roles) ? (front.nice_roles as string[]) : [],
    cis_controls: Array.isArray(front.cis_controls) ? (front.cis_controls as string[]) : [],
    attack_techniques: Array.isArray(front.attack_techniques)
      ? (front.attack_techniques as string[])
      : [],
    owasp_items: Array.isArray(front.owasp_items) ? (front.owasp_items as string[]) : [],
    nist_csf: Array.isArray(front.nist_csf) ? (front.nist_csf as string[]) : [],
    lab: front.lab && typeof front.lab === "object" ? (front.lab as LessonLab) : undefined,
    quiz_count: (front.quiz_count as number) ?? 0,
    estado: ["draft", "review", "published"].includes(front.estado as string)
      ? (front.estado as LessonEstado)
      : "draft",
    idiomas: Array.isArray(front.idiomas) ? (front.idiomas as string[]) : [],
  };

  // Validación obligatoria.
  if (!schema.id) errors.push("id es obligatorio");
  if (!schema.titulo) errors.push("titulo es obligatorio");
  if (!schema.year || schema.year < 1 || schema.year > 5)
    errors.push("year debe estar entre 1 y 5");
  if (!schema.semester || schema.semester < 1 || schema.semester > 10)
    errors.push("semester debe estar entre 1 y 10");
  if (!schema.module) errors.push("module es obligatorio");
  if (!Array.isArray(schema.objectives) || schema.objectives.length === 0)
    errors.push("objectives debe tener al menos un objetivo");
  if (schema.quiz_count < 0) errors.push("quiz_count no puede ser negativo");

  return { ...schema, source: "", errors };
}

/**
 * Valida un objeto LessonSchema completo (incluye source). Devuelve errores.
 */
export function validateLesson(sm: Partial<LessonSchema> & { source?: string }): string[] {
  const errors: string[] = [];
  if (!sm.id) errors.push("id es obligatorio");
  if (!sm.titulo) errors.push("titulo es obligatorio");
  if (!sm.year || sm.year < 1 || sm.year > 5) errors.push("year fuera de rango (1-5)");
  if (!sm.semester || sm.semester < 1 || sm.semester > 10)
    errors.push("semester fuera de rango (1-10)");
  if (!sm.module) errors.push("module es obligatorio");
  if (!Array.isArray(sm.objectives) || sm.objectives.length === 0)
    errors.push("objectives vacío");
  return errors;
}
