#!/usr/bin/env python3
"""Genera las páginas del itinerario de 5 años de SECURE T.

Entrada: campus/itinerarios/programa-5-anos.json
Salida: campus/itinerarios/programa.html
        campus/itinerarios/programa/<slug>.html
        campus/itinerarios/programa.css

Sin dependencias: HTML estático, accesible y coherente con el campus.
"""

from __future__ import annotations

import html
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
DATOS = RAIZ / "campus" / "itinerarios" / "programa-5-anos.json"
SALIDA = RAIZ / "campus" / "itinerarios"
BASE_URL = "https://secure-t-nu2mj0.freebuff.site/campus/itinerarios"

CSS = """
:root{--paper:#eef3f0;--panel:#ffffff;--ink:#162f35;--muted:#4d6366;--accent:#8a5a32;--line:#c9d6d1;--ok:#2f6b4f;--shadow:0 1px 3px rgba(22,47,53,.10);--radius:14px}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 ui-sans-serif,system-ui,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.skip{position:absolute;left:-9999px}
.skip:focus{left:12px;top:12px;background:#fff;padding:10px 14px;border-radius:8px;z-index:50}
a{color:var(--accent);text-underline-offset:3px}
a:focus-visible,button:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-radius:6px}
header.bar{position:sticky;top:0;z-index:20;background:rgba(238,243,240,.94);border-bottom:1px solid var(--line);backdrop-filter:blur(8px)}
@supports not (backdrop-filter:blur(8px)){header.bar{background:var(--paper)}}
.bar-in{max-width:1100px;margin:0 auto;padding:12px 20px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.wordmark{font-weight:800;letter-spacing:.14em;text-decoration:none;color:var(--ink)}
.bar nav{display:flex;gap:16px;flex-wrap:wrap;font-size:.94rem}
main{max-width:1100px;margin:0 auto;padding:28px 20px 64px}
.hero{padding:20px 0 8px}
.kicker{text-transform:uppercase;letter-spacing:.16em;font-size:.75rem;color:var(--accent);font-weight:700;margin:0 0 8px}
h1{font-size:clamp(1.75rem,4vw,2.6rem);line-height:1.15;margin:.1em 0 .3em;max-width:22ch}
h2{font-size:1.45rem;margin:2.4rem 0 .6rem;line-height:1.25}
h3{font-size:1.12rem;margin:1.6rem 0 .4rem}
p.lead{font-size:1.1rem;color:var(--muted);max-width:70ch;margin:0 0 18px}
.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:22px 0 8px}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;box-shadow:var(--shadow)}
.stat b{display:block;font-size:1.45rem}
.stat span{font-size:.84rem;color:var(--muted)}
.note{background:#fff8ee;border:1px solid #e7c9a3;border-left:6px solid var(--accent);border-radius:10px;padding:14px 16px;margin:20px 0}
.year{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:18px;margin:18px 0;box-shadow:var(--shadow)}
.year > header{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:12px}
.year h2{margin:0;font-size:1.3rem}
.pill{display:inline-block;background:#e6efe9;color:var(--ok);border-radius:999px;padding:2px 10px;font-size:.76rem;font-weight:700}
.pill.new{background:#f6e8da;color:var(--accent)}
.sem{margin:14px 0 6px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;font-size:.78rem}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.card{border:1px solid var(--line);border-radius:12px;padding:14px;background:#fbfdfc}
.card h3{margin:.1rem 0 .3rem;font-size:1.02rem}
.card p{margin:0 0 8px;color:var(--muted);font-size:.94rem}
.card .meta{font-size:.8rem;color:var(--muted)}
.card a{font-weight:600}
table{width:100%;border-collapse:collapse;margin:10px 0 4px;font-size:.93rem}
caption{text-align:left;color:var(--muted);font-size:.86rem;padding-bottom:6px}
th,td{text-align:left;vertical-align:top;padding:9px 10px;border-bottom:1px solid var(--line)}
th{background:#e9f0ec;font-size:.82rem;text-transform:uppercase;letter-spacing:.05em}
tbody tr:nth-child(even){background:#fafcfb}
.wrap{overflow-x:auto}
ul.clean{padding-left:1.15rem;margin:.4rem 0 .8rem}
.meta-line{display:flex;gap:14px;flex-wrap:wrap;color:var(--muted);font-size:.9rem;margin:0 0 14px}
footer.foot{border-top:1px solid var(--line);margin-top:40px;padding:18px 20px 40px;color:var(--muted);font-size:.86rem}
footer.foot .in{max-width:1100px;margin:0 auto;display:flex;gap:12px;justify-content:space-between;flex-wrap:wrap}
@media (max-width:520px){th,td{padding:8px 6px;font-size:.86rem}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*}
"""


def e(value: object) -> str:
    return html.escape(str(value), quote=True)


