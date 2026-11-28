#!/usr/bin/env python3
"""Schreibt die Bildnachweise für den README-Screenshot nach docs/images/SCREENSHOT_CREDITS.md.

Der Screenshot (tools/make_screenshot.py) zeigt im Cover-Bereich Vorschaubilder aus dem
Artikel „Pluto“ der deutschsprachigen Wikipedia. Dieses Skript fragt für alle Dateien dieses
Artikels Urheber und Lizenz über die MediaWiki-API ab (nur lesend).

    python3 tools/screenshot_credits.py
"""
import html
import json
import os
import re
import ssl
import urllib.parse
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "docs", "images", "SCREENSHOT_CREDITS.md")
API = "https://de.wikipedia.org/w/api.php"
ARTICLE = "Pluto"
UA = "WikiNachEpubClient/2.0 (Client-Side E-Book Generator; screenshot credits)"


def tls_context():
    """TLS mit Zertifikatsprüfung; fehlen Python eigene CA-Zertifikate (python.org-Installer auf
    macOS), wird der Zertifikatsspeicher des Systems verwendet."""
    ctx = ssl.create_default_context()
    if not ctx.get_ca_certs() and os.path.exists("/etc/ssl/cert.pem"):
        ctx.load_verify_locations("/etc/ssl/cert.pem")
    return ctx


CTX = tls_context()


def api(params):
    params = {**params, "format": "json", "formatversion": "2"}
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
        return json.load(r)


def plain(value):
    text = re.sub(r"<[^>]+>", "", value or "")
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def main():
    files = []
    cont = {}
    while True:
        data = api({"action": "query", "generator": "images", "titles": ARTICLE, "gimlimit": "max",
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
    lines = [
        "# Bildnachweise zum Screenshot",
        "",
        f"Der Screenshot `docs/images/screenshot.png` zeigt im Cover-Bereich Vorschaubilder aus dem Artikel „{ARTICLE}“ "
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
    with open(OUT, "w", encoding="utf-8") as out:
        out.write("\n".join(lines) + "\n")
    print(f"{len(files)} Dateien → {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main()
