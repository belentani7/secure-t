import { readFileSync, writeFileSync } from "node:fs";
const root = "campus/cursos";
const additions = {
  "ciber-defensiva": [
    ["La evidencia más útil para ordenar eventos es...", ["un log con timestamp y zona horaria", "un pantallazo sin fecha", "un rumor", "un nombre de archivo"], 0, "La línea temporal exige marcas temporales comparables."],
    ["El principio de mínimo privilegio busca...", ["dar acceso total", "limitar permisos a lo necesario", "eliminar auditoría", "compartir cuentas"], 1, "Reduce el impacto de errores y compromisos."],
    ["Una regla de detección debe validarse contra...", ["casos reales y benignos", "sólo ataques extremos", "la intuición", "una única IP"], 0, "Los controles benignos ayudan a medir falsos positivos."],
    ["La cadena de custodia registra...", ["quién, qué, cuándo y cómo se manejó la evidencia", "sólo el nombre del analista", "el color del panel", "la contraseña"], 0, "Permite demostrar integridad y trazabilidad."]
  ],
  "ciber-ofensiva": [
    ["Antes de probar un objetivo se debe confirmar...", ["autorización y alcance", "que es popular", "que no tiene logs", "que usa Linux"], 0, "La autorización define el límite ético y legal."],
    ["Una prueba reproducible debe conservar...", ["supuestos, comandos y resultados", "sólo una captura", "credenciales reales", "datos personales"], 0, "La reproducibilidad permite revisar el hallazgo sin ampliar daño."],
    ["La divulgación responsable prioriza...", ["notificar, coordinar y minimizar exposición", "publicar secretos", "borrar evidencia", "ocultar el impacto"], 0, "La coordinación protege a usuarios y permite corregir."],
    ["El modelado de amenazas sirve para...", ["priorizar riesgos antes de explotar", "garantizar riesgo cero", "sustituir pruebas", "atribuir países"], 0, "Es una herramienta de diseño y priorización, no una prueba de atribución."]
  ],
  "ia-aplicada-segura": [
    ["Una evaluación de prompt injection debe incluir...", ["instrucciones conflictivas y contexto no confiable", "sólo prompts benignos", "contraseñas reales", "un modelo sin registro"], 0, "La amenaza nace de mezclar instrucciones con datos no confiables."],
    ["La métrica FRR mide...", ["rechazos de solicitudes permitidas", "ataques exitosos", "latencia de red", "tamaño del modelo"], 0, "False Refusal Rate captura sobrebloqueo."],
    ["Un redactor DLP determinista debe...", ["enmascarar patrones sensibles de forma reproducible", "enviar datos a un tercero", "inventar valores", "guardar secretos en logs"], 0, "La reproducibilidad permite auditar la transformación."],
    ["Un modelo local sin conexión externa reduce...", ["exfiltración por proveedor remoto", "todos los riesgos", "la necesidad de pruebas", "la responsabilidad humana"], 0, "Offline reduce una superficie, pero no elimina errores ni abuso."]
  ],
  "gobernanza-compliance": [
    ["Un control de gobernanza debe tener...", ["propietario, evidencia y periodicidad", "sólo un nombre", "una promesa", "un logo"], 0, "Sin responsable y evidencia no se puede operar ni auditar."],
    ["La proporcionalidad en Trust & Safety exige...", ["medida ajustada al riesgo y revisión", "bloqueo total siempre", "atribución automática", "opacidad"], 0, "La intervención debe ser necesaria, explicable y revisable."],
    ["Una evaluación de impacto documenta...", ["riesgos, afectados, mitigaciones y residual", "sólo el presupuesto", "la marca", "una contraseña"], 0, "Hace explícitas decisiones y riesgos remanentes."],
    ["Un registro de decisión permite...", ["reconstruir criterio, fecha y evidencia", "eliminar apelaciones", "evitar controles", "ocultar cambios"], 0, "La trazabilidad sostiene rendición de cuentas."]
  ]
};
for (const [course, items] of Object.entries(additions)) {
  const file = `${root}/${course}/quiz.json`;
  const quiz = JSON.parse(readFileSync(file, "utf8"));
  for (const [pregunta, opciones, correcta, explicacion] of items) quiz.push({ pergunta: undefined, pregunta, opciones, correcta, explicacion });
  writeFileSync(file, JSON.stringify(quiz.map(({ pergunta, ...item }) => item), null, 2) + "\n");
}
console.log("Expanded four course quiz banks to ten explained items each.");
