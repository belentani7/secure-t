# Créditos, licencias y procedencia

- Código de Secure-T: licencia MIT, salvo que un archivo indique otra cosa.
- `campus/vendor/fuse.min.js`: Fuse.js; conservar la atribución en `campus/vendor/FUSE-LICENSE`.
- Assets del directorio `assets/`: producidos para el proyecto o con procedencia local indicada en `assets.lock.json`.
- Xterm.js, node-pty, Pyodide, Piper y whisper.cpp: dependencias candidatas del manifiesto; no se consideran distribuidas hasta resolver commit, licencia, artefacto y SHA-256.
- Modelos y voces Piper: requieren leer y registrar el `MODEL_CARD` de cada voz antes de distribuirlos.

El manifiesto de trabajo es `tools/vendor.manifest.json`. Los estados `PENDING_FETCH`, `PENDING_CAPTURE` y `PENDING_REVIEW` son deliberados: no son una afirmación de que el binario o la fuente ya estén incorporados.
