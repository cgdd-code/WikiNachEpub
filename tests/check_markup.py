#!/usr/bin/env python3
"""Prüft das App-Markup auf style-Attribute.

Die Desktop-App (Tauri) ergänzt die CSP um Hashes für Inline-<style>; dadurch werden
style="…"-Attribute im HTML blockiert (z. B. wurde das Icon-Sprite sichtbar). Styles
gehören deshalb ausschließlich in das <style>-Element (CSS-Klassen).
"""
import re
import sys
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
s = open(os.path.join(ROOT, "WikiNachEpub.html"), encoding="utf-8").read()
markup = s[s.index("<body>"):s.index('<script id="w2e-app">')]
hits = [m.group(0)[:100] for m in re.finditer(r'<[^>]*\sstyle="[^"]*"', markup)]
for h in hits:
    print("style-Attribut im Markup:", h, file=sys.stderr)
print("Markup ohne style-Attribute." if not hits else f"{len(hits)} style-Attribut(e) gefunden.")
sys.exit(1 if hits else 0)
