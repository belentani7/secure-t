# AGENTS.md

## ¿Qué es este repositorio

`secure-t` es la plataforma de seguridad y campus educativo del ecosistema BELENTANI / NOIACORE / PVC-U.

## Stack

- Node.js, HTML estático, verificación de bundle
- Despliegue: Vercel

## Cómo ejecutar

1. Clonar o abrir la carpeta en el editor.
2. Abrir `index.html` directamente en el navegador.

## Despliegue

No hay configuración de despliegue activa. Verificar antes de publicar:
- HTML: `validate-html.ps1` (reglas de accesibilidad y semántica).
- Build: `verify-bundle.mjs`.

## Seguridad

- No commitear `.env`, claves ni secretos. Usar variables de entorno de usuario.
- Escaneo de secretos: `.gitleaks.toml` (gitleaks).

## Licencia

MIT (código del ecosistema © Pedro Marcos Santos Belentani).

## Idioma de documentación

Português > Español > English + Català

---
Generado automáticamente por NOIACORE forge. Revisar y completar antes de publicar.
