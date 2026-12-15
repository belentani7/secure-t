# Secure-T · Indicadores curriculares

Desde la raíz del repositorio con Python 3.11 o posterior

```sh
python tools/campus-bi/campus_bi.py --summary
```

Para usar el servidor MCP por entrada y salida estándar, configura en tu cliente el ejecutable `uv` y los argumentos `run`, `--script` y la ruta absoluta a `campus_bi.py`. El primer arranque instala el SDK MCP en un entorno aislado. La prueba abre una sesión real, descubre las herramientas y consulta ambas.

```sh
uv run --script tools/campus-bi/verify.py
```

- **curriculum_summary** agrupa las asignaturas de `campus/itinerarios/programa-5-anos.json` por año y estado. Si falta el estado se indica `sin_declarar`. Las horas son las previstas en el plan.
- **course_coverage** contrasta cada semana de `campus/itinerarios/curso-manifest.json` con los Markdown locales, cuenta preguntas y comprueba la presencia de los materiales. Un archivo con contenido puede requerir revisión pedagógica.

Ambas consultas son de solo lectura y sin parámetros. Los datos se calculan sobre la copia local del campus. Se excluyen expedientes, calificaciones y conexiones a servicios externos.
