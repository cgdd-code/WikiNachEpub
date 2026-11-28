#!/usr/bin/env python3
"""Prüft die Beispiele aus docs/PROJECT_FORMAT.md gegen docs/wikinachepub-project.schema.json
und schreibt sie nach tests/out/doc_examples.js (für den Parser-Test in den Unit-Tests).

Nutzt das Paket `jsonschema`, falls installiert; sonst einen eingebauten Validator für die
im Schema verwendeten Konstrukte (type, const, enum, required, properties, items, pattern,
minimum/maximum, minLength, minItems, oneOf, anyOf, propertyNames).
"""
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DOC = os.path.join(ROOT, "docs", "PROJECT_FORMAT.md")
SCHEMA = os.path.join(ROOT, "docs", "wikinachepub-project.schema.json")
OUT = os.path.join(ROOT, "tests", "out", "doc_examples.js")

TYPES = {"object": dict, "array": list, "string": str, "boolean": bool, "null": type(None)}


def check(v, s, path, errs):
    t = s.get("type")
    if t == "integer":
        if not (isinstance(v, int) and not isinstance(v, bool)):
            errs.append(f"{path}: integer erwartet"); return
    elif t == "number":
        if not (isinstance(v, (int, float)) and not isinstance(v, bool)):
            errs.append(f"{path}: number erwartet"); return
    elif t and not isinstance(v, TYPES[t]):
        errs.append(f"{path}: {t} erwartet"); return
    if "const" in s and v != s["const"]:
        errs.append(f"{path}: muss {s['const']!r} sein")
    if "enum" in s and v not in s["enum"]:
        errs.append(f"{path}: muss einer von {s['enum']!r} sein")
    if isinstance(v, str):
        if "pattern" in s and not re.search(s["pattern"], v):
            errs.append(f"{path}: passt nicht zu {s['pattern']}")
        if len(v) < s.get("minLength", 0):
            errs.append(f"{path}: zu kurz")
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        if "minimum" in s and v < s["minimum"]: errs.append(f"{path}: < {s['minimum']}")
        if "maximum" in s and v > s["maximum"]: errs.append(f"{path}: > {s['maximum']}")
    if isinstance(v, dict):
        for r in s.get("required", []):
            if r not in v: errs.append(f"{path}: Pflichtfeld {r} fehlt")
        for k, sub in s.get("properties", {}).items():
            if k in v: check(v[k], sub, f"{path}.{k}", errs)
        if "propertyNames" in s:
            for k in v: check(k, s["propertyNames"], f"{path}[{k!r}]", errs)
    if isinstance(v, list):
        if len(v) < s.get("minItems", 0): errs.append(f"{path}: zu wenige Einträge")
        if "items" in s:
            for i, x in enumerate(v): check(x, s["items"], f"{path}[{i}]", errs)
    for key, need in (("oneOf", 1), ("anyOf", None)):
        if key in s:
            ok = 0
            for sub in s[key]:
                e = []
                check(v, sub, path, e)
                ok += not e
            if (need == 1 and ok != 1) or (need is None and ok == 0):
                errs.append(f"{path}: {key} nicht erfüllt")


def main():
    schema = json.load(open(SCHEMA, encoding="utf-8"))
    doc = open(DOC, encoding="utf-8").read()
    examples = [json.loads(m) for m in re.findall(r"```json\n(.*?)```", doc, re.S) if '"format": "wikinachepub-project"' in m]
    if len(examples) < 2:
        print("Zu wenige Beispiele in PROJECT_FORMAT.md gefunden", file=sys.stderr)
        return 1
    try:
        import jsonschema  # noqa: F401
        validator = lambda ex: [e.message for e in jsonschema.Draft202012Validator(schema).iter_errors(ex)]
    except ImportError:
        def validator(ex):
            errs = []
            check(ex, schema, "$", errs)
            return errs
    failed = 0
    for i, ex in enumerate(examples, 1):
        errs = validator(ex)
        for e in errs:
            print(f"Beispiel {i}: {e}", file=sys.stderr)
        failed += bool(errs)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("var DOC_EXAMPLES = " + json.dumps(examples, ensure_ascii=False) + ";\n")
    print(f"Format-Doku: {len(examples)} Beispiele, {'alle gültig' if not failed else f'{failed} ungültig'} laut Schema.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
