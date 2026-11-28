#!/usr/bin/env python3
"""Bettet die Cover-Schriften aus assets/fonts/ (WOFF2, nur lateinischer Zeichensatz)
samt Lizenztexten sowie das App-Icon für das E-Book (assets/icon/icon-128.png) in
WikiNachEpub.html ein – zwischen <!-- FONTS:BEGIN --> und <!-- FONTS:END -->.

    python3 tools/embed_fonts.py           # einbetten
    python3 tools/embed_fonts.py --check   # nur prüfen (Exit 1, wenn veraltet)

Die Schriften stehen unter der SIL Open Font License 1.1 bzw. der Apache License 2.0;
beide erlauben die Weitergabe eingebettet in Software, sofern die Lizenz beiliegt.
"""
import base64
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
APP = os.path.join(ROOT, "WikiNachEpub.html")
FONTS = os.path.join(ROOT, "assets", "fonts")
ICON = os.path.join(ROOT, "assets", "icon", "icon-128.png")
BEGIN, END = "<!-- FONTS:BEGIN -->", "<!-- FONTS:END -->"
# id → (Schriftdatei, Lizenzdatei, Kurzbeschreibung)
SPEC = {
    "playfair": ("PlayfairDisplay-Bold-latin.woff2", "OFL-PlayfairDisplay.txt", "Playfair Display Bold – SIL Open Font License 1.1"),
    "oswald": ("Oswald-SemiBold-latin.woff2", "OFL-Oswald.txt", "Oswald SemiBold – SIL Open Font License 1.1"),
    "lobster": ("Lobster-Regular-latin.woff2", "OFL-Lobster.txt", "Lobster Regular – SIL Open Font License 1.1"),
    "specialelite": ("SpecialElite-Regular-latin.woff2", "LICENSE-SpecialElite.txt", "Special Elite Regular (Copyright Astigmatic) – Apache License 2.0"),
}


def build_block():
    data = {}
    licenses = []
    for fid, (font, lic, desc) in SPEC.items():
        with open(os.path.join(FONTS, font), "rb") as f:
            data[fid] = base64.b64encode(f.read()).decode("ascii")
        with open(os.path.join(FONTS, lic), encoding="utf-8") as f:
            text = f.read().strip()
        licenses.append(f"==== {desc} ====\n{text}\n")
    lic_text = "\n".join(licenses).replace("</", "<\\/")
    with open(ICON, "rb") as f:
        icon = base64.b64encode(f.read()).decode("ascii")
    return (BEGIN + "\n"
            + "<!-- Eingebettete Cover-Schriften; automatisch erzeugt mit tools/embed_fonts.py – nicht von Hand bearbeiten -->\n"
            + '<script type="application/json" id="w2e-fonts">' + json.dumps(data, separators=(",", ":")) + "</script>\n"
            + '<script type="text/plain" id="w2e-font-licenses">\n' + lic_text + "</script>\n"
            + '<script type="text/plain" id="w2e-icon">' + icon + "</script>\n"
            + END)


def main():
    check = "--check" in sys.argv
    page = open(APP, encoding="utf-8").read()
    a, b = page.find(BEGIN), page.find(END)
    if a < 0 or b < 0:
        print("Marker FONTS:BEGIN/FONTS:END nicht gefunden", file=sys.stderr)
        return 2
    new_page = page[:a] + build_block() + page[b + len(END):]
    if check:
        if new_page != page:
            print("Eingebettete Schriften sind veraltet – bitte 'python3 tools/embed_fonts.py' ausführen.", file=sys.stderr)
            return 1
        print("Eingebettete Schriften sind aktuell.")
        return 0
    if new_page != page:
        open(APP, "w", encoding="utf-8").write(new_page)
        print("Schriften eingebettet.")
    else:
        print("Schriften waren bereits aktuell.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
