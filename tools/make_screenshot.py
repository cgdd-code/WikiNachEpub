#!/usr/bin/env python3
"""Erzeugt den README-Screenshot docs/images/screenshot.png.

Startet Firefox headless mit eingebautem Marionette-Protokoll (keine weiteren
Abhängigkeiten wie Selenium oder geckodriver), lädt eine Kopie von
WikiNachEpub.html mit einem Szenario-Skript (tools/screenshot_scenario.js), das
die Oberfläche wie ein Nutzer bedient (Kategorie laden, Buch füllen, Cover
wählen), und speichert anschließend einen Screenshot des sichtbaren Bereichs.

Benötigt Netzwerkzugriff auf *.wikipedia.org / *.wikimedia.org.
Aufruf: python3 tools/make_screenshot.py [--firefox PFAD] [--lang de|en]
        [--width 1440] [--height 1600] [--scale 1.5] [--out docs/images/screenshot.png]

Mehrere Aufnahmen (Landing Page, site/images):
        python3 tools/make_screenshot.py --scenario tools/landing_scenario.js \
            --lang de --height 1000 --out-dir site/images
Ein solches Szenario meldet jede Aufnahme über window.__w2eShot.shot = {name, selector}
(ohne selector: sichtbarer Bereich). Das Skript speichert <name>-<lang>.png, ausgeschnitten
auf das Element, und bestätigt mit window.__w2eShot.ack = name.
"""
import argparse
import base64
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DEFAULT_FIREFOX = "/Applications/Firefox.app/Contents/MacOS/firefox"


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Marionette:
    """Minimaler Client für Firefox' Marionette-Protokoll (Länge:JSON)."""

    def __init__(self, port, timeout=60):
        deadline = time.time() + timeout
        while True:
            try:
                self.sock = socket.create_connection(("127.0.0.1", port), timeout=300)
                break
            except OSError:
                if time.time() > deadline:
                    raise
                time.sleep(0.3)
        self.msg_id = 0
        self._recv()  # Begrüßung des Servers

    def _recv(self):
        head = b""
        while not head.endswith(b":"):
            chunk = self.sock.recv(1)
            if not chunk:
                raise ConnectionError("Marionette-Verbindung geschlossen")
            head += chunk
        size = int(head[:-1])
        data = b""
        while len(data) < size:
            data += self.sock.recv(size - len(data))
        return json.loads(data)

    def cmd(self, name, params=None):
        self.msg_id += 1
        payload = json.dumps([0, self.msg_id, name, params or {}]).encode()
        self.sock.sendall(str(len(payload)).encode() + b":" + payload)
        while True:
            msg = self._recv()
            if isinstance(msg, list) and msg[0] == 1 and msg[1] == self.msg_id:
                if msg[2]:
                    raise RuntimeError(f"{name}: {msg[2]}")
                return msg[3]


