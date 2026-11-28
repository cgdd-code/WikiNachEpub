#!/usr/bin/env python3
"""Extrahiert das Anwendungs-Skript (<script id="w2e-app">) aus WikiNachEpub.html.

Aufruf: python3 tests/extract_app.py <WikiNachEpub.html> <ausgabe.js>
"""
import re
import sys


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    html = open(sys.argv[1], encoding="utf-8").read()
    m = re.search(r'<script id="w2e-app">(.*?)</script>', html, re.S)
    if not m:
        print("Skript-Block <script id=\"w2e-app\"> nicht gefunden", file=sys.stderr)
        return 1
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        f.write(m.group(1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
