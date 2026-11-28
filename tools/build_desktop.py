#!/usr/bin/env python3
"""Baut die Desktop-App (Tauri 2) aus WikiNachEpub.html.

    python3 tools/build_desktop.py               # vorbereiten + lokal bauen (macOS: Universal-.app/.dmg für Apple Silicon + Intel)
    python3 tools/build_desktop.py --native      # schneller Build nur für die eigene Architektur
    python3 tools/build_desktop.py --prepare     # nur vorbereiten (für CI / cargo tauri dev)
    python3 tools/build_desktop.py --check       # prüfen, ob Versionen und Rust-Lizenzliste aktuell sind
    python3 tools/build_desktop.py --licenses    # Rust-Lizenzliste desktop/THIRD_PARTY_RUST.md neu erzeugen (cargo-about)
    python3 tools/build_desktop.py --notes 1.2.0 # Changelog-Abschnitt einer Version ausgeben

Vorbereiten bedeutet:
  * WikiNachEpub.html → desktop/dist/index.html kopieren (die App bleibt eine Single-File-Web-App)
  * Version aus APP.version in tauri.conf.json und Cargo.toml übernehmen
Ergebnisse des lokalen Builds werden nach build/desktop/ kopiert.

Lizenzen: desktop/THIRD_PARTY_RUST.md enthält die Lizenztexte aller ausgelieferten Rust-Abhängigkeiten
(erzeugt mit cargo-about, Konfiguration desktop/src-tauri/about.toml/.hbs) und wird mit der App
ausgeliefert. Die Datei trägt die SHA-256 von Cargo.lock; --check schlägt fehl, wenn sie veraltet ist.
Installation des Generators: cargo install cargo-about --locked --features cli
"""
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
APP = os.path.join(ROOT, "WikiNachEpub.html")
DESKTOP = os.path.join(ROOT, "desktop")
TAURI = os.path.join(DESKTOP, "src-tauri")
CONF = os.path.join(TAURI, "tauri.conf.json")
CARGO = os.path.join(TAURI, "Cargo.toml")
OUT = os.path.join(ROOT, "build", "desktop")
LOCK = os.path.join(TAURI, "Cargo.lock")
RUST_NOTICES = os.path.join(DESKTOP, "THIRD_PARTY_RUST.md")
HASH_MARK = "CARGO-LOCK-SHA256: "


def app_version():
    m = re.search(r"version: '([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.]+)?)'", open(APP, encoding="utf-8").read())
    if not m:
        sys.exit("APP.version nicht gefunden")
    return m.group(1)


def synced(version):
    conf = json.load(open(CONF, encoding="utf-8"))
    cargo = open(CARGO, encoding="utf-8").read()
    return conf.get("version") == version and re.search(rf'^version = "{re.escape(version)}"$', cargo, re.M) is not None


def prepare():
    version = app_version()
    dist = os.path.join(DESKTOP, "dist")
    os.makedirs(dist, exist_ok=True)
    shutil.copyfile(APP, os.path.join(dist, "index.html"))
    conf = json.load(open(CONF, encoding="utf-8"))
    if conf.get("version") != version:
        conf["version"] = version
        with open(CONF, "w", encoding="utf-8") as f:
            json.dump(conf, f, ensure_ascii=False, indent=2)
            f.write("\n")
    cargo = open(CARGO, encoding="utf-8").read()
    new = re.sub(r'^version = "[^"]*"$', f'version = "{version}"', cargo, count=1, flags=re.M)
    if new != cargo:
        open(CARGO, "w", encoding="utf-8").write(new)
    print(f"Vorbereitet: Version {version}, desktop/dist/index.html")
    return version


def lock_hash():
    # Zeilenenden normalisieren (Windows-Checkouts mit autocrlf) und die Version des eigenen Pakets
    # ausblenden: Sie ändert sich bei jedem Release, die Lizenzen der Abhängigkeiten aber nicht.
    with open(LOCK, "rb") as f:
        data = f.read().replace(b"\r\n", b"\n")
    data = re.sub(rb'(name = "wikinachepub"\nversion = )"[^"]*"', rb'\1"*"', data)
    return hashlib.sha256(data).hexdigest()


def notices_current():
    if not os.path.exists(RUST_NOTICES):
        return False
    with open(RUST_NOTICES, encoding="utf-8") as f:
        return f"{HASH_MARK}{lock_hash()}" in f.read(4096)


