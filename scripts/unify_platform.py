#!/usr/bin/env python3
"""Canonical Secure-T publication: Python unifies the built React and historical campus.
Only operates on dist/public; never deletes repository sources.
"""
from __future__ import annotations

import argparse
import html
import json
import mimetypes
import os
import posixpath
import re
from collections import Counter
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist" / "public"
SITE = "https://belentani7.github.io/secure-t"
COURSES = ("ciber-defensiva", "ciber-ofensiva", "ia-aplicada-segura", "gobernanza-compliance")
LEGACY = re.compile(r"campus/full/itinerarios/cursos/([a-z-]+)/semana-(\d{2})\.html$")
WEEK = re.compile(r"campus/full/cursos/([a-z-]+)/semana-(\d{2})\.md$")
READER = re.compile(r"estudiar/([a-z-]+)/semana-(\d{2})-(lectura|practica|evidencia)\.html$")
ROUTES = ("campus", "trust-safety", "progress", "mentor", "services", "notifications", "record", "credentials", "research", "faculty", "admin", "settings", "404")
ROUTE_INDEXES = frozenset(route + "/index.html" for route in ROUTES)
TAGS = re.compile(r'<(?:a|link|script|img|audio|source|video|form)\b[^>]*>', re.I)
ATTR = re.compile(r'(\b(?:href|src|poster|action)\s*=\s*)(["\'])(.*?)\2', re.I | re.S)
SECRET = re.compile(rb'-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}|AKIA[0-9A-Z]{16}|sk-(?:proj-)?[A-Za-z0-9_-]{32,}')
STYLE = """*{box-sizing:border-box}html{color-scheme:dark}body{margin:0;background:#071016;color:#ecf4ef;font:16px/1.6 system-ui,sans-serif}main,header,footer{max-width:1180px;margin:auto;padding:1.4rem}header{border-bottom:1px solid #28434a}a{color:#b8f36b;text-underline-offset:3px}a:focus-visible,input:focus-visible{outline:3px solid #b8f36b;outline-offset:3px}h1{font-size:clamp(2rem,6vw,4.4rem);line-height:1.06;letter-spacing:-.05em;margin:.4em 0}h2{font-size:1.3rem}nav{display:flex;flex-wrap:wrap;gap:1rem}p{max-width:75ch;color:#b9ccce}input{width:100%;padding:1rem;color:inherit;background:#10252c;border:1px solid #547579;border-radius:.5rem}section{margin:2rem 0}ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:.6rem;list-style:none;padding:0}li{padding:1rem;background:#102129;border:1px solid #25434a;border-radius:.7rem;overflow-wrap:anywhere}li small{display:block;color:#a6bdc2}li[hidden],section[hidden]{display:none}strong{color:#b8f36b}footer{border-top:1px solid #28434a}"""
SEARCH = """const q=document.querySelector('#q');const status=document.querySelector('#count');const rows=[...document.querySelectorAll('li[data-entry]')];const norm=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();function filter(){const words=norm(q.value).trim().split(/\\s+/).filter(Boolean);let n=0;for(const row of rows){row.hidden=!words.every(w=>norm(row.textContent).includes(w));if(!row.hidden)n++}for(const section of document.querySelectorAll('section[data-group]'))section.hidden=!section.querySelector('li:not([hidden])');status.textContent=n+' / '+rows.length;}q.addEventListener('input',filter);filter();"""

class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.base = ""
        self.links = []
        self.title = ""
        self.in_title = False
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "base":
            if not self.base:
                self.base = values.get("href") or ""
            return
        if tag == "title":
            self.in_title = True
        for key in ("href", "src", "poster", "action"):
            if values.get(key):
                self.links.append((tag, key, values[key]))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def local_path(value, context, site):
    if not value or value.startswith(("#", "data:", "mailto:", "tel:", "javascript:", "blob:")):
        return None
    target = urlsplit(urljoin(context, html.unescape(value)))
    origin = urlsplit(site)
    if target.netloc != origin.netloc or target.scheme != origin.scheme:
        return None
    prefix = origin.path.rstrip("/") + "/"
    path = unquote(target.path)
    if path == origin.path.rstrip("/"):
        return ""
    if not path.startswith(prefix):
        raise ValueError(f"Outside publication root: {value}")
    return path[len(prefix):]


def relative(context, target, site):
    origin = urlsplit(site)
    target = origin.path.rstrip("/") + "/" + target
    here = urlsplit(context).path
    folder = here if here.endswith("/") else posixpath.dirname(here)
    return quote(posixpath.relpath(target, folder), safe="/-._~")


