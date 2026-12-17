# WikiNachEpub

**[Deutsch](#deutsch)** · **[English](#english)**

---

## Deutsch

**Wikipedia-Artikel und -Kategorien als EPUB-3.3-E-Book – vollständig im Browser, in einer einzigen HTML-Datei.**

<sub>Bis Version 1.7.1 hieß das Programm „wiki2epub“. Projektdateien von damals (`.wiki2epub.json`) lassen sich weiterhin öffnen.</sub>

![WikiNachEpub: Kategorie „Zwergplanet“ geladen, Buchliste, Cover-Editor und Größenanzeige](docs/images/screenshot.png)

<sub>Screenshot: Kategorie „Zwergplanet“ der deutschsprachigen Wikipedia mit Cover-Collage aus dem Artikel „Pluto“. Die Vorschaubilder stammen von Wikimedia Commons; Urheber und Lizenzen: [docs/images/SCREENSHOT_CREDITS.md](docs/images/SCREENSHOT_CREDITS.md).</sub>

- 🔒 **Datensparsam:** WikiNachEpub hat keinen eigenen Server, kein Tracking, keine Analyse und keine Werbung. Die App spricht ausschließlich direkt mit Wikipedia und Wikimedia Commons, um Artikel und Bilder abzurufen. Deine Auswahl, Projekte und die automatische Sicherung bleiben lokal auf deinem Rechner.
- 👤 **Kein Konto nötig:** keine Registrierung, keine Anmeldung, weder bei WikiNachEpub noch bei Wikipedia. Datei öffnen oder App starten genügt.
- 🆓 **Freie Software:** kostenlos und quelloffen unter der [MIT-Lizenz](LICENSE). Du darfst WikiNachEpub nutzen, untersuchen, verändern und weitergeben.

> ⚠️ **Hinweis: Dieses Projekt ist „Vibecode“.** Quellcode, Tests und Dokumentation wurden überwiegend von einer KI (Anthropic Claude) nach den Vorgaben und Rückmeldungen des Projektinhabers erzeugt. Es gibt automatisierte Tests (Unit- und End-to-End-Tests mit einer EPUB-Strukturprüfung; das offizielle EPUBCheck wird vor Releases von Hand ausgeführt), aber **kein unabhängiges menschliches Code-Review und kein Sicherheitsaudit**. Die Nutzung erfolgt auf eigenes Risiko und ohne Gewähr (siehe MIT-Lizenz). Hinweise auf Fehler sind willkommen: https://github.com/cgdd-code/WikiNachEpub

### Sofort ausprobieren: online starten

Die App läuft direkt im Browser, ohne Download: **<https://cgdd-code.github.io/WikiNachEpub/app/>**
Eine Vorstellung mit Beispiel und Screenshots gibt es auf der Projektseite: <https://cgdd-code.github.io/WikiNachEpub/>

Die Online-Version ist dieselbe Datei wie im Release (Stand des Branches `main`) und läuft ebenfalls komplett lokal in deinem Browser.

### Der einfachste Weg: `WikiNachEpub.html` öffnen

Es muss nichts installiert werden: Die komplette Anwendung steckt in der einen Datei **`WikiNachEpub.html`**. Datei herunterladen, im Browser öffnen – fertig.

#### 1. Datei herunterladen

1. Öffne die Seite des neuesten Releases: <https://github.com/cgdd-code/WikiNachEpub/releases/latest>
2. Scrolle zum Abschnitt **Assets** (ggf. aufklappen).
3. Klicke auf **WikiNachEpub.html**. Der Browser speichert die Datei, z. B. in „Downloads“.

Jedes Release enthält die HTML-Datei der jeweiligen Version. Ältere Versionen findest du unter <https://github.com/cgdd-code/WikiNachEpub/releases>.

#### 2. Datei im Browser öffnen

Lege die Datei an einen beliebigen Ort (z. B. „Dokumente“). Installiert wird nichts, die Datei wird nur geöffnet:

- **Doppelklick:** öffnet `WikiNachEpub.html` im Standardbrowser.
- **Chrome, Edge oder Firefox:** Browser öffnen, `Strg + O` (macOS: `⌘ + O`) drücken und die Datei auswählen – oder die Datei in ein offenes Browserfenster ziehen.

Die App läuft danach komplett lokal im Browser. Nur das Herunterladen der Wikipedia-Artikel braucht eine Internetverbindung; EPUB-Erstellung und Projektverwaltung funktionieren auch offline. Unterstützte Versionen: Chrome/Edge ≥ 103, Firefox ≥ 113, Safari ≥ 16.4.

### Optional: Desktop-App für macOS und Windows

> **Nicht nötig.** Die Desktop-App kann nichts, was die HTML-Datei nicht auch kann. Sie ist nur eine Hülle um dieselbe Datei – für alle, die WikiNachEpub lieber wie ein normales Programm starten möchten. Einziger Unterschied: Beim Export fragt ein Speichern-Dialog nach Ort und Dateiname.

Die Installer liegen ebenfalls unter **Assets** im [neuesten Release](https://github.com/cgdd-code/WikiNachEpub/releases/latest):

| System | Datei | Hinweis |
|---|---|---|
| macOS (Apple Silicon und Intel) | `WikiNachEpub_<Version>_universal.dmg` | DMG öffnen, **WikiNachEpub** auf **Programme** ziehen |
| Windows (64 Bit) | `WikiNachEpub_<Version>_x64-setup.exe` oder `WikiNachEpub_<Version>_x64_en-US.msi` | Installer starten; WebView2 wird bei Bedarf nachinstalliert |

**Die Apps sind nicht signiert.** Eine Signatur bzw. Notarisierung kostet bei Apple und Microsoft Geld und lohnt sich für ein kostenloses Hobbyprojekt nicht. Deshalb warnen beide Systeme beim ersten Start. Die App muss einmalig freigegeben werden – wer das nicht möchte, nimmt einfach die HTML-Datei.

**macOS 15 und neuer:**

1. App in **Programme** doppelklicken. Die Warnung „‚WikiNachEpub‘ wurde nicht geöffnet“ mit **Fertig** schließen (*nicht* „In den Papierkorb legen“).
2. **Systemeinstellungen → Datenschutz & Sicherheit** öffnen, ganz nach unten scrollen und bei „WikiNachEpub wurde blockiert“ auf **Dennoch öffnen** klicken.
3. Mit Passwort oder Touch ID bestätigen, dann **Öffnen**. Danach startet die App normal.

Bei macOS 14 und älter genügt: Rechtsklick auf die App → **Öffnen**. Meldet macOS, die App sei „beschädigt“, hilft im Terminal:

```sh
xattr -dr com.apple.quarantine /Applications/WikiNachEpub.app
```

**Windows:** Bei der Meldung „Der Computer wurde durch Windows geschützt“ auf **Weitere Informationen → Trotzdem ausführen** klicken.

Ausführliche Anleitung: [docs/BENUTZERHANDBUCH.md](docs/BENUTZERHANDBUCH.md), Kapitel 1.

### Funktionen

- **Drei Eingabemodi:**
  - **Kategorie** mit Unterkategorien bis Tiefe 2 und vollständiger Pagination
  - **Einzelne Artikel** als URLs oder Titel, Weiterleitungen werden aufgelöst
  - **Basisartikel**: verlinkte Artikel eines Listenartikels in der Reihenfolge des Artikels
- **Mehrsprachig:** de, en und jede andere Wikipedia-Sprache, frei mischbar. Artikel werden eindeutig als `lang:Titel` geführt.
- **Kuratierung:** filterbare Auswahl, Drag & Drop, direkte Eingabe der Positionsnummer, Mehrfachauswahl zum gemeinsamen Verschieben oder Sortieren als Block, Statusanzeige, Warnung ab 250 Artikeln, Hinweis auf Kapitel mit breiten Tabellen.
- **Reader-Presets:** Generisch (Standard), Kindle, Kobo, Tolino/PocketBook, Xteink X3/X4, Apple Books, Desktop. Formeln wahlweise als PNG, natives MathML oder (Xteink) im Fließtext als Text, Tabellen- und CSS-Profile je Gerät.
- **Tabellen** wahlweise wie im Original, **lesefreundlich** (breite Tabellen als Datensätze, auch mit verbundenen Zellen und mehrzeiligen Kopfzeilen), **als Bild** (breite oder alle Tabellen; zoombar, überall gleich dargestellt, mit Alternativtext) oder entfernt – für das ganze Buch und abweichend je Kapitel in der Vorschau. Navigationsboxen wie „Teil einer Serie über …“ werden entfernt.
- **Eigene Einleitung** mit einfacher Formatierung und optionalem Autor, der in den Metadaten und im Quellenanhang genannt wird.
- **Eigene Texte** als zusätzliche Kapitel, frei zwischen den Artikeln positionierbar, mit derselben Formatierung und optionalem Autor.
- **Inhalt:**
  - Umfang „Nur Artikel“ oder „Artikel und Quellen“ (mit funktionierenden Fußnoten), dabei optional ohne den Abschnitt „Weblinks“
  - Bearbeitungs- und Navigationselemente optional behalten
  - Link-Modi: Deaktiviert, Smart Links (buchintern), Online-Links
- **Bilder:**
  - Sechs Qualitätsstufen (0–5)
  - Eine Quelle pro Bild, lokale Canvas-Skalierung
  - SVG wird mit weißem Hintergrund gerastert
  - Icons sowie Audio- und Video-Dateien werden gefiltert
- **Cover-Editor** mit drei Arten:
  - **Artikelbilder:** Bilder aus einem Artikel, sechs Layouts (inkl. Collagen), fünf eingebettete Schriften, sechs Farbschemata
  - **Grafik:** ohne Bilder – einfarbig, Farbverlauf von Seite oder Ecke, dezente Muster, geometrische Formen mit Text in oder neben der Form; Titel, Autor und Jahr aus den Metadaten vorbelegt und nur fürs Cover änderbar, dazu ein Freitext
  - **Eigene Bilder:** bis zu vier Bilder vom eigenen Rechner
  - **Würfeln** für zufällige Entwürfe, beim Grafik-Cover mit Farbharmonien und lesbarem Kontrast. Ohne Cover fragt der Export vorher nach (abschaltbar).
- **Zufallsauswahl** bei großen Trefferlisten, um die Artikelzahl auf ein vertretbares Maß zu reduzieren.
- **Metadaten** automatisch vorbelegt und editierbar.
- **Namensnennung** wählbar: Quellen am Buchende plus Bildnachweise, nur Quellen am Buchende, oder Privat.
- **Live-Größenvorschau:** Schätzung, die schrittweise zur berechneten Größe wird. Ab 500 MB erscheint eine ernste Warnung.
- **Valides EPUB 3.3:**
  - eigener ZIP-Writer (`CompressionStream`, Fallback STORE)
  - `content.opf`, `nav.xhtml`, `toc.ncx`, strikt serialisiertes XHTML
- **Oberfläche auf Deutsch und Englisch**, jederzeit umschaltbar. Die Benutzerhandbücher sind als **Hilfe** eingebaut (F1, Kontext-„?“ an jedem Bereich, offline verfügbar).
- **Projekte speichern und austauschen** im offenen JSON-Format, mit automatischer Sicherung der letzten Sitzung.
- **KI-Zusammenstellung:** Ein Assistent erzeugt aus Vorlagen (Reiseführer, Themenheft, Persönlichkeiten, Begleitbuch zu einem Werk, Lernbuch, Zeitreise, Geburtstags- oder Jubiläumsbuch) einen Prompt für einen KI-Assistenten deiner Wahl; dessen Antwort (JSON) lässt sich direkt einfügen und importieren. WikiNachEpub selbst ruft keine KI auf.
- **Rückgängig/Wiederholen** für alle Änderungen am Buch (Strg/⌘ + Z) und eine **Kapitelvorschau**.
- **Wikipedia-freundlich:** höchstens zwei parallele Anfragen, Backoff bei 429/503, `Api-User-Agent`, Abbrechen jederzeit möglich, transparentes Meldungsprotokoll.

### Dokumentation

| Dokument | Inhalt |
|---|---|
| [docs/BENUTZERHANDBUCH.md](docs/BENUTZERHANDBUCH.md) | Benutzerhandbuch (Deutsch) |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Benutzerhandbuch (Englisch) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architektur, Datenflüsse, Tauri-Hinweise, Architekturentscheidungen (ADR) |
| [docs/PROJECT_FORMAT.md](docs/PROJECT_FORMAT.md) | Spezifikation des Projekt- und Austauschformats (`.wikinachepub.json`) mit JSON-Schema |
| [CHANGELOG.md](CHANGELOG.md) | Versionshistorie |

### Austauschformat für Zusammenstellungen (`.wikinachepub.json`)

Zusammenstellungen lassen sich als Projektdatei speichern, weitergeben und von anderen Programmen erzeugen. Die Datei ist ein kleines UTF-8-JSON-Dokument **ohne Artikelinhalte**. Sie enthält:
- Artikel (Sprachversion + Titel) in Kapitelreihenfolge
- Einstellungen
- Cover-Gestaltung (Artikelbilder über ihre Dateinamen, eigene Bilder verkleinert eingebettet)
- Metadaten, eine optionale Einleitung und eigene Texte samt Position

```json
{
  "format": "wikinachepub-project",
  "formatVersion": "2.0",
  "articles": [
    { "lang": "de", "title": "Ceres (Zwergplanet)" },
    { "lang": "en", "title": "Pluto" }
  ],
  "options": { "preset": "kobo", "imageLevel": 2 }
}
```

**Auf Weiterentwicklung ausgelegt:**
- **Versionierung:** `formatVersion` folgt dem Schema `MAJOR.MINOR`. Dateien derselben Hauptversion bleiben lesbar; neue Nebenversionen fügen nur optionale Felder hinzu.
- **Round-Trip:** Unbekannte Felder werden ignoriert, beim Speichern aber unverändert erhalten.
- **Erweiterungen:** Zusatzdaten anderer Programme gehören in den Namensraum `extensions`, z. B. `"org.example.tool": {…}`.
- **Robustheit:** Ungültige Werte führen zu Standardwerten und einer Warnung, nie zum Abbruch.

Vollständige Spezifikation: [docs/PROJECT_FORMAT.md](docs/PROJECT_FORMAT.md) · JSON-Schema: [docs/wikinachepub-project.schema.json](docs/wikinachepub-project.schema.json)

### Für Entwickler

#### Projektstruktur

```
WikiNachEpub.html                die komplette Anwendung (HTML + CSS + JS)
docs/                            Benutzer- und Entwicklerdokumentation (Quelle der eingebauten Hilfe)
tools/embed_help.py              bettet die Handbücher als Hilfe in WikiNachEpub.html ein
tools/embed_fonts.py             bettet die Cover-Schriften (assets/fonts) ein
tools/build_desktop.py           baut die Desktop-App (Tauri 2)
assets/                          Schriften, App-Icon
site/                            Landing Page für GitHub Pages (index.html, Screenshots, Bildnachweise)
desktop/src-tauri/               Tauri-2-Projekt (Desktop-Hülle)
.github/workflows/               Windows-Build, Release-Dateien und GitHub Pages in GitHub Actions
tests/run_unit_tests.sh          Unit-Tests der DOM-freien Module (macOS jsc)
tests/browser/                   End-to-End-Test in Headless-Firefox gegen Live-Wikipedia
tests/validate_epub.py           EPUB-Strukturprüfung (EPUBCheck-nahe Regeln)
```

#### Desktop-App bauen

Voraussetzung ist Rust (https://rustup.rs) sowie `cargo install tauri-cli --version "^2" --locked`.

```sh
python3 tools/build_desktop.py                                                # macOS: build/desktop/*.app, *.dmg
W2E_SMOKE_TEST=1 build/desktop/WikiNachEpub.app/Contents/MacOS/wikinachepub   # Selbsttest der gepackten App
```

Die Windows-Installer baut GitHub Actions automatisch bei Release-Tags (`vX.Y.Z`) oder manuell über *Actions → Desktop-Build (Windows) → Run workflow*. Bei Release-Tags hängt der Workflow die Installer und `WikiNachEpub.html` an das Release. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), Abschnitt 10.1.

#### Screenshot aktualisieren

```sh
python3 tools/make_screenshot.py      # Headless-Firefox (Marionette), schreibt docs/images/screenshot.png
python3 tools/screenshot_credits.py   # Bildnachweise der sichtbaren Vorschaubilder → docs/images/SCREENSHOT_CREDITS.md
```

Das Skript bedient die Oberfläche über `tools/screenshot_scenario.js` gegen die Live-Wikipedia und braucht nur ein installiertes Firefox.

#### Landing Page (GitHub Pages)

Die Projektseite liegt in `site/`. Der Workflow `.github/workflows/pages.yml` veröffentlicht sie bei jedem Push auf `main`, der `site/` oder `WikiNachEpub.html` ändert, zusammen mit der App unter `app/`. Einmalig nötig: *Settings → Pages → Source: GitHub Actions*.

Die Screenshots (Beispiel „Städtereise Rom“) entstehen mit dem Szenario `tools/landing_scenario.js`:

```sh
for l in de en; do
  python3 tools/make_screenshot.py --scenario tools/landing_scenario.js --lang $l \
    --height 1300 --color-scheme light --out-dir /tmp/w2e-shots
done
python3 tools/screenshot_credits.py --landing   # Bildnachweise → site/credits.html
```

Der Abschnitt **Neuigkeiten** (`#neu`) wird bei jeder wichtigen Version oben ergänzt; die „Neu“-Plakette im Hero nennt dieselbe Version. `tests/check_site.py` prüft das zusammen mit Bildmaßen, JSON-LD-Version und leeren Dateien. Nach jedem Deploy vergleicht der Workflow alle Dateien live mit dem Repository.

Die PNG-Dateien werden danach nach `site/images/` übernommen; `hero`, `cover` und `preview` als JPEG (z. B. mit `sips -s format jpeg`), die Vorschau auf 1100 px Höhe beschnitten.

#### Hilfe pflegen

Die Handbücher in `docs/` sind die einzige Quelle der eingebauten Hilfe. Nach Änderungen ausführen:

```sh
python3 tools/embed_help.py
```

Beide Handbücher müssen dieselbe Kapitelnummerierung behalten, weil die Kontext-Hilfe darauf verweist.

#### Tests

```sh
./tests/run_unit_tests.sh                       # Unit-Tests + Test-EPUB validieren
python3 tests/browser/run_browser_tests.py      # E2E: UI, Live-API, 4 Exporte, Validierung
python3 tests/validate_epub.py mein-buch.epub   # beliebige EPUB-Datei prüfen
```

Für die vollständige Spezifikationsprüfung zusätzlich das offizielle [EPUBCheck](https://github.com/w3c/epubcheck) (Java) verwenden.

#### Versionierung

[Semantic Versioning](https://semver.org/lang/de/) und [Conventional Commits](https://www.conventionalcommits.org/de/). `main` ist stabil, entwickelt wird in Feature-Branches. Releases werden getaggt (`vX.Y.Z`).

### Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Die eingebetteten Schriften stehen unter OFL 1.1 bzw. Apache 2.0, siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Die mit WikiNachEpub erzeugten Inhalte unterliegen den Lizenzen der Wikipedia (Texte: CC BY-SA 4.0) und der jeweiligen Bilddateien.

### Haftungsausschluss

WikiNachEpub wird unentgeltlich und **„wie besehen“ („as is“)** zur Verfügung gestellt, ohne jede ausdrückliche oder stillschweigende Gewährleistung. Das gilt insbesondere für Fehlerfreiheit, Vollständigkeit, Verfügbarkeit, die Eignung für einen bestimmten Zweck sowie für die Richtigkeit, Vollständigkeit und Aktualität der von Wikipedia abgerufenen Inhalte.

- **Nutzung auf eigenes Risiko.** Die Nutzung der Software und der damit erzeugten Dateien erfolgt auf eigene Verantwortung. Sichere wichtige Daten vor der Nutzung.
- **Keine Haftung.** Soweit gesetzlich zulässig, ist jede Haftung der Urheber und Mitwirkenden für Schäden jeglicher Art ausgeschlossen, die aus der Nutzung oder Nichtnutzbarkeit der Software entstehen. Das umfasst insbesondere Datenverlust, fehlerhafte oder unvollständige E-Books, Schäden an Geräten oder Programmen, entgangenen Gewinn und Folgeschäden.
- **Unberührt bleibt** die Haftung, die gesetzlich nicht ausgeschlossen werden kann. Dazu gehören Vorsatz und grobe Fahrlässigkeit, die Verletzung von Leben, Körper oder Gesundheit sowie eine zwingende Haftung nach dem Produkthaftungsgesetz.
- **Inhalte und Rechte Dritter.** Die Inhalte stammen von Wikipedia und Wikimedia Commons und unterliegen deren Lizenzen (Texte: CC BY-SA 4.0; Bilder: jeweilige Lizenz der Datei). Für die Einhaltung dieser Lizenzen ist verantwortlich, wer erzeugte E-Books nutzt oder weitergibt. Das gilt besonders für die Namensnennung, wenn die Option „Privat“ gewählt wurde. Ebenso gelten die Nutzungsbedingungen der Wikimedia Foundation.
- **Kein Zusammenhang mit Wikipedia.** WikiNachEpub ist ein unabhängiges Projekt und steht in keiner Verbindung zur Wikimedia Foundation. „Wikipedia“ ist eine Marke der Wikimedia Foundation.
- Maßgeblich ist der Lizenztext in [LICENSE](LICENSE). Dieser Haftungsausschluss erläutert und ergänzt ihn. Sollte eine Bestimmung unwirksam sein, bleiben die übrigen wirksam.

---

## English

**Turn Wikipedia articles and categories into EPUB 3.3 e-books – entirely in your browser, in a single HTML file.**

<sub>Up to version 1.7.1 the program was called “wiki2epub”. Project files from that time (`.wiki2epub.json`) can still be opened.</sub>

![WikiNachEpub: category “Zwergplanet” loaded, book list, cover editor and size display](docs/images/screenshot.png)

<sub>Screenshot: the category “Zwergplanet” (dwarf planets) of the German Wikipedia with a cover collage from the article “Pluto”. The preview images come from Wikimedia Commons; authors and licences: [docs/images/SCREENSHOT_CREDITS.md](docs/images/SCREENSHOT_CREDITS.md).</sub>

- 🔒 **Privacy-friendly:** WikiNachEpub has no server of its own, no tracking, no analytics and no ads. The app only talks directly to Wikipedia and Wikimedia Commons to fetch articles and images. Your selection, projects and the automatic backup stay on your computer.
- 👤 **No account needed:** no registration and no sign-in, neither with WikiNachEpub nor with Wikipedia. Just open the file or start the app.
- 🆓 **Free software:** free of charge and open source under the [MIT licence](LICENSE). You may use, study, modify and share WikiNachEpub.

> ⚠️ **Note: this project is “vibecode”.** The source code, tests and documentation were largely generated by an AI (Anthropic Claude) following the instructions and feedback of the project owner. There are automated tests (unit and end-to-end tests with an EPUB structure check; the official EPUBCheck is run manually before releases), but **no independent human code review and no security audit**. Use at your own risk and without warranty (see the MIT licence). Bug reports are welcome: https://github.com/cgdd-code/WikiNachEpub

### Try it right away: start online

The app runs directly in your browser, no download needed: **<https://cgdd-code.github.io/WikiNachEpub/app/>**
An introduction with an example and screenshots is on the project page: <https://cgdd-code.github.io/WikiNachEpub/>

The online version is the same file as in the release (state of the `main` branch) and also runs entirely locally in your browser.

### The easiest way: open `WikiNachEpub.html`

Nothing needs to be installed: the complete application is contained in the single file **`WikiNachEpub.html`**. Download the file, open it in your browser – done.

#### 1. Download the file

1. Open the page of the latest release: <https://github.com/cgdd-code/WikiNachEpub/releases/latest>
2. Scroll down to the **Assets** section (expand it if necessary).
3. Click **WikiNachEpub.html**. Your browser saves the file, e.g. in “Downloads”.

Every release contains the HTML file of that version. Older versions are listed at <https://github.com/cgdd-code/WikiNachEpub/releases>.

#### 2. Open the file in your browser

Put the file anywhere you like (e.g. “Documents”). Nothing is installed, the file is simply opened:

- **Double-click:** opens `WikiNachEpub.html` in your default browser.
- **Chrome, Edge or Firefox:** open the browser, press `Ctrl + O` (macOS: `⌘ + O`) and select the file – or drag the file into an open browser window.

The app then runs entirely locally in your browser. Only downloading Wikipedia articles needs an internet connection; creating EPUBs and managing projects also work offline. Supported versions: Chrome/Edge ≥ 103, Firefox ≥ 113, Safari ≥ 16.4.

### Optional: desktop app for macOS and Windows

> **Not required.** The desktop app cannot do anything the HTML file cannot do. It is just a wrapper around the same file – for anyone who prefers to start WikiNachEpub like a regular program. The only difference: on export, a save dialog asks for the location and file name.

The installers are also listed under **Assets** in the [latest release](https://github.com/cgdd-code/WikiNachEpub/releases/latest):

| System | File | Note |
|---|---|---|
| macOS (Apple silicon and Intel) | `WikiNachEpub_<version>_universal.dmg` | Open the DMG and drag **WikiNachEpub** onto **Applications** |
| Windows (64-bit) | `WikiNachEpub_<version>_x64-setup.exe` or `WikiNachEpub_<version>_x64_en-US.msi` | Run the installer; WebView2 is installed if missing |

**The apps are not signed.** Signing or notarization costs money at Apple and Microsoft, which is not worthwhile for a free hobby project. Both systems therefore warn on first launch. You have to allow the app once – if you would rather not, simply use the HTML file.

**macOS 15 and later:**

1. Double-click the app in **Applications**. Close the warning “‘WikiNachEpub’ Not Opened” with **Done** (*not* “Move to Trash”).
2. Open **System Settings → Privacy & Security**, scroll all the way down and click **Open Anyway** next to “WikiNachEpub was blocked”.
3. Confirm with your password or Touch ID, then click **Open**. From then on, the app starts normally.

On macOS 14 and earlier, it is enough to right-click the app → **Open**. If macOS reports that the app “is damaged”, run this in Terminal:

```sh
xattr -dr com.apple.quarantine /Applications/WikiNachEpub.app
```

**Windows:** when “Windows protected your PC” appears, click **More info → Run anyway**.

Detailed instructions: [docs/USER_GUIDE.md](docs/USER_GUIDE.md), chapter 1.

### Features

- **Three input modes:**
  - **Category** with subcategories down to depth 2 and full pagination
  - **Individual articles** as URLs or titles; redirects are resolved
  - **Base article**: the linked articles of a list article, in the order of the article
- **Multilingual:** de, en and any other Wikipedia language, freely mixed. Articles are uniquely identified as `lang:Title`.
- **Curation:** filterable selection, drag & drop, typing a position number, multi-selection to move or sort entries together as a block, status display, warning from 250 articles, hint on chapters with wide tables.
- **Reader presets:** Generic (default), Kindle, Kobo, Tolino/PocketBook, Xteink X3/X4, Apple Books, Desktop. Formulas as PNG, native MathML or (Xteink) inline as text, table and CSS profiles per device.
- **Tables** as in the original, **reader-friendly** (wide tables as records, also with merged cells and multi-row headers), **as images** (wide or all tables; zoomable, identical on every reader, with alternative text) or removed – for the whole book and, if needed, differently per chapter in the preview. Navigation boxes such as “Part of a series on …” are removed.
- **Your own introduction** with simple formatting and an optional author, who is named in the metadata and in the sources appendix.
- **Custom texts** as additional chapters, placed anywhere between the articles, with the same formatting and an optional author.
- **Content:**
  - Scope “Articles only” or “Articles and sources” (with working footnotes), optionally without the “External links” section
  - Optionally keep editing and navigation elements
  - Link modes: disabled, smart links (within the book), online links
- **Images:**
  - Six quality levels (0–5)
  - One source per image, local canvas scaling
  - SVG is rasterized on a white background
  - Icons as well as audio and video files are filtered out
- **Cover editor** with three types:
  - **Article images:** images from an article, six layouts (including collages), five embedded fonts, six colour schemes
  - **Graphic:** no images – solid colour, gradients from a side or corner, subtle patterns, geometric shapes with text inside or beside the shape; title, author and year pre-filled from the metadata and editable for the cover only, plus a free text
  - **Own images:** up to four images from your computer
  - **Roll the dice** for random drafts, for graphic covers with colour harmonies and readable contrast. Without a cover, the export asks first (can be turned off).
- **Random selection** for large result lists, to reduce the number of articles to a reasonable size.
- **Metadata** pre-filled automatically and editable.
- **Attribution** of your choice: sources at the end of the book plus image credits, sources at the end only, or private.
- **Live size preview:** an estimate that gradually becomes the computed size. From 500 MB a serious warning appears.
- **Valid EPUB 3.3:**
  - own ZIP writer (`CompressionStream`, STORE fallback)
  - `content.opf`, `nav.xhtml`, `toc.ncx`, strictly serialized XHTML
- **User interface in German and English**, switchable at any time. The user guides are built in as **help** (F1, context “?” on every section, available offline).
- **Save and exchange projects** in an open JSON format, with automatic backup of the last session.
- **AI compilation:** a wizard builds a prompt from templates (travel guide, topical reader, notable people, companion to a work, study book, journey through time, birthday or anniversary book) for an AI assistant of your choice; its answer (JSON) can be pasted and imported directly. WikiNachEpub itself does not call any AI.
- **Undo/redo** for all changes to the book (Ctrl/⌘ + Z) and a **chapter preview**.
- **Wikipedia-friendly:** at most two parallel requests, backoff on 429/503, `Api-User-Agent`, cancel at any time, transparent message log.

### Documentation

| Document | Contents |
|---|---|
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | User guide (English) |
| [docs/BENUTZERHANDBUCH.md](docs/BENUTZERHANDBUCH.md) | User guide (German) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, data flows, Tauri notes, architecture decision records (ADR) – in German |
| [docs/PROJECT_FORMAT.md](docs/PROJECT_FORMAT.md) | Specification of the project and exchange format (`.wikinachepub.json`) with JSON schema – in German, with an English summary |
| [CHANGELOG.md](CHANGELOG.md) | Version history – in German |

### Exchange format for compilations (`.wikinachepub.json`)

Compilations can be saved as project files, shared and generated by other programs. The file is a small UTF-8 JSON document **without article contents**. It contains:
- the articles (language edition + title) in chapter order
- the settings
- the cover design (article images referenced by file name, own images embedded scaled down)
- the metadata, an optional introduction and custom texts with their positions

```json
{
  "format": "wikinachepub-project",
  "formatVersion": "2.0",
  "articles": [
    { "lang": "de", "title": "Ceres (Zwergplanet)" },
    { "lang": "en", "title": "Pluto" }
  ],
  "options": { "preset": "kobo", "imageLevel": 2 }
}
```

**Designed to evolve:**
- **Versioning:** `formatVersion` follows the `MAJOR.MINOR` scheme. Files of the same major version remain readable; new minor versions only add optional fields.
- **Round trip:** unknown fields are ignored, but preserved unchanged when saving.
- **Extensions:** additional data from other programs belongs in the `extensions` namespace, e.g. `"org.example.tool": {…}`.
- **Robustness:** invalid values lead to defaults and a warning, never to an abort.

Full specification: [docs/PROJECT_FORMAT.md](docs/PROJECT_FORMAT.md) · JSON schema: [docs/wikinachepub-project.schema.json](docs/wikinachepub-project.schema.json)

### For developers

#### Project structure

```
WikiNachEpub.html                the complete application (HTML + CSS + JS)
docs/                            user and developer documentation (source of the built-in help)
tools/embed_help.py              embeds the user guides as help in WikiNachEpub.html
tools/embed_fonts.py             embeds the cover fonts (assets/fonts)
tools/build_desktop.py           builds the desktop app (Tauri 2)
assets/                          fonts, app icon
site/                            landing page for GitHub Pages (index.html, screenshots, image credits)
desktop/src-tauri/               Tauri 2 project (desktop wrapper)
.github/workflows/               Windows build and release files in GitHub Actions
tests/run_unit_tests.sh          unit tests of the DOM-free modules (macOS jsc)
tests/browser/                   end-to-end test in headless Firefox against live Wikipedia
tests/validate_epub.py           EPUB structure check (rules close to EPUBCheck)
```

#### Building the desktop app

Requires Rust (https://rustup.rs) and `cargo install tauri-cli --version "^2" --locked`.

```sh
python3 tools/build_desktop.py                                                # macOS: build/desktop/*.app, *.dmg
W2E_SMOKE_TEST=1 build/desktop/WikiNachEpub.app/Contents/MacOS/wikinachepub   # self-test of the packaged app
```

GitHub Actions builds the Windows installers automatically for release tags (`vX.Y.Z`) or manually via *Actions → Desktop-Build (Windows) → Run workflow*. For release tags, the workflow attaches the installers and `WikiNachEpub.html` to the release. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), section 10.1.

#### Updating the screenshot

```sh
python3 tools/make_screenshot.py      # headless Firefox (Marionette), writes docs/images/screenshot.png
python3 tools/screenshot_credits.py   # credits of the visible preview images → docs/images/SCREENSHOT_CREDITS.md
```

The script drives the user interface via `tools/screenshot_scenario.js` against live Wikipedia and only needs an installed Firefox.

#### Landing page (GitHub Pages)

The project page lives in `site/`. The workflow `.github/workflows/pages.yml` publishes it on every push to `main` that changes `site/` or `WikiNachEpub.html`, together with the app under `app/`. Required once: *Settings → Pages → Source: GitHub Actions*.

The screenshots (example “city trip to Rome”) are produced by the scenario `tools/landing_scenario.js`:

```sh
for l in de en; do
  python3 tools/make_screenshot.py --scenario tools/landing_scenario.js --lang $l \
    --height 1300 --color-scheme light --out-dir /tmp/w2e-shots
done
python3 tools/screenshot_credits.py --landing   # image credits → site/credits.html
```

The **What's new** section (`#neu`) gets a new entry at the top for every important version; the “New” badge in the hero names the same version. `tests/check_site.py` checks this along with image sizes, the JSON-LD version and empty files. After each deployment the workflow compares every file live against the repository.

The PNG files are then copied to `site/images/`; `hero`, `cover` and `preview` as JPEG (e.g. with `sips -s format jpeg`), the preview cropped to 1100 px height.

#### Maintaining the help

The user guides in `docs/` are the only source of the built-in help. After changing them, run:

```sh
python3 tools/embed_help.py
```

Both user guides must keep the same chapter numbering, because the context help links to it.

#### Tests

```sh
./tests/run_unit_tests.sh                       # unit tests + validate the test EPUB
python3 tests/browser/run_browser_tests.py      # E2E: UI, live API, 4 exports, validation
python3 tests/validate_epub.py my-book.epub     # check any EPUB file
```

For a complete specification check, also use the official [EPUBCheck](https://github.com/w3c/epubcheck) (Java).

#### Versioning

[Semantic Versioning](https://semver.org/) and [Conventional Commits](https://www.conventionalcommits.org/). `main` is stable, development happens in feature branches. Releases are tagged (`vX.Y.Z`).

### Licence

The code is licensed under the [MIT licence](LICENSE). The embedded fonts are licensed under OFL 1.1 or Apache 2.0, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Content created with WikiNachEpub is subject to the licences of Wikipedia (text: CC BY-SA 4.0) and of the respective image files.

### Disclaimer

WikiNachEpub is provided free of charge and **“as is”**, without warranty of any kind, express or implied, including but not limited to freedom from errors, completeness, availability, fitness for a particular purpose, and the accuracy, completeness or currency of content retrieved from Wikipedia.

- **Use at your own risk.** You use the software and the files it creates on your own responsibility. Back up important data.
- **No liability.** To the maximum extent permitted by applicable law, the authors and contributors shall not be liable for any damages of any kind arising from the use of or inability to use the software. This includes, in particular, data loss, faulty or incomplete e-books, damage to devices or software, lost profits and consequential damages.
- **Not affected** is liability that cannot be excluded by law, such as for intent and gross negligence, for injury to life, body or health, and mandatory product liability.
- **Third-party content and rights.** Content comes from Wikipedia and Wikimedia Commons and is subject to their licences (text: CC BY-SA 4.0; images: the licence of each file). Whoever uses or shares the generated e-books is responsible for complying with these licences, especially attribution when the “Private” option was chosen. The Wikimedia Foundation’s Terms of Use also apply.
- **Not affiliated with Wikipedia.** WikiNachEpub is an independent project and is not affiliated with the Wikimedia Foundation. “Wikipedia” is a trademark of the Wikimedia Foundation.
- The licence text in [LICENSE](LICENSE) prevails. This disclaimer explains and supplements it. If any provision is held invalid, the remaining provisions remain in effect.