def head(titulo: str, descripcion: str, canonical: str, extra: str = "") -> str:
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(titulo)}</title>
<meta name="description" content="{e(descripcion)}">
<meta name="color-scheme" content="light dark">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="{e(canonical)}">
<meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(descripcion)}">
<meta property="og:type" content="website"><meta property="og:url" content="{e(canonical)}">
<link rel="stylesheet" href="{'../programa.css' if extra else 'programa.css'}">
</head><body>"""


def barra(prefijo: str = "") -> str:
    return f"""<a class="skip" href="#main">Saltar al contenido</a>
<header class="bar"><div class="bar-in"><a class="wordmark" href="{prefijo}../index.html">✳ SECURE T</a>
<nav aria-label="Principal"><a href="{prefijo}programa.html">Programa 5 años</a><a href="{prefijo}cursos-completos.html">Cursos</a><a href="{prefijo}../">Campus</a></nav></div></header>"""


def pie(prefijo: str = "") -> str:
    return f"""<footer class="foot"><div class="in"><span><strong>SECURE T · FORMACIÓN RESPONSABLE</strong> · Entornos autorizados · Sin certificación oficial</span>
<a href="{prefijo}programa.html">Programa</a></div></footer></body></html>"""


def pagina_programa(datos: dict) -> str:
    horas = datos["horas"]
    total_cursos = sum(
        1 for anio in datos["anios"] for sem in anio["semestres"]
        for a in sem["asignaturas"] if a.get("tipo", "asignatura") == "asignatura"
    )
    total_semanas = sum(
        a.get("semanas", 0) for anio in datos["anios"] for sem in anio["semestres"]
        for a in sem["asignaturas"]
    )
    partes = [head(datos["titulo"], datos["descripcion"], f"{BASE_URL}/programa.html"), barra(), '<main id="main">']
    partes.append(f"""<section class="hero"><p class="kicker">Itinerario académico · 5 años</p>
<h1>{e(datos['titulo'])}</h1>
<p class="lead">{e(datos['descripcion'])}</p>
<div class="summary">
<div class="stat"><b>5</b><span>años · 10 semestres</span></div>
<div class="stat"><b>{total_cursos}</b><span>asignaturas con contenido</span></div>
<div class="stat"><b>{total_semanas}</b><span>semanas de programa</span></div>
<div class="stat"><b>{horas['total']:,}</b><span>horas estimadas</span></div>
</div></section>""".replace(",", "."))

    partes.append('<div class="note" role="note"><strong>Honestidad académica.</strong> Este itinerario es formación propia y verificable: no es un título universitario, no está acreditado oficialmente y no garantiza empleo. Cada asignatura declara sus fuentes, su evaluación y sus límites.</div>')

    partes.append("<h2>Principios del programa</h2><ul class='clean'>")
    for principio in datos["principios"]:
        partes.append(f"<li>{e(principio)}</li>")
    partes.append("</ul>")

    for anio in datos["anios"]:
        partes.append(f"""<section class="year" aria-labelledby="anio-{anio['anio']}">
<header><h2 id="anio-{anio['anio']}">Año {anio['anio']} — {e(anio['titulo'])}</h2><span class="pill">Año {anio['anio']}</span></header>
<p>{e(anio['focus'])}</p>""")
        for sem in anio["semestres"]:
            partes.append(f'<p class="sem">Semestre {sem["semestre"]}</p><div class="cards">')
            for asig in sem["asignaturas"]:
                tipo = asig.get("tipo", "asignatura")
                etiqueta = {"asignatura": "Asignatura", "taller": "Taller", "capstone": "Capstone"}.get(tipo, tipo)
                nueva = ' <span class="pill new">nuevo</span>' if asig.get("estado") == "nuevo" else ""
                enlace = asig.get("ruta") or f"programa/{asig['slug']}.html"
                partes.append(f"""<article class="card"><h3><a href="{e(enlace)}">{e(asig['titulo'])}</a>{nueva}</h3>
<p>{e(asig.get('descripcion', ''))}</p>
<p class="meta">{etiqueta} · {asig.get('semanas', 0)} semanas · {asig.get('horas', 0)} h</p></article>""")
            partes.append("</div>")
        partes.append("</section>")

    partes.append("""<h2>Admisión y ritmo</h2>