def repair(source, name, site):
    doc = Document(source)
    context = urljoin(site + "/" + quote(name, safe="/"), doc.base)
    changes = 0

    def tag_rewrite(tag):
        def attr_rewrite(match):
            nonlocal changes
            key, delimiter, raw = match.groups()
            try:
                target = local_path(raw, context, site)
            except ValueError:
                return match.group(0)
            replacement = None
            if target == "campus/index.html":
                replacement = "index.html"
            elif target and target.startswith("campus/ui/"):
                replacement = target.removeprefix("campus/")
            elif target and target.startswith("campus/") and not target.startswith("campus/full/"):
                replacement = "campus/full/" + target.removeprefix("campus/")
            if replacement is None:
                return match.group(0)
            old = urlsplit(html.unescape(raw))
            new = urlunsplit(("", "", relative(context, replacement, site), old.query, old.fragment))
            changes += 1
            return key + delimiter + html.escape(new, quote=True) + delimiter
        return ATTR.sub(attr_rewrite, tag.group(0))

    source = TAGS.sub(tag_rewrite, source)
    canonical = site + "/" + quote(name, safe="/")
    source = re.sub(r'https://secure-t-nu2mj0\.freebuff\.site/[^"\'<\s]*', lambda _: canonical, source)
    return source, changes


def shell(title, body):
    return ('<!doctype html><html lang="pt"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            '<meta name="theme-color" content="#071016"><title>' + html.escape(title) +
            '</title></head><body style="margin:0"><style>' + STYLE +
            '</style>' + body + '</body></html>')


def group(name):
    if name.startswith("estudiar/"):
        return "Biblioteca curricular / Study library"
    if "/itinerarios/" in name:
        return "Itinerários históricos / Rutas históricas"
    if name.startswith("campus/full/cursos/"):
        return "Cursos / Courses"
    if name.startswith("campus/full/"):
        return "Campus, laboratórios e observatório"
    if name.startswith("conceptos/"):
        return "Conceitos / Conceptos"
    return "Plataforma / Platform"


def route_entry(entry, route, site):
    """Relocate local URLs from the compiled root document to a route directory."""
    original = site + "/index.html"
    destination = site + "/" + route + "/index.html"
    if Document(entry).base:
        raise ValueError("Unexpected base element in compiled root")
    def rewrite_tag(tag):
        def rewrite_attr(match):
            key, delimiter, raw = match.groups()
            parsed = urlsplit(html.unescape(raw))
            if parsed.scheme or parsed.netloc or not parsed.path or parsed.path.startswith("/"):
                return match.group(0)
            target = local_path(raw, original, site)
            if target is None:
                return match.group(0)
            value = urlunsplit(("", "", relative(destination, target, site), parsed.query, parsed.fragment))
            return key + delimiter + html.escape(value, quote=True) + delimiter
        return ATTR.sub(rewrite_attr, tag.group(0))
    return TAGS.sub(rewrite_tag, entry)


def materialize_routes(root, site=SITE):
    """Serve every known React route as an actual directory entry on static hosts."""
    entry = (root / "index.html").read_text(encoding="utf-8")
    if not re.search(r'\bid=["\']root["\']', entry):
        raise ValueError("Missing compiled React root")
    for route in ROUTES:
        target = root / route / "index.html"
        relocated = route_entry(entry, route, site)
        if target.exists() and target.read_text(encoding="utf-8") != relocated:
            raise ValueError("Route conflicts with an authored page: " + route)
        write(target, relocated)
    write(root / "404.html", entry)
    return len(ROUTES)


