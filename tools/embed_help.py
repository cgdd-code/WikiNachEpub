#!/usr/bin/env python3
"""Bettet die Benutzerhandbücher (docs/BENUTZERHANDBUCH.md, docs/USER_GUIDE.md) als
HTML in WikiNachEpub.html ein – zwischen <!-- HELP:BEGIN --> und <!-- HELP:END -->.

Die Markdown-Dateien bleiben die einzige Quelle; die App selbst braucht keinen
Build-Schritt. Nach jeder Änderung an den Handbüchern ausführen:

    python3 tools/embed_help.py           # einbetten
    python3 tools/embed_help.py --check   # nur prüfen (Exit 1, wenn veraltet)

Unterstützt die in den Handbüchern verwendete Markdown-Teilmenge: Überschriften,
Absätze, (verschachtelte) Listen, Tabellen, Zitate, Trennlinien, Codeblöcke,
**fett**, *kursiv*, `Code` und Links. Überschriften mit Nummer („3.1 …“) erhalten
stabile IDs (help-sec-3-1), auf die die Kontext-Hilfe der App verweist.
"""
import html
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
APP = os.path.join(ROOT, "WikiNachEpub.html")
DOCS = {"de": "docs/BENUTZERHANDBUCH.md", "en": "docs/USER_GUIDE.md"}
OTHER_DOC = {"USER_GUIDE.md": "#help:en", "BENUTZERHANDBUCH.md": "#help:de"}
BEGIN, END = "<!-- HELP:BEGIN -->", "<!-- HELP:END -->"
LIST_RE = re.compile(r"^(\s*)([-*]|\d+\.)\s+(.*)$")


def link(m):
    text, href = m.group(1), m.group(2)
    href = OTHER_DOC.get(html.unescape(href), href)
    if href.startswith("#help:") or href.startswith("http"):
        return f'<a href="{href}">{text}</a>'
    return text  # Links auf andere Repository-Dateien sind in der App nicht erreichbar


def inline(text):
    out = []
    for part in re.split(r"(`[^`]+`)", text):
        if len(part) > 1 and part.startswith("`") and part.endswith("`"):
            out.append("<code>" + html.escape(part[1:-1], quote=False) + "</code>")
            continue
        s = html.escape(part, quote=False)
        s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, s)
        s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
        s = re.sub(r"(?<![*\w])\*(?![\s*])(.+?)(?<![\s*])\*(?![*\w])", r"<em>\1</em>", s)
        out.append(s)
    return "".join(out)


def indent_of(line):
    return len(line) - len(line.lstrip(" "))


def parse_list(lines, i, indent):
    first = LIST_RE.match(lines[i])
    ordered = first.group(2)[0].isdigit()
    tag = "ol" if ordered else "ul"
    start = int(first.group(2)[:-1]) if ordered else 1
    parts = [f'<{tag}{" start=\"%d\"" % start if ordered and start != 1 else ""}>']
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            break
        m = LIST_RE.match(ln)
        ind = indent_of(ln)
        if ind < indent or (ind == indent and not m):
            break
        if ind == indent and m:
            item = inline(m.group(3))
            i += 1
            children = ""
            while i < len(lines) and lines[i].strip() and indent_of(lines[i]) > indent:
                if LIST_RE.match(lines[i]):
                    sub, i = parse_list(lines, i, indent_of(lines[i]))
                    children += sub
                else:
                    item += " " + inline(lines[i].strip())
                    i += 1
            parts.append(f"<li>{item}{children}</li>")
        else:
            break
    parts.append(f"</{tag}>")
    return "".join(parts), i


def split_row(line):
    cells = line.strip().strip("|").split("|")
    return [c.strip() for c in cells]


def convert(md):
    lines = md.split("\n")
    out = []
    i = 0
    slugs = set()
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
            continue
        h = re.match(r"^(#{1,4})\s+(.*)$", line)
        if h:
            level, text = len(h.group(1)), h.group(2).strip()
            i += 1
            if level == 1:
                continue  # Titel steht im Dialogkopf
            num = re.match(r"^(\d+(?:\.\d+)*)\.?\s", text)
            if num:
                hid = "help-sec-" + num.group(1).replace(".", "-")
            else:
                hid = "help-" + (re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "section")
            while hid in slugs:
                hid += "-x"
            slugs.add(hid)
            out.append(f'<h{level} id="{hid}">{inline(text)}</h{level}>')
            continue
        if re.match(r"^-{3,}\s*$", line):
            out.append("<hr>")
            i += 1
            continue
        if line.startswith("```"):
            i += 1
            code = []
            while i < len(lines) and not lines[i].startswith("```"):
                code.append(lines[i])
                i += 1
            i += 1
            out.append("<pre><code>" + html.escape("\n".join(code), quote=False) + "</code></pre>")
            continue
        if line.startswith(">"):
            quote = []
            while i < len(lines) and lines[i].startswith(">"):
                quote.append(lines[i][1:].strip())
                i += 1
            out.append("<blockquote><p>" + inline(" ".join(quote)) + "</p></blockquote>")
            continue
        if line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append(lines[i])
                i += 1
            head = split_row(rows[0])
            body = [split_row(r) for r in rows[2:]]
            t = ["<table><thead><tr>" + "".join(f"<th>{inline(c)}</th>" for c in head) + "</tr></thead><tbody>"]
            for r in body:
                t.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
            t.append("</tbody></table>")
            out.append("".join(t))
            continue
        if LIST_RE.match(line):
            lst, i = parse_list(lines, i, indent_of(line))
            out.append(lst)
            continue
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(r"^(#{1,4}\s|\||>|```|-{3,}\s*$)", lines[i]) and not LIST_RE.match(lines[i]):
            para.append(lines[i].strip())
            i += 1
        out.append("<p>" + inline(" ".join(para)) + "</p>")
    return "\n".join(out)


def build_block():
    parts = [BEGIN]
    for lang, path in DOCS.items():
        md = open(os.path.join(ROOT, path), encoding="utf-8").read()
        parts.append(f'<template id="help-{lang}" lang="{lang}">\n{convert(md)}\n</template>')
    parts.append(END)
    return "\n".join(parts)


def main():
    check = "--check" in sys.argv
    page = open(APP, encoding="utf-8").read()
    a, b = page.find(BEGIN), page.find(END)
    if a < 0 or b < 0:
        print("Marker HELP:BEGIN/HELP:END nicht gefunden", file=sys.stderr)
        return 2
    new_page = page[:a] + build_block() + page[b + len(END):]
    if check:
        if new_page != page:
            print("Eingebettete Hilfe ist veraltet – bitte 'python3 tools/embed_help.py' ausführen.", file=sys.stderr)
            return 1
        print("Eingebettete Hilfe ist aktuell.")
        return 0
    if new_page != page:
        open(APP, "w", encoding="utf-8").write(new_page)
        print("Hilfe eingebettet.")
    else:
        print("Hilfe war bereits aktuell.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