def generate_notices():
    """Erzeugt desktop/THIRD_PARTY_RUST.md mit cargo-about (Lizenztexte der Rust-Abhängigkeiten)."""
    env = dict(os.environ)
    env["PATH"] = os.path.expanduser("~/.cargo/bin") + os.pathsep + env.get("PATH", "")
    tmp = RUST_NOTICES + ".tmp"
    r = subprocess.run([cargo_cmd(), "about", "generate", "--locked", "about.hbs", "-o", tmp], cwd=TAURI, env=env)
    if r.returncode != 0:
        sys.exit("cargo-about fehlgeschlagen – installieren mit: cargo install cargo-about --locked --features cli")
    with open(tmp, encoding="utf-8") as f:
        text = f.read().replace("@@LOCKHASH@@", lock_hash())
    with open(RUST_NOTICES, "w", encoding="utf-8") as f:
        f.write(text)
    os.remove(tmp)
    print(f"Rust-Lizenzliste erzeugt: {os.path.relpath(RUST_NOTICES, ROOT)}")


def changelog_notes(version):
    text = open(os.path.join(ROOT, "CHANGELOG.md"), encoding="utf-8").read()
    m = re.search(rf"^## \[?{re.escape(version)}\]?[^\n]*\n(.*?)(?=^## |^\[|^---)", text, re.S | re.M)
    return m.group(1).strip() if m else f"WikiNachEpub {version}"


def cargo_cmd():
    cargo = shutil.which("cargo") or os.path.expanduser("~/.cargo/bin/cargo")
    if not os.path.exists(cargo) and not shutil.which("cargo"):
        sys.exit("cargo nicht gefunden – Rust über https://rustup.rs installieren.")
    return cargo


def build(native=False):
    version = prepare()
    if not notices_current():
        generate_notices()
    env = dict(os.environ)
    env["PATH"] = os.path.expanduser("~/.cargo/bin") + os.pathsep + env.get("PATH", "")
    # Datenschutz: lokale Pfade (Benutzername) nicht ins Programm einbetten.
    home = os.path.expanduser("~")
    remap = [f"--remap-path-prefix={home}=~", f"--remap-path-prefix={ROOT}=WikiNachEpub"]
    env["RUSTFLAGS"] = " ".join(filter(None, [env.get("RUSTFLAGS", ""), *remap]))
    cmd = [cargo_cmd(), "tauri", "build"]
    target_dir = "release"
    if sys.platform == "darwin" and not native:
        cmd += ["--target", "universal-apple-darwin"]   # benötigt: rustup target add x86_64-apple-darwin aarch64-apple-darwin
        target_dir = os.path.join("universal-apple-darwin", "release")
    subprocess.run(cmd, cwd=DESKTOP, env=env, check=True)
    os.makedirs(OUT, exist_ok=True)
    bundle = os.path.join(TAURI, "target", target_dir, "bundle")
    found = []
    for pattern in ("dmg/*.dmg", "msi/*.msi", "nsis/*.exe", "appimage/*.AppImage", "deb/*.deb"):
        for f in glob.glob(os.path.join(bundle, pattern)):
            shutil.copy2(f, OUT)
            found.append(os.path.join(OUT, os.path.basename(f)))
    for app in glob.glob(os.path.join(bundle, "macos", "*.app")):
        target = os.path.join(OUT, os.path.basename(app))
        shutil.rmtree(target, ignore_errors=True)
        shutil.copytree(app, target, symlinks=True)
        found.append(target)
    # macOS: das gesamte Bundle muss (ad hoc) gültig signiert sein, sonst meldet macOS nach dem
    # Download „beschädigt“ statt der Warnung zur fehlenden Notarisierung.
    for app in [f for f in found if f.endswith(".app")]:
        r = subprocess.run(["codesign", "--verify", "--deep", "--strict", app], capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit(f"Fehler: Signatur von {os.path.basename(app)} ungültig – {r.stderr.strip()}")
    binaries = [b for f in found if f.endswith(".app") for b in glob.glob(os.path.join(f, "Contents", "MacOS", "*"))]
    leaks = [b for b in binaries if home.encode() in open(b, "rb").read()]
    if leaks:
        sys.exit("Fehler: Das Programm enthält noch lokale Pfade (Benutzername) – Build nicht veröffentlichen.")
    print(f"\nWikiNachEpub {version} gebaut:")
    for f in found:
        print("  " + os.path.relpath(f, ROOT))


def main():
    # Windows-Konsolen nutzen sonst cp1252 und scheitern an Zeichen wie „≤“ im Changelog.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    if "--prepare" in args:
        prepare()
    elif "--check" in args:
        v = app_version()
        if not synced(v):
            print(f"Desktop-Version nicht synchron mit APP.version {v} – 'python3 tools/build_desktop.py --prepare' ausführen.", file=sys.stderr)
            return 1
        print(f"Desktop-Version synchron ({v}).")
        if not notices_current():
            print("Rust-Lizenzliste veraltet (Cargo.lock geändert) – 'python3 tools/build_desktop.py --licenses' ausführen.", file=sys.stderr)
            return 1
        print("Rust-Lizenzliste aktuell.")
    elif "--licenses" in args:
        generate_notices()
    elif "--notes" in args:
        print(changelog_notes(args[args.index("--notes") + 1].lstrip("v")))
    else:
        build(native="--native" in args)
    return 0


if __name__ == "__main__":
    sys.exit(main())