def take_shot(m, shot, args):
    """Eine Aufnahme eines Mehrfach-Szenarios: Element (CSS-Selektor) oder sichtbarer Bereich."""
    params = {"full": False, "hash": False}
    if shot.get("selector"):
        el = m.cmd("WebDriver:FindElement", {"using": "css selector", "value": shot["selector"]})["value"]
        params["id"] = next(iter(el.values()))
    png = base64.b64decode(m.cmd("WebDriver:TakeScreenshot", params)["value"])
    out_dir = args.out_dir or os.path.dirname(args.out)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, f"{shot['name']}-{args.lang}.png")
    with open(path, "wb") as f:
        f.write(png)
    print(f"  {path} ({len(png) // 1024} KB)")
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--firefox", default=os.environ.get("FIREFOX", DEFAULT_FIREFOX))
    ap.add_argument("--lang", default="de", choices=["de", "en"])
    ap.add_argument("--width", type=int, default=1440)
    ap.add_argument("--height", type=int, default=1600)
    ap.add_argument("--scale", type=float, default=1.5)
    ap.add_argument("--timeout", type=int, default=240)
    ap.add_argument("--out", default=os.path.join(ROOT, "docs", "images", "screenshot.png"))
    ap.add_argument("--scenario", default=os.path.join(ROOT, "tools", "screenshot_scenario.js"),
                    help="Szenario-Skript, das die Oberfläche bedient")
    ap.add_argument("--color-scheme", choices=["system", "light", "dark"], default="system",
                    help="Farbschema der Seite (prefers-color-scheme); Standard: wie das System")
    ap.add_argument("--out-dir", help="Zielordner für Szenarien mit mehreren Aufnahmen (<name>-<lang>.png)")
    ap.add_argument("--svg", help="statt des Screenshots diese SVG-Datei in Originalgröße als PNG rendern "
                    "(z. B. assets/dmg/background.svg → --out desktop/src-tauri/dmg/background.png --scale 1)")
    args = ap.parse_args()
    if not os.path.exists(args.firefox):
        print(f"Firefox nicht gefunden: {args.firefox}", file=sys.stderr)
        return 2

    work = tempfile.mkdtemp(prefix="w2e-shot-")
    if args.svg:
        # SVG unverändert in einen Arbeitsordner kopieren und ohne Szenario rendern
        page_path = os.path.join(work, os.path.basename(args.svg))
        shutil.copyfile(args.svg, page_path)
    else:
        html = open(os.path.join(ROOT, "WikiNachEpub.html"), encoding="utf-8").read()
        scenario = open(args.scenario, encoding="utf-8").read()
        scenario = scenario.replace("__LANG__", args.lang)
        cut = html.rfind("</body>")
        page_path = os.path.join(work, "WikiNachEpub.html")
        with open(page_path, "w", encoding="utf-8") as f:
            f.write(html[:cut] + f"<script>\n{scenario}\n</script>\n" + html[cut:])

    port = free_port()
    profile = os.path.join(work, "profile")
    os.makedirs(profile)
    with open(os.path.join(profile, "user.js"), "w") as f:
        f.write(
            f'user_pref("marionette.port", {port});\n'
            f'user_pref("layout.css.devPixelsPerPx", "{args.scale}");\n'
            'user_pref("browser.shell.checkDefaultBrowser", false);\n'
            'user_pref("datareporting.policy.dataSubmissionEnabled", false);\n'
            'user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);\n'
            'user_pref("app.update.auto", false);\n'
            'user_pref("browser.aboutwelcome.enabled", false);\n'
            'user_pref("ui.prefersReducedMotion", 1);\n'
        )
        if args.color_scheme != "system":
            dark = int(args.color_scheme == "dark")
            f.write(f'user_pref("ui.systemUsesDarkTheme", {dark});\n'
                    f'user_pref("layout.css.prefers-color-scheme.content-override", {1 - dark});\n')
    env = dict(os.environ, MOZ_HEADLESS_WIDTH=str(args.width), MOZ_HEADLESS_HEIGHT=str(args.height))
    proc = subprocess.Popen(
        [args.firefox, "--headless", "--marionette", "--no-remote", "--profile", profile],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=env)
    try:
        m = Marionette(port)
        m.cmd("WebDriver:NewSession", {"capabilities": {}})
        m.cmd("WebDriver:SetWindowRect", {"width": args.width, "height": args.height})
        m.cmd("WebDriver:Navigate", {"url": "file://" + page_path})
        if args.svg:
            time.sleep(1)
            png = base64.b64decode(m.cmd("WebDriver:TakeScreenshot", {"full": True, "hash": False})["value"])
            with open(args.out, "wb") as f:
                f.write(png)
            print(f"SVG gerendert: {os.path.relpath(args.out, ROOT)} ({len(png) // 1024} KB)")
            try:
                m.cmd("Marionette:Quit")
            except Exception:
                pass
            return 0
        start, state, saved = time.time(), None, []
        while time.time() - start < args.timeout:
            state = m.cmd("WebDriver:ExecuteScript", {"script": "return window.__w2eShot || null;", "args": []}).get("value")
            shot = state and state.get("shot")
            if shot and shot.get("name") != state.get("ack"):
                saved.append(take_shot(m, shot, args))
                m.cmd("WebDriver:ExecuteScript", {"script": "window.__w2eShot.ack = arguments[0];", "args": [shot["name"]]})
                continue
            if state and state.get("done"):
                break
            time.sleep(1)
        if not state or not state.get("done"):
            print(f"Szenario nicht fertig geworden: {state}", file=sys.stderr)
            return 1
        if state.get("error"):
            print(f"Szenario-Fehler: {state['error']}", file=sys.stderr)
            return 1
        if saved:
            print(f"{len(saved)} Aufnahmen gespeichert – {state.get('info', '')}")
            try:
                m.cmd("Marionette:Quit")
            except Exception:
                pass
            return 0
        png = base64.b64decode(m.cmd("WebDriver:TakeScreenshot", {"full": False, "hash": False})["value"])
        os.makedirs(os.path.dirname(args.out), exist_ok=True)
        with open(args.out, "wb") as f:
            f.write(png)
        print(f"Screenshot gespeichert: {os.path.relpath(args.out, ROOT)} ({len(png) // 1024} KB) – {state.get('info', '')}")
        try:
            m.cmd("Marionette:Quit")
        except Exception:
            pass
        return 0
    finally:
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