def build(root, site):
    root = root.resolve()
    url = urlsplit(site)
    if url.scheme != "https" or not url.netloc or url.username or url.password or url.query or url.fragment:
        raise ValueError("SITE_URL must be an HTTPS publication URL")
    if not (root / "index.html").is_file() or not (root / "campus/full/indice.json").is_file():
        raise ValueError("Run the React build before the Python publication stage")
    if root != DIST.resolve():
        raise ValueError("Publication stage is restricted to dist/public")
    removed = []
    for path in sorted(root.rglob("*")):
        if path.is_symlink():
            raise ValueError("Symlink in published tree: " + str(path.relative_to(root)))
        if not path.is_file():
            continue
        name = path.relative_to(root).as_posix()
        if path.suffix.lower() in {".pem", ".key", ".p12", ".pfx", ".sqlite", ".db"} or path.name.startswith(".env"):
            raise ValueError("Private file in publication: " + name)
        if path.suffix in {".py", ".pyc", ".jsx"} or path.name in {".gitignore", ".gitkeep"} or name.startswith("__manus__/"):
            path.unlink()
            removed.append(name)
        elif SECRET.search(path.read_bytes()):
            raise ValueError("Possible credential in publication: " + name)
    weeks = {(m[1], int(m[2])) for path in root.rglob("semana-*.md")
             if (m := WEEK.fullmatch(path.relative_to(root).as_posix())) and path.stat().st_size}
    expected = {(course, week) for course in COURSES for week in range(1, 21)}
    if weeks != expected:
        raise ValueError("Canonical curriculum must contain exactly 80 source weeks; reconcile explicitly before changing this gate")
    readers = set()
    fixed = 0
    archived = 0
    entries = []
    for path in sorted(root.rglob("*.html")):
        name = path.relative_to(root).as_posix()
        if name.startswith("explorar/") or name in ROUTE_INDEXES:
            continue
        source = path.read_text(encoding="utf-8")
        if m := READER.fullmatch(name):
            readers.add((m[1], int(m[2]), m[3]))
        if (m := LEGACY.fullmatch(name)) and (m[1], int(m[2])) not in weeks:
            title = Document(source).title.strip() or name
            link = relative(site + "/" + name, "estudiar/index.html", site)
            source = shell(title, '<main><h1>Material histórico / Material histórico</h1>'
                           '<p>Esta semana foi prevista no itinerário anterior, mas não possui uma fonte curricular validada nesta versão.</p>'
                           '<p>Esta semana no tiene una fuente curricular validada. No se asigna progreso ni se simula una lección.</p>'
                           '<p><a href="' + link + '">Biblioteca curricular · 80 semanas / weeks</a></p></main>')
            archived += 1
        source, count = repair(source, name, site)
        fixed += count
        if name == "campus/full/index.html" and 'id="canonical-hub"' not in source:
            source = re.sub(r'(<main\b[^>]*>)', r'\1<p id="canonical-hub"><a href="../../explorar/index.html">Catálogo unificado · Biblioteca completa</a></p>', source, count=1, flags=re.I)
        write(path, source)
        if name != "404.html":
            entries.append({"path": name, "title": Document(source).title.strip() or name,
                            "group": group(name), "historical_without_source": bool(LEGACY.fullmatch(name) and (LEGACY.fullmatch(name)[1], int(LEGACY.fullmatch(name)[2])) not in weeks)})
    if readers != {(c, w, kind) for c,w in expected for kind in ("lectura","practica","evidencia")}:
        raise ValueError("Incomplete 240-view study library")
    hub = root / "explorar"
    grouped = {}
    for entry in entries:
        grouped.setdefault(entry["group"], []).append(entry)
    sections = []
    for label, rows in sorted(grouped.items()):
        cards = "".join('<li data-entry><a href="../' + quote(e["path"], safe="/") + '">' +
                        html.escape(e["title"]) + '</a><small>' + html.escape(e["path"]) +
                        (' · histórico sem fonte / sin fuente' if e["historical_without_source"] else '') +
                        '</small></li>' for e in rows)
        sections.append('<section data-group><h2>' + html.escape(label) + '</h2><ul>' + cards + '</ul></section>')
    nav = '<nav aria-label="Plataforma">' + "".join('<a href="../' + route + '">' + label + '</a>' for route,label in (
        ("","Início / Inicio"),("campus/","Campus"),("estudiar/index.html","Biblioteca"),("trust-safety/","Trust & Safety"),
        ("progress/","Progresso"),("mentor/","Mentor"),("services/","Serviços"))) + '</nav>'
    write(hub/"index.html", shell("SECURE-T · Catálogo unificado",
        '<header><strong>SECURE-T / BELENTANI</strong>' + nav + '</header><main><h1>Campus unificado</h1>'
        '<p>Catálogo gerado em Python · Catálogo unificado · Unified campus · Campus unificat.</p>'
        '<p><strong>80</strong> semanas curriculares · <strong>240</strong> vistas de aprendizagem · '
        '<strong>' + str(archived) + '</strong> páginas históricas sem fonte, identificadas separadamente.</p>'
        '<label for="q">Buscar / Search / Cerca</label><input id="q" type="search" placeholder="SOC, IA, evidencias…" autocomplete="off">'
        '<p id="count" role="status" aria-live="polite"></p><noscript><p>O catálogo completo continua acessível sem JavaScript.</p></noscript>' +
        "".join(sections) + '</main><footer>Formação aberta · Sem acreditação oficial · Sem telemetria de pesquisa.</footer><script src="search.js" defer></script>'))
    write(hub/"search.js", SEARCH)
    write(hub/"catalog.json", json.dumps({"weeks":len(weeks),"readers":len(readers),"historical_without_source":archived,"pages":entries},ensure_ascii=False,indent=2))
    sitemap = [site + "/", site + "/explorar/"] + [site + "/" + route + "/" for route in ROUTES if route not in {"404", "admin", "settings", "record", "credentials", "notifications"}] + [site + "/" + quote(e["path"],safe="/") for e in entries if e["path"] != "index.html" and not e["historical_without_source"]]
    write(root/"sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          "\n".join("<url><loc>"+html.escape(u)+"</loc></url>" for u in sitemap) + "\n</urlset>\n")
    write(root/"robots.txt", "User-agent: *\nAllow: /\nSitemap: " + site + "/sitemap.xml\n")
    write(root/".nojekyll", "")
    route_count = materialize_routes(root, site)
    checks = verify(root, site)
    report = {"static_route_entries":route_count,"canonical_weeks":len(weeks),"study_views":len(readers),"historical_without_source":archived,
              "indexed_pages":len(entries),"links_repaired":fixed,"internal_files_excluded":len(removed),"verified_links":checks}
    write(hub/"build-report.json", json.dumps(report,indent=2))
    print(json.dumps(report,ensure_ascii=False))


def verify(root, site):
    missing = []
    count = 0
    for path in sorted(root.rglob("*.html")):
        name = path.relative_to(root).as_posix()
        doc = Document(path.read_text(encoding="utf-8"))
        context = urljoin(site + "/" + quote(name,safe="/"), doc.base)
        for tag,key,value in doc.links:
            try:
                target = local_path(value, context, site)
            except ValueError as exc:
                missing.append(f"{name}: {exc}")
                continue
            if target is None:
                continue
            count += 1
            dest = (root / target).resolve()
            if not dest.is_relative_to(root.resolve()):
                missing.append(f"{name}: path escapes site")
            elif dest.is_file() or (dest/"index.html").is_file():
                continue
            else:
                missing.append(f"{name} -> {value}")
    if missing:
        raise RuntimeError("Publication has broken links:\n" + "\n".join(missing[:60]))
    return count


def serve(root, port):
    root = root.resolve()
    if not (root/"explorar/catalog.json").is_file():
        raise ValueError("Build the unified site first")
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            self.respond(False)
        def do_HEAD(self):
            self.respond(True)
        def respond(self, head):
            parsed = urlsplit(self.path)
            requested = unquote(parsed.path)
            prefix = "/secure-t" if requested == "/secure-t" or requested.startswith("/secure-t/") else ""
            requested = requested.removeprefix(prefix) or "/"
            if requested == "/api/health":
                data = b'{"status":"ok","runtime":"python","mode":"read-only"}'
                kind = "application/json"
            else:
                name = "explorar/catalog.json" if requested == "/api/catalog" else requested.lstrip("/")
                if any(part.startswith(".") for part in name.split("/") if part):
                    self.send_error(404); return
                path = (root / name).resolve()
                if not path.is_relative_to(root):
                    self.send_error(404); return
                if path.is_dir():
                    if not parsed.path.endswith("/"):
                        location = parsed.path + "/" + ("?" + parsed.query if parsed.query else "")
                        # Preserve the mount prefix, use only a local path.
                        if not location.startswith("/") or location.startswith("//") or any(c in location for c in "\r\n"):
                            self.send_error(400); return
                        self.send_response(308)
                        self.send_header("Location", location)
                        self.send_header("Content-Length", "0")
                        self.end_headers(); return
                    path = path/"index.html"
                if not path.is_file():
                    self.send_error(404); return
                data = path.read_bytes()
                kind = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
            self.send_response(200)
            self.send_header("Content-Type",kind)
            self.send_header("Content-Length",str(len(data)))
            self.send_header("X-Content-Type-Options","nosniff")
            self.end_headers()
            if not head:
                self.wfile.write(data)
    print(f"Secure-T Python local runtime: http://127.0.0.1:{port}/secure-t/")
    ThreadingHTTPServer(("127.0.0.1",port),Handler).serve_forever()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site-url", default=os.environ.get("SITE_URL", SITE))
    parser.add_argument("--serve", action="store_true")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()
    if args.serve:
        serve(DIST,args.port)
    else:
        build(DIST,args.site_url.rstrip("/"))


if __name__ == "__main__":
    main()
