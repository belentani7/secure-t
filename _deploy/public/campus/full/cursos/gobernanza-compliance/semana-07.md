---
id: gobernanza-compliance-07
titulo: Riesgo de terceros y supply chain
year: 4
semester: 7
module: gobernanza-compliance
prerequisites: []
objectives: ["Contenido de la semana (ver material completa)"]
nice_roles: []
cis_controls: []
attack_techniques: []
owasp_items: []
nist_csf: []
quiz_count: 0
estado: published
idiomas: ["es"]
---
# Semana 7: Riesgo de terceros y supply chain

Curso: [Gobernanza y Compliance Digital](../syllabus.md) · Semana 7 de 20

## LECTURA: Teoria: Riesgo de terceros y supply chain

Contenido teorico detallado para riesgo de terceros y supply chain. Incluye frameworks, comandos y referencias.

## EJERCICIO: Practica guiada: Riesgo de terceros y supply chain

Ejercicio paso a paso (8-10 pasos) con comandos exactos, salidas esperadas y troubleshooting para riesgo de terceros y supply chain.

## CASO: Caso real: Riesgo de terceros y supply chain

Analisis de incidente real donde riesgo de terceros y supply chain fue factor clave. Lecciones aprendidas.

## 🎯 Objetivo de la semana

Gobernar el riesgo de terceros y la cadena de suministro antes de que el proveedor sea el titular de tu incidente.

## 📖 Lectura principal

Tu superficie de ataque incluye la de tus proveedores: el CDN que te sirve, el SaaS que procesa, la biblioteca que importas. El mínimo viable de terceros: inventario con criticidad (¿qué pasa si cae?, ¿qué datos ve?), cláusulas de seguridad y notificación (tiempo máximo para avisarte de su incidente — sin cláusula, te enteras por la prensa), y plan de salida (los datos recuperables en formato abierto; el lock-in es un riesgo de continuidad). Para software: SBOM — la lista de ingredientes — y política de actualización por severidad. El test de la madurez: simula 'tu proveedor principal lleva 48h caído' y observa si alguien sabe qué hacer sin improvisar; si la respuesta es una llamada a una persona, tienes una anécdota, no un plan.

## 🛠️ Práctica guiada

Inventario de 6 terceros reales de la plataforma (GitHub, CDN, DNS, fonts…): criticidad, datos que ven, cláusula de notificación (existe/no), y plan B. Redacta la cláusula de seguridad que les exigirías (media página) y la política de SBOM mínima.

---
[Volver al syllabus](../syllabus.md)

## Recursos abiertos

- Fuente verificada del contenido del curso.

---
[Volver al syllabus](../syllabus.md)
