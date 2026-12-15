# AGENTS.md – Hinweise für Coding-Agenten

## Grundlagen

- Die komplette App ist `WikiNachEpub.html`: HTML + CSS + JS in einer IIFE (`W2E`) im Block `<script id="w2e-app">`. Es gibt **kein npm/Node, kein package.json, keinen Build-Step, kein CDN und keine externen Bibliotheken** – bewusste Vorgabe (ADR-001/002). Neues in Vanilla-JS im vorhandenen Modulstil umsetzen.
- Die Datei ist ~7.500 Zeilen: gezielt mit grep suchen statt komplett lesen.
- Module stehen in Abhängigkeitsreihenfolge im Skriptblock. **DOM-freie Module** (Util, Store, ProjectFormat, ZipPackager, EpubBuilder, XhtmlWriter, …) dürfen keine DOM-APIs nutzen – sie werden ohne Browser getestet.
- Architektur, Datenflüsse und alle ADRs: `docs/ARCHITECTURE.md`. Projektformat: `docs/PROJECT_FORMAT.md`.

## Generierte Bereiche in `WikiNachEpub.html` nicht von Hand editieren

- `<!-- HELP:BEGIN -->`…`<!-- HELP:END -->` wird aus `docs/BENUTZERHANDBUCH.md` + `docs/USER_GUIDE.md` erzeugt → nach Änderungen `python3 tools/embed_help.py`.
- `<!-- FONTS:BEGIN -->`…`<!-- FONTS:END -->` wird aus `assets/fonts/` erzeugt → `python3 tools/embed_fonts.py`.
- Beide Handbücher müssen **dieselbe Kapitelnummerierung** behalten; die Kontext-Hilfe verlinkt IDs wie `help-sec-3-1`.
- Die Unit-Tests prüfen die Aktualität der Einbettungen (`embed_help.py --check` u. a.) – vergessenes Einbetten schlägt als Test fehl.

## Tests (kein Lint/Typecheck vorhanden)

```sh
./tests/run_unit_tests.sh                     # Unit-Tests, nur macOS (JavaScriptCore jsc)
python3 tests/browser/run_browser_tests.py    # E2E, Headless-Firefox, Live-Wikipedia
python3 tests/validate_epub.py <datei.epub>   # EPUBCheck-nahe Prüfung beliebiger EPUBs
```

- Unit-Tests laufen mit macOS `jsc` (Pfad überschreibbar per `JSC=…`). `tests/extract_app.py` extrahiert das App-Skript aus der HTML-Datei, gebündelt mit `tests/unit/jsc_shim.js` (nur minimale TextEncoder/URL-Shims) und `tests/unit/core.test.js`; die erzeugte Test-EPUB in `tests/out/` wird mitvalidiert.
- E2E braucht **Netzzugriff auf \*.wikipedia.org / \*.wikimedia.org** (Live-API) und Firefox (Standardpfad `/Applications/Firefox.app/…`, überschreibbar per `--firefox`/`FIREFOX`); testet u. a. 4 Exportkonfigurationen inkl. Validierung.
- Bei Releases zusätzlich offizielles EPUBCheck (Java) ausführen.

## Häufige Fallstricke

- Neue UI-Texte **immer in beiden Sprachen** in `UI_TEXTS` (de/en) anlegen – ein Unit-Test erzwingt identische Schlüssel und Platzhalter (ADR-011).
- `Api-User-Agent`-Header nur bei `*.wikipedia.org`-API-Aufrufen, **nicht** bei Media-Downloads von `upload`/`thumb.wikimedia.org` (CORS scheitert sonst, ADR-005). Wikipedia-Freundlichkeit (max. 2 parallele Requests, Backoff bei 429/5xx) läuft über `RequestQueue` – nicht umbauen.
- XHTML-Export ist eine **Whitelist-Kopie** (`XhtmlWriter`), kein Blacklist-Scrubbing. Neue Wikipedia-Markup-Varianten führen zu verlorener Formatierung, nie zu invalidem XHTML (ADR-003).
- Test-Hooks: `window.W2E` ist exportiert; `window.W2E_NO_AUTOSTART = true` unterdrückt den UI-Start (nutzen Tests und Desktop-Hülle).
- Kein ZIP64: EPUBs über 4 GB sind nicht möglich (ADR-002).

## Desktop & Release

- Die Desktop-App ist eine Tauri-2-Hülle um die **unveränderte** HTML-Datei (`tools/build_desktop.py` kopiert sie nach `desktop/dist/`). Bauen: `python3 tools/build_desktop.py` (braucht Rust + `cargo install tauri-cli --version "^2" --locked`). Smoke-Test der gepackten App: `W2E_SMOKE_TEST=1 build/desktop/WikiNachEpub.app/Contents/MacOS/wikinachepub`.
- CI (`.github/workflows/desktop-windows.yml`) baut **nur Windows**, nur bei Release-Tags `vX.Y.Z` oder manuell; macOS wird lokal gebaut.
- Versionierung: SemVer + Conventional Commits (Commit-Meldungen auf Englisch), `main` stabil, Entwicklung in Feature-Branches (z. B. `feat/v1.7`), Releases als Tag `vX.Y.Z`.
- Landing Page: `site/` (statisch, ohne externe Ressourcen) wird per `.github/workflows/pages.yml` bei Push auf `main` nach GitHub Pages veröffentlicht, die App zusätzlich unter `/app/`. Screenshots: `tools/make_screenshot.py --scenario tools/landing_scenario.js …` (siehe README „Landing Page“), Bildnachweise: `tools/screenshot_credits.py --landing`. Bei sichtbaren UI-Änderungen die Screenshots neu erzeugen.
- Landing Page bei Releases: `softwareVersion` im JSON-LD von `site/index.html` auf die neue Version setzen. Bei **jeder wichtigen Version** zusätzlich oben im Abschnitt `#neu` einen Eintrag ergänzen (de + en, Kurzbeschreibung plus Nutzen als `.benefit`, siehe Kommentar dort) und die Versionsnummer der „Neu“-Plakette im Hero anpassen. `tests/check_site.py` (läuft in den Unit-Tests) prüft Version, Plakette, Bildmaße und leere Dateien.
- Der Pages-Workflow vergleicht nach dem Deploy jede Datei live mit dem Repository (Job „Live-Seite prüfen“). Schlägt er fehl, war das Deployment unvollständig: Workflow erneut starten.
- Doku gehört zum Feature-Umfang: README, beide Handbücher (de + en, gleiche Kapitel), CHANGELOG.md mitpflegen; danach `python3 tools/embed_help.py` nicht vergessen.
