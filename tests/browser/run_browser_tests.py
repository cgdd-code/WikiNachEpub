#!/usr/bin/env python3
"""Führt den End-to-End-Test (tests/browser/integration.test.js) in Headless-Firefox aus.

Ablauf:
  1. Kopie von WikiNachEpub.html mit injiziertem Testskript nach tests/out/ schreiben
  2. Firefox headless mit frischem Profil starten (console.log → stdout)
  3. Ausgabe einsammeln, erzeugte EPUBs dekodieren und mit validate_epub.py prüfen

Benötigt Netzwerkzugriff auf *.wikipedia.org / *.wikimedia.org.
Aufruf: python3 tests/browser/run_browser_tests.py [--firefox PFAD] [--timeout SEK]
"""
import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "tests", "out")
sys.path.insert(0, os.path.join(ROOT, "tests"))
from validate_epub import validate  # noqa: E402

DEFAULT_FIREFOX = "/Applications/Firefox.app/Contents/MacOS/firefox"
PREFS = """
user_pref("devtools.console.stdout.content", true);
user_pref("browser.dom.window.dump.enabled", true);
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.startup.homepage_override.mstone", "ignore");
user_pref("datareporting.policy.dataSubmissionEnabled", false);
user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);
user_pref("app.update.auto", false);
user_pref("app.update.enabled", false);
user_pref("browser.aboutwelcome.enabled", false);
user_pref("dom.disable_open_during_load", false);
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--firefox", default=os.environ.get("FIREFOX", DEFAULT_FIREFOX))
    ap.add_argument("--timeout", type=int, default=600)
    args = ap.parse_args()
    if not os.path.exists(args.firefox):
        print(f"Firefox nicht gefunden: {args.firefox}", file=sys.stderr)
        return 2
    os.makedirs(OUT, exist_ok=True)
    html = open(os.path.join(ROOT, "WikiNachEpub.html"), encoding="utf-8").read()
    test = open(os.path.join(ROOT, "tests", "browser", "integration.test.js"), encoding="utf-8").read()
    cut = html.rfind("</body>")  # nur das letzte </body> (JS-Strings enthalten ebenfalls "</body>")
    page = html[:cut] + f"<script>\n{test}\n</script>\n" + html[cut:]
    page_path = os.path.join(OUT, "browser_test.html")
    with open(page_path, "w", encoding="utf-8") as f:
        f.write(page)

    profile = tempfile.mkdtemp(prefix="w2e-ff-")
    with open(os.path.join(profile, "user.js"), "w") as f:
        f.write(PREFS)
    cmd = [args.firefox, "--headless", "--no-remote", "--profile", profile, "file://" + page_path]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    epubs, current, chunks = {}, None, []
    summary, done = None, False
    start = time.time()
    try:
        for line in proc.stdout:
            if time.time() - start > args.timeout:
                print("TIMEOUT", file=sys.stderr)
                break
            idx = line.find("W2E|")
            if idx < 0:
                continue
            msg = line[idx + 4:].rstrip("\n")
            if line.lstrip().startswith("console.") and msg.endswith('"'):
                msg = msg[:-1]
                # Firefox gibt Strings escaped aus (\" \xDF \u2013) – zurückwandeln
                msg = msg.encode("latin-1", "backslashreplace").decode("unicode_escape")
            if msg.startswith("EPUB-BEGIN "):
                current, chunks = msg.split(" ", 1)[1], []
            elif msg.startswith("EPUB-DATA ") and current:
                chunks.append(msg[len("EPUB-DATA "):])
            elif msg.startswith("EPUB-END "):
                epubs[current] = base64.b64decode("".join(chunks))
                current = None
            elif msg.startswith("SUMMARY "):
                summary = json.loads(msg[len("SUMMARY "):])
            elif msg == "DONE":
                done = True
                break
            else:
                print(msg[:2000])
    finally:
        proc.kill()
        proc.wait()
        shutil.rmtree(profile, ignore_errors=True)

    failures = 0
    if not done:
        print("Test wurde nicht vollständig ausgeführt.", file=sys.stderr)
        failures += 1
    if summary:
        failures += summary["failed"]
        print(f"\nChecks: {summary['checks']}, fehlgeschlagen: {summary['failed']}")
    for name, data in epubs.items():
        path = os.path.join(OUT, f"e2e_{name}.epub")
        with open(path, "wb") as f:
            f.write(data)
        rep = validate(path)
        failures += len(rep.errors)
    print("\nGESAMT:", "OK" if failures == 0 else f"{failures} Problem(e)")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
