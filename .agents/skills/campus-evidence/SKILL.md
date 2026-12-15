---
name: campus-evidence
description: Crear y probar una práctica evaluable y accesible en Secure T a partir de una semana curricular.
---

# De la lección a la evidencia

1. Localiza la semana en campus/cursos y lee objetivos, ejercicios y criterios de corrección. Mantén una única fuente Markdown para lectura, práctica y cuaderno.
2. En campus/workstation/turno.json crea un caso ficticio de defensa, privacidad o uso responsable de IA. Asigna el siguiente id consecutivo. Incluye una pregunta con contexto, explicación, tres registros y tres actuaciones. Solo un registro debe ser decisivo. Indica los índices evidence y action desde cero. Alterna la posición de las opciones correctas. Vincula course a un directorio con index.html.
3. Resuelve el caso sin consultar la clave. Si dos opciones se justifican, aclara el contexto. Explica qué demuestra la prueba y qué queda por comprobar. Evita información personal y acreditaciones ficticias.
4. Mantén fondo verde petróleo, papel claro, acento ámbar y controles nativos. Usa encabezados descriptivos, enlaces HTML y foco visible. Comprueba 360 px, teclado, zoom, error y retorno al curso.
5. Ejecuta npm run quality:check y python tools/campus-bi/campus_bi.py --summary. Con Chrome y Playwright disponibles arranca npm start con PORT=43127. Ejecuta node scripts/guard-smoke.cjs y node scripts/guard-reader-check.cjs. Actualiza recuentos en interfaz y pruebas al ampliar la serie. Verifica recarga, descarga y funcionamiento sin API.
6. Revisa títulos, descripción y enlaces rastreables. Cuando haya datos de campo, comprueba el percentil 75 en móvil y escritorio por separado. Objetivos LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1.

Referencias
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://web.dev/articles/vitals
- https://developers.google.com/search/updates
