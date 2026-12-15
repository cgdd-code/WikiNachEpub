#!/bin/sh
# Führt die Unit-Tests der DOM-freien Module mit JavaScriptCore (macOS `jsc`) aus
# und validiert die dabei erzeugte Test-EPUB mit tests/validate_epub.py.
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/tests/out"
mkdir -p "$OUT"
JSC="${JSC:-/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc}"
if [ ! -x "$JSC" ]; then
  echo "jsc nicht gefunden (nur macOS). Pfad per JSC=… setzen." >&2
  exit 2
fi
python3 "$ROOT/tools/embed_help.py" --check
python3 "$ROOT/tools/embed_fonts.py" --check
python3 "$ROOT/tools/build_desktop.py" --check
python3 "$ROOT/tests/check_markup.py"
python3 "$ROOT/tests/check_format_doc.py"
python3 "$ROOT/tests/check_site.py"
python3 "$ROOT/tests/extract_app.py" "$ROOT/WikiNachEpub.html" "$OUT/app.js"
cat "$ROOT/tests/unit/jsc_shim.js" "$OUT/doc_examples.js" "$OUT/app.js" "$ROOT/tests/unit/core.test.js" > "$OUT/unit_bundle.js"
"$JSC" "$OUT/unit_bundle.js" > "$OUT/unit_output.txt" 2>&1 || true
python3 - "$OUT" <<'PY'
import base64, re, sys
out = sys.argv[1]
text = open(f"{out}/unit_output.txt", encoding="utf-8").read()
m = re.search(r"EPUB-BASE64-BEGIN\n(.*?)\nEPUB-BASE64-END", text, re.S)
if m:
    open(f"{out}/unit_test.epub", "wb").write(base64.b64decode(m.group(1)))
    text = text.replace(m.group(0), "[Test-EPUB nach tests/out/unit_test.epub geschrieben]")
print(text.strip())
PY
grep -q "RESULT passed=[0-9]* failed=0" "$OUT/unit_output.txt" || { echo "Unit-Tests fehlgeschlagen" >&2; exit 1; }
python3 "$ROOT/tests/validate_epub.py" "$OUT/unit_test.epub"
