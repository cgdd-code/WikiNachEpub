#!/usr/bin/env python3
"""Schreibt die Bildnachweise für den README-Screenshot nach docs/images/SCREENSHOT_CREDITS.md.

Der Screenshot (tools/make_screenshot.py) zeigt im Cover-Bereich Vorschaubilder aus dem
Artikel „Pluto“ der deutschsprachigen Wikipedia. Dieses Skript fragt für alle Dateien dieses
Artikels Urheber und Lizenz über die MediaWiki-API ab (nur lesend).

    python3 tools/screenshot_credits.py

Für die Screenshots der Landing Page (site/images) mit mehreren Artikeln und HTML-Ausgabe:

    python3 tools/screenshot_credits.py --landing
"""
import argparse
import html
import json
import os
import re
import ssl
import urllib.parse
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "docs", "images", "SCREENSHOT_CREDITS.md")
LANDING_ARTICLES = ["de:Kolosseum", "de:Trevi-Brunnen", "en:Colosseum", "en:Trevi Fountain"]
LANDING_OUT = os.path.join(ROOT, "site", "credits.html")
UA = "WikiNachEpubClient/2.0 (Client-Side E-Book Generator; screenshot credits)"


def tls_context():
    """TLS mit Zertifikatsprüfung; fehlen Python eigene CA-Zertifikate (python.org-Installer auf
    macOS), wird der Zertifikatsspeicher des Systems verwendet."""
    ctx = ssl.create_default_context()
    if not ctx.get_ca_certs() and os.path.exists("/etc/ssl/cert.pem"):
        ctx.load_verify_locations("/etc/ssl/cert.pem")
    return ctx


CTX = tls_context()


def api(lang, params):
    params = {**params, "format": "json", "formatversion": "2"}
    req = urllib.request.Request(f"https://{lang}.wikipedia.org/w/api.php?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
        return json.load(r)


def plain(value):
    text = re.sub(r"<[^>]+>", "", value or "")
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def article_files(lang, article):
    files = []
    cont = {}
    while True:
        data = api(lang, {"action": "query", "generator": "images", "titles": article, "gimlimit": "max",
                    "prop": "imageinfo", "iiprop": "extmetadata|url", **cont})
        for page in data.get("query", {}).get("pages", []):
            info = (page.get("imageinfo") or [{}])[0]
            meta = info.get("extmetadata", {})
            name = page["title"].split(":", 1)[1]
            if re.search(r"\.(svg|ogg|ogv|webm|mp3|wav)$", name, re.I) and "Icon" in name:
                continue
            files.append({
                "name": name,
                "url": info.get("descriptionurl", ""),
                "artist": plain(meta.get("Artist", {}).get("value")) or "unbekannt",
                "license": plain(meta.get("LicenseShortName", {}).get("value")) or "unbekannt",
            })
        if "continue" not in data:
            break
        cont = {k: v for k, v in data["continue"].items()}
    files.sort(key=lambda f: f["name"].lower())
    return files


def write_readme_md(files, out_path, article):
    lines = [
        "# Bildnachweise zum Screenshot",
        "",
        f"Der Screenshot `docs/images/screenshot.png` zeigt im Cover-Bereich Vorschaubilder aus dem Artikel „{article}“ "
        "der deutschsprachigen Wikipedia. Die folgende Liste nennt alle Dateien dieses Artikels mit Urheber und Lizenz "
        "(Stand der Erzeugung). Maßgeblich ist jeweils die verlinkte Dateibeschreibungsseite.",
        "",
        "*Image credits for the README screenshot: all files of the German Wikipedia article “Pluto”, whose thumbnails "
        "appear in the cover section. The linked file description pages are authoritative.*",
        "",
        "Neu erzeugen: `python3 tools/screenshot_credits.py`",
        "",
        "| Datei | Urheber | Lizenz |",
        "|---|---|---|",
    ]
    for f in files:
        name = f["name"].replace("|", "\\|")
        lines.append(f"| [{name}]({f['url']}) | {f['artist'].replace('|', '/')} | {f['license']} |")
    with open(out_path, "w", encoding="utf-8") as out:
        out.write("\n".join(lines) + "\n")


def write_landing_html(groups, out_path):
    """Zweisprachige Nachweisseite für die Landing Page (gleiche Optik wie site/index.html)."""
    e = html.escape
    parts = []
    for spec, files in groups:
        lang, article = spec.split(":", 1)
        url = f"https://{lang}.wikipedia.org/wiki/{urllib.parse.quote(article.replace(' ', '_'))}"
        rows = "\n".join(
            f'<tr><td><a href="{e(f["url"])}">{e(f["name"])}</a></td><td>{e(f["artist"])}</td><td>{e(f["license"])}</td></tr>'
            for f in files)
        parts.append(f'<h2><a href="{e(url)}">{e(article)}</a> <small>({e(lang)}.wikipedia.org)</small></h2>\n'
                     f'<table><thead><tr><th>Datei / File</th><th>Urheber / Author</th><th>Lizenz / Licence</th></tr></thead>\n'
                     f'<tbody>\n{rows}\n</tbody></table>')
    page = f"""<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WikiNachEpub – Bildnachweise / Image credits</title>
<meta name="robots" content="noindex">
<style>
body {{ margin: 0; background: #e4e4df; color: #2b2b29; font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }}
main {{ max-width: 1000px; margin: 0 auto; padding: 32px 20px 64px; }}
h1, h2 {{ font-family: Georgia, "Iowan Old Style", "Times New Roman", serif; font-weight: 600; }}
h2 small {{ font: 14px system-ui, sans-serif; color: #66665f; }}
a {{ color: #1f3f73; }}
table {{ width: 100%; border-collapse: collapse; background: #efefeb; font-size: 14px; margin-bottom: 24px; }}
th, td {{ text-align: left; padding: 6px 10px; border-bottom: 1px solid #cfcfc8; vertical-align: top; overflow-wrap: anywhere; }}
th {{ background: #d9d9d3; }}
</style>
</head>
<body>
<main>
<p><a href="./">← WikiNachEpub</a></p>
<h1>Bildnachweise / Image credits</h1>
<p>Die Screenshots auf dieser Seite zeigen Vorschaubilder aus den folgenden Wikipedia-Artikeln. Aufgeführt sind alle
Dateien dieser Artikel mit Urheber und Lizenz (Stand der Erzeugung); maßgeblich ist jeweils die verlinkte
Dateibeschreibungsseite auf Wikimedia Commons bzw. Wikipedia.</p>
<p lang="en"><em>The screenshots on this site show thumbnails from the following Wikipedia articles. Listed are all files of
these articles with author and licence (as of generation); the linked file description pages are authoritative.</em></p>
{chr(10).join(parts)}
<p><small>Erzeugt mit / generated with <code>python3 tools/screenshot_credits.py --landing</code></small></p>
</main>
</body>
</html>
"""
    with open(out_path, "w", encoding="utf-8") as out:
        out.write(page)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--landing", action="store_true",
                    help="Nachweise für die Landing-Page-Screenshots nach site/credits.html schreiben")
    args = ap.parse_args()
    if args.landing:
        groups = [(spec, article_files(*spec.split(":", 1))) for spec in LANDING_ARTICLES]
        write_landing_html(groups, LANDING_OUT)
        print(f"{sum(len(f) for _, f in groups)} Dateien → {os.path.relpath(LANDING_OUT, ROOT)}")
        return
    files = article_files("de", "Pluto")
    write_readme_md(files, OUT, "Pluto")
    print(f"{len(files)} Dateien → {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main()
