# Soberanía de assets

Secure-T sirve el campus y la aplicación desde archivos del repositorio o desde artefactos controlados por el propio proyecto. El navegador no debe descargar scripts, fuentes, estilos, audio, imágenes o modelos desde CDN, Google Fonts, Manus u otros orígenes externos.

Los binarios grandes (Pyodide, Piper, whisper.cpp y modelos) no se incluyen en el checkout normal: se reservan para Release assets/LFS, se descargan a `_vendor/` ignorado y se fijan mediante SHA-256. Hasta que exista una URL de Release propia y un hash verificado, su estado es `PENDING_FETCH`; no se presentan como instalados.

El gate ejecutable es:

```powershell
node scripts/audit-sovereignty.mjs
pwsh -File tools/fetch-assets.ps1 -ScanOnly
```

Las URLs bibliográficas de `recursos.md` y documentación se conservan como citas, pero nunca se usan como `src`, `href` de recursos, `@import`, `fetch`, `script`, `iframe` o conexiones automáticas del runtime. La política local permite únicamente el propio origen y servicios explícitamente locales (`127.0.0.1`/`localhost`, incluido Ollama opcional).
