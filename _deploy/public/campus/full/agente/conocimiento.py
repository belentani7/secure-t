"""Recuperación local del tutor: responde con material real del propio campus.

Se usa cuando no hay modelo externo disponible (modo offline, CI sin red o
presupuesto agotado). El índice `knowledge.json` se genera con
`_ops/tutores/build_knowledge.py` a partir de los documentos del repositorio;
así el tutor cita contenido propio en lugar de una respuesta genérica.
"""

from __future__ import annotations

import json
import math
import re
import unicodedata
from pathlib import Path

_DIR = Path(__file__).resolve().parent
_KNOWLEDGE = _DIR / "knowledge.json"
_TTL = {"mtime": None, "docs": [], "df": {}}

_PREFIX = {
    "es": "Según el material del campus",
    "ca": "Segons el material del campus",
    "pt": "Segundo o material do campus",
    "en": "From the campus material",
}


def _normalizar(texto: str) -> list[str]:
    texto = unicodedata.normalize("NFD", texto.lower())
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    return [t for t in re.findall(r"[a-z0-9]{3,}", texto)]


def _cargar() -> None:
    if not _KNOWLEDGE.exists():
        return
    mtime = _KNOWLEDGE.stat().st_mtime
    if _TTL["mtime"] == mtime:
        return
    try:
        docs = json.loads(_KNOWLEDGE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        docs = []
    df: dict[str, int] = {}
    for doc in docs:
        doc["_tokens"] = _normalizar(doc.get("text", "") + " " + doc.get("title", ""))
        for token in set(doc["_tokens"]):
            df[token] = df.get(token, 0) + 1
    _TTL.update(mtime=mtime, docs=docs, df=df)


def buscar(pregunta: str, limite: int = 1) -> list[dict]:
    """Devuelve los fragmentos con más solapamiento ponderado (BM25 simplificado)."""
    _cargar()
    docs = _TTL["docs"]
    if not docs:
        return []
    consulta = _normalizar(pregunta)
    if not consulta:
        return []
    total = len(docs)
    df = _TTL["df"]
    puntuados = []
    for doc in docs:
        tokens = doc["_tokens"]
        if not tokens:
            continue
        score = 0.0
        for termino in set(consulta):
            frecuencia = tokens.count(termino)
            if frecuencia:
                idf = math.log(1 + total / (1 + df.get(termino, 0)))
                score += idf * (frecuencia / (frecuencia + 1.2))
        if score > 0:
            puntuados.append((score, doc))
    puntuados.sort(key=lambda par: par[0], reverse=True)
    salida = []
    for score, doc in puntuados[:limite]:
        copia = dict(doc)
        copia["_score"] = score
        salida.append(copia)
    return salida


def respuesta_local(pregunta: str, idioma: str = "es", max_chars: int = 1200) -> str | None:
    """Respuesta citando el fragmento más relevante, o None si no hay evidencia."""
    hallados = buscar(pregunta)
    # Sin evidencia suficiente es mejor no inventar una cita poco relacionada.
    if not hallados or hallados[0].get("_score", 0) < 1.6:
        return None
    doc = hallados[0]
    texto = re.sub(r"\s+", " ", doc.get("text", "")).strip()
    if len(texto) > max_chars:
        texto = texto[:max_chars].rsplit(" ", 1)[0] + "…"
    prefijo = _PREFIX.get(idioma, _PREFIX["es"])
    fuente = doc.get("source", "")
    cita = f"**{doc.get('title') or 'Material del campus'}**"
    salida = f"{prefijo} — {cita}\n\n{texto}"
    if fuente:
        salida += f"\n\nFuente: `{fuente}`"
    return salida
