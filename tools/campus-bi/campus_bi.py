# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp>=1.12,<2"]
# ///
"""Secure-T · Local read-only curricular metrics, served via MCP stdio."""

import json
import re
import sys
from collections import Counter
from pathlib import Path

CAMPUS = Path(__file__).resolve().parents[2] / "campus"


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def curriculum_summary() -> dict:
    """Summarize declared subjects, statuses and hours of the five-year plan."""
    plan = read(CAMPUS / "itinerarios/programa-5-anos.json")
    rows = []
    for year in plan["anios"]:
        semesters = year["semestres"]
        subjects = [item for term in semesters for item in term["asignaturas"]]
        rows.append({
            "year": year["anio"],
            "semesters": len(semesters),
            "subjects": len(subjects),
            "status": dict(Counter(item.get("estado", "sin_declarar") for item in subjects)),
        })
    return {"declared_hours": plan["horas"], "years": rows}


def course_coverage() -> dict:
    """Count nonempty week files, quiz items and assessment materials by listed course."""
    courses = read(CAMPUS / "itinerarios/curso-manifest.json")["courses"]
    rows = []
    for course in courses:
        slug = course["slug"]
        if not re.fullmatch(r"[a-z0-9-]+", slug):
            raise ValueError("Invalid course identifier")
        folder = CAMPUS / "cursos" / slug
        if not folder.resolve().is_relative_to(CAMPUS.resolve()):
            raise ValueError("Invalid course folder")

        def present(name):
            path = folder / name
            return path.is_file() and not path.is_symlink() and bool(
                path.read_text(encoding="utf-8-sig").strip()
            )

        weeks = sorted(set(course["weeks"]))
        missing = [w for w in weeks if not present(f"semana-{w:02d}.md")]
        quiz = read(folder / "quiz.json") if present("quiz.json") else []
        rows.append({
            "course": slug,
            "weeks_expected": len(weeks),
            "weeks_present": len(weeks) - len(missing),
            "missing_weeks": missing,
            "quiz_items": len(quiz),
            "materials": {
                name: present(name + ".md")
                for name in ("laboratorio", "examen", "rubrica", "glosario", "recursos")
            },
        })
    return {"courses": rows}


if __name__ == "__main__":
    if "--summary" in sys.argv:
        print(json.dumps([curriculum_summary(), course_coverage()], ensure_ascii=False))
    else:
        from mcp.server.fastmcp import FastMCP

        server = FastMCP("Secure-T Campus BI")
        server.tool()(curriculum_summary)
        server.tool()(course_coverage)
        server.run(transport="stdio")
