#!/usr/bin/env python3
"""Prüft die Landing Page (site/) ohne Netzzugriff.

- Jede lokal verlinkte Datei existiert (bei Screenshots mit data-shot beide Sprachvarianten),
  und keine Datei unter site/ ist leer (0 Bytes – so sah das kaputte Pages-Deployment aus).
- width/height jedes Screenshots stimmen mit der echten Bildgröße überein, bei anderen Bildern
  das Seitenverhältnis (sonst Layoutsprünge).
- Das JSON-LD ist gültiges JSON, und softwareVersion entspricht APP.version der App.
- Die „Neu“-Plakette nennt dieselbe Version wie der oberste Eintrag im Abschnitt #neu,
  und jeder Eintrag hat einen deutschen und einen englischen Text.
- sitemap.xml ist wohlgeformt.
"""
import json
import os
import re
import struct
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SITE = os.path.join(ROOT, "site")
errors = []


def image_size(path):
    with open(path, "rb") as f:
        data = f.read()
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", data[16:24])
    if data[:2] == b"\xff\xd8":
        i = 2
        while i < len(data):
            if data[i] != 0xFF:
                i += 1
                continue
            marker = data[i + 1]
            if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
                i += 2
                continue
            length = struct.unpack(">H", data[i + 2:i + 4])[0]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                h, w = struct.unpack(">HH", data[i + 5:i + 9])
                return w, h
            i += 2 + length
    raise ValueError("unbekanntes Bildformat")


html = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()

# Leere Dateien
for base, _dirs, files in os.walk(SITE):
    for name in files:
        p = os.path.join(base, name)
        if os.path.getsize(p) == 0:
            errors.append(f"leere Datei: {os.path.relpath(p, ROOT)}")

# Lokale Verweise
for m in re.finditer(r'\s(?:src|href)="([^"#:?]+)(?:[?#][^"]*)?"', html):
    ref = m.group(1)
    target = os.path.join(SITE, ref)
    if ref.endswith("/"):
        if ref == "app/":
            continue  # wird erst im Pages-Workflow aus WikiNachEpub.html erzeugt
        target = os.path.join(target, "index.html")
    if not os.path.isfile(target):
        errors.append(f"Verweis ohne Datei: {ref}")

# Bildgrößen
for m in re.finditer(r"<img\b[^>]*>", html):
    tag = m.group(0)
    attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
    src = attrs.get("src", "")
    if not src.startswith("images/"):
        continue
    paths = [src]
    if "data-shot" in attrs:
        paths = [f"images/{attrs['data-shot']}-{l}.{attrs['data-ext']}" for l in ("de", "en")]
        if paths[0] != src:
            errors.append(f"{src}: src sollte {paths[0]} sein")
        if not attrs.get("alt"):
            errors.append(f"{src}: alt-Text fehlt im statischen HTML")
    for i, rel in enumerate(paths):
        p = os.path.join(SITE, rel)
        if not os.path.isfile(p):
            errors.append(f"Bild fehlt: {rel}")
            continue
        if i > 0:
            continue  # die EN-Variante darf andere Maße haben (Attribute gelten für DE)
        try:
            w, h = image_size(p)
        except (ValueError, struct.error) as e:
            errors.append(f"{rel}: {e}")
            continue
        if "data-shot" not in attrs:
            aw, ah = int(attrs.get("width", 0)), int(attrs.get("height", 0))
            if not aw or not ah or abs(aw / ah - w / h) > 0.01:
                errors.append(f"{rel}: Seitenverhältnis von width/height {aw}×{ah} passt nicht zu {w}×{h}")
        elif attrs.get("width") != str(w) or attrs.get("height") != str(h):
            errors.append(f"{rel}: width/height {attrs.get('width')}×{attrs.get('height')}, Bild ist {w}×{h}")

# Open-Graph-Bild
og = re.search(r'<meta property="og:image" content="https://cgdd-code\.github\.io/WikiNachEpub/([^"]+)"', html)
if not og or not os.path.isfile(os.path.join(SITE, og.group(1))):
    errors.append("og:image fehlt oder zeigt auf keine Datei in site/")
else:
    w, h = image_size(os.path.join(SITE, og.group(1)))
    ow = re.search(r'og:image:width" content="(\d+)"', html)
    oh = re.search(r'og:image:height" content="(\d+)"', html)
    if not ow or not oh or (ow.group(1), oh.group(1)) != (str(w), str(h)):
        errors.append(f"og:image:width/height passen nicht zu {w}×{h}")

# JSON-LD und Version
app = open(os.path.join(ROOT, "WikiNachEpub.html"), encoding="utf-8").read()
app_version = re.search(r"version: '([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.]+)?)'", app).group(1)
ld = re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
if not ld:
    errors.append("JSON-LD fehlt")
else:
    try:
        data = json.loads(ld.group(1))
        if data.get("softwareVersion") != app_version:
            errors.append(f"JSON-LD softwareVersion {data.get('softwareVersion')} ≠ App-Version {app_version} "
                          "(site/index.html anpassen)")
    except json.JSONDecodeError as e:
        errors.append(f"JSON-LD ungültig: {e}")

# Plakette und Neuigkeiten
badge = re.search(r'<a class="new-badge"[^>]*data-version="([^"]+)"[^>]*>.*?<strong>([^<]+)</strong>', html, re.S)
items = re.findall(r'<li class="news-item" id="([^"]+)" data-version="([^"]+)">(.*?)</li>', html, re.S)
if not badge:
    errors.append("„Neu“-Plakette fehlt")
elif not items:
    errors.append("Abschnitt #neu ohne Einträge")
else:
    if badge.group(1) != badge.group(2) or badge.group(1) != items[0][1]:
        errors.append(f"Plakette ({badge.group(1)}/{badge.group(2)}) ≠ oberster Neuigkeiten-Eintrag ({items[0][1]})")
    seen = []
    for ident, ver, body in items:
        if ident != "neu-" + ver.replace(".", "-"):
            errors.append(f"Eintrag {ver}: id sollte neu-{ver.replace('.', '-')} sein")
        for lang in ("de", "en"):
            if f'data-lang="{lang}"' not in body:
                errors.append(f"Eintrag {ver}: Text {lang} fehlt")
        if 'class="benefit"' not in body:
            errors.append(f"Eintrag {ver}: Nutzen (.benefit) fehlt")
        seen.append(tuple(int(x) for x in ver.split(".")))
    if seen != sorted(seen, reverse=True):
        errors.append("Neuigkeiten nicht absteigend nach Version sortiert")
    if tuple(int(x) for x in items[0][1].split(".")) > tuple(int(x) for x in app_version.split(".")[:2]):
        errors.append(f"Neuigkeiten-Eintrag {items[0][1]} ist neuer als die App ({app_version})")

# Sitemap
try:
    ET.parse(os.path.join(SITE, "sitemap.xml"))
except (ET.ParseError, OSError) as e:
    errors.append(f"sitemap.xml: {e}")

for e in errors:
    print("Landing Page:", e, file=sys.stderr)
print("Landing Page in Ordnung." if not errors else f"{len(errors)} Problem(e) in der Landing Page.")
sys.exit(1 if errors else 0)