<p>No hay requisitos de titulación previa. Se recomienda empezar por el Año 1 aunque haya experiencia: la secuencia construye vocabulario, método y evidencia. El ritmo sugerido es una asignatura y un taller por semestre; quien trabaje a tiempo completo puede repartirla en 20 semanas.</p>
<h2>Evaluación</h2>
<div class="wrap"><table><caption>Criterios comunes a todas las asignaturas</caption>
<thead><tr><th scope="col">Componente</th><th scope="col">Peso</th><th scope="col">Qué demuestra</th></tr></thead>
<tbody>
<tr><td>Prácticas de laboratorio</td><td>35–45 %</td><td>Capacidad de ejecutar y medir en un entorno propio</td></tr>
<tr><td>Evaluaciones con explicación</td><td>20–30 %</td><td>Comprensión conceptual, no memorización</td></tr>
<tr><td>Proyecto o informe</td><td>30–40 %</td><td>Criterio, documentación y límites declarados</td></tr>
</tbody></table></div>
<h2>Qué no incluye</h2>
<ul class="clean"><li>Certificaciones de terceros (CompTIA, ISC², OffSec) que requieren examen y pago aparte.</li>
<li>Prácticas en sistemas ajenos sin autorización escrita.</li>
<li>Créditos ECTS oficiales ni reconocimiento universitario.</li></ul>""")

    partes.append("</main>")
    partes.append(pie())
    return "\n".join(partes)


def pagina_asignatura(asig: dict, anio: dict, semestre: dict) -> str:
    tipo = asig.get("tipo", "asignatura")
    etiqueta = {"asignatura": "Asignatura", "taller": "Taller", "capstone": "Capstone"}.get(tipo, tipo)
    canonical = f"{BASE_URL}/programa/{asig['slug']}.html"
    partes = [head(f"{asig['titulo']} · SECURE T", asig.get("descripcion", ""), canonical, extra="curso"), barra(prefijo="../"), '<main id="main">']
    partes.append(f"""<p class="kicker">Año {anio['anio']} · Semestre {semestre['semestre']} · {etiqueta}</p>
<h1>{e(asig['titulo'])}</h1>
<p class="lead">{e(asig.get('descripcion', ''))}</p>
<p class="meta-line"><span>{asig.get('semanas', 0)} semanas</span><span>{asig.get('horas', 0)} horas</span>
<span>Prerrequisitos: {e(', '.join(asig.get('previos', [])) or 'ninguno')}</span></p>""")

    if asig.get("ruta"):
        partes.append(f'<p><a href="{e(asig["ruta"])}">Abrir el curso completo en el campus →</a></p>')

    if asig.get("resultados"):
        partes.append("<h2>Resultados de aprendizaje</h2><ul class='clean'>")
        for resultado in asig["resultados"]:
            partes.append(f"<li>{e(resultado)}</li>")
        partes.append("</ul>")

    if asig.get("unidades"):
        partes.append("""<h2>Programa semana a semana</h2><div class="wrap"><table>
<caption>12 semanas · foco, práctica y evidencia de cada unidad</caption>
<thead><tr><th scope="col">Semana</th><th scope="col">Unidad</th><th scope="col">Foco</th><th scope="col">Práctica</th><th scope="col">Evidencia</th></tr></thead><tbody>""")
        for unidad in asig["unidades"]:
            partes.append(f"<tr><td>{unidad['s']}</td><td><strong>{e(unidad['titulo'])}</strong></td>"
                          f"<td>{e(unidad['foco'])}</td><td>{e(unidad['practica'])}</td>"
                          f"<td>{e(unidad['evidencia'])}</td></tr>")
        partes.append("</tbody></table></div>")

    if asig.get("evaluacion"):
        partes.append('<h2>Evaluación</h2><ul class="clean">')
        for item in asig["evaluacion"]:
            partes.append(f"<li>{e(item)}</li>")
        partes.append("</ul>")

    if asig.get("entregable"):
        partes.append(f"<h2>Entregable</h2><p>{e(asig['entregable'])}</p>")

    if asig.get("fuentes"):
        partes.append('<h2>Fuentes de referencia</h2><ul class="clean">')
        for fuente in asig["fuentes"]:
            partes.append(f"<li>{e(fuente)}</li>")
        partes.append("</ul>")

    partes.append('<div class="note" role="note">Laboratorios solo en equipos propios o con autorización escrita. Si no puedes completar una práctica, decláralo: el progreso se mide por evidencia, no por asistencia.</div>')
    partes.append("</main>")
    partes.append(pie(prefijo="../"))
    return "\n".join(partes)


def main() -> int:
    datos = json.loads(DATOS.read_text(encoding="utf-8"))
    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / "programa.css").write_text(CSS, encoding="utf-8")
    (SALIDA / "programa.html").write_text(pagina_programa(datos), encoding="utf-8")

    carpeta = SALIDA / "programa"
    carpeta.mkdir(exist_ok=True)
    generadas = 0
    for anio in datos["anios"]:
        for semestre in anio["semestres"]:
            for asig in semestre["asignaturas"]:
                if asig.get("unidades") or asig.get("entregable"):
                    (carpeta / f"{asig['slug']}.html").write_text(
                        pagina_asignatura(asig, anio, semestre), encoding="utf-8")
                    generadas += 1
    print(f"programa.html + {generadas} páginas de asignatura/taller")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
