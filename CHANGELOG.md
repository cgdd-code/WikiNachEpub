# Changelog

Alle nennenswerten Änderungen an diesem Projekt werden in dieser Datei dokumentiert.
Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

## [2.7.1] – 2026-12-20

### Behoben
- **Bildnachweise ohne CSS-Code:** Enthalten die Urheberangaben einer Datei eine Vorlage mit eingebetteten Formatvorgaben (z. B. ein Literaturzitat wie bei „Asteroids deluxe.jpg“ in der englischen Wikipedia), stand deren CSS-Code seitenlang im Bildnachweis. Jetzt erscheint nur noch der eigentliche Text.

## [2.7.0] – 2026-12-17

### Hinzugefügt
- **Tabellen als Bild:** Unter **Weitere Optionen → Tabellen** gibt es **Als Bild (breite Tabellen)** und **Als Bild (alle Tabellen)**. Die Tabellen werden als PNG gerendert, sehen damit auf jedem Reader gleich aus und lassen sich dort meist zoomen. Die Beschriftung bleibt Text, lange Tabellen werden auf mehrere Bilder mit wiederholter Kopfzeile verteilt, Zellbilder und Formeln kommen mit ins Bild (Bildnachweise wie gewohnt). Jedes Bild hat einen Alternativtext mit Größe und Spaltennamen. Bei Bildstufe 0 oder wenn der Browser das nicht kann, erscheinen breite Tabellen als Datensätze.
- **Tabellenmodus je Kapitel:** In der Kapitelvorschau lässt sich unter **Tabellen in diesem Kapitel** ein abweichender Modus wählen; die Vorschau zeigt das Ergebnis sofort. Kapitel mit eigenem Modus tragen im Buch-Inhalt den Hinweis „Tabellen: …“. Rückgängig/Wiederholen und automatische Sicherung berücksichtigen die Auswahl.
- Projektformat 2.4: neue Werte `image` und `imageAll` für `options.tables`, neues optionales Feld `articles[].tables`.

## [2.6.0] – 2026-12-16

### Hinzugefügt
- **Cover-Editor mit drei Arten:** Oben im Cover-Bereich wählst du zuerst **Artikelbilder** (wie bisher), **Grafik** oder **Eigene Bilder**. Ein Wechsel verwirft nichts; ins Buch kommt das Cover der gewählten Art.
- **Grafik-Cover ohne Bilder:** fünf Gestaltungen (Zentriert, Initiale, Taschenbuch-Bänder, Schweizer Raster, Doppelrahmen), Hintergrund einfarbig, als linearer oder radialer Farbverlauf von einer Seite, Ecke oder der Mitte oder mit dezentem Muster (Streifen, Punkte, Wellen, Raster, Schraffur), neun geometrische Formen mit frei wählbaren Farben, Text in oder neben der Form, oben, mittig oder unten. **Titel**, **Autor/Ersteller** und **Jahr** sind aus den Metadaten vorbelegt und lassen sich nur fürs Cover ändern, dazu kommt ein **Freitext** (z. B. Reihe oder Widmung). Die Schriftfarbe richtet sich automatisch nach dem besten Kontrast.
- **Würfeln beim Grafik-Cover:** kombiniert Gestaltung, Hintergrund, Form, Schrift und Farben nach Harmonieregeln (komplementär, analog, triadisch, geteilt komplementär, Ton in Ton) und erreicht an der Textstelle immer mindestens Kontrast 4,5 : 1 (WCAG AA).
- **Eigene Bilder:** bis zu vier Bilder (JPEG, PNG, WebP, GIF) vom eigenen Rechner, gestaltet mit den bekannten Layouts. Die Bilder werden auf höchstens 1600 px verkleinert und verlassen den Rechner nicht.
- Projektformat 2.3: neue optionale Cover-Felder `mode`, `graphic`, `texts` und `uploads` (eigene Bilder als Data-URL in der Projektdatei, nicht in der automatischen Sicherung).

### Behoben
- Cover-Titel: Lange Wörter werden nicht mehr mitten im Wort umbrochen; die Schrift wird zuerst verkleinert, bis jedes Wort in eine Zeile passt.

## [2.5.0] – 2026-12-15

### Hinzugefügt
- **Preset „Xteink X3/X4 (kleine Pocket-Reader)“** für die Mini-Reader mit 3,7- bzw. 4,3-Zoll-Display und nur 480 px Lesebreite. Formeln im Fließtext werden als Text mit Hoch- und Tiefstellungen geschrieben, weil die Geräte (auch mit der freien Firmware CrossPoint) jedes Bild als eigenen Block setzen und Formelbilder den Absatz zerreißen würden. Abgesetzte Formeln bleiben Bilder. Tabellen werden schon ab 4 Spalten zu lesbaren Datensätzen, die Tabellenschrift ist etwas größer, empfohlen ist Bildstufe 1.
- Projektformat 2.2: neuer erlaubter Preset-Wert `xteink` (ältere Versionen verwenden stattdessen „Generisch“).

### Projektseite
- Neuer Abschnitt **Neuigkeiten** mit den wichtigsten Neuerungen je Version (neueste oben) und eine rote **„Neu in 2.4“-Plakette** neben der Überschrift, die dorthin führt. Funktionskarte für die KI-Zusammenstellung.
- **SEO:** aussagekräftigerer Titel und Beschreibung, Canonical-URL, Open-Graph-/Twitter-Vorschaukarte mit eigenem Bild, strukturierte Daten (`SoftwareApplication`), `sitemap.xml`, `robots.txt`, Alt-Texte schon im statischen HTML, korrekte Bildmaße gegen Layoutsprünge.

### Behoben
- Projektseite: Nach einem gestörten Pages-Deployment am 13.12. lieferte GitHub Pages sechs Screenshots (u. a. das Hero-Bild) als leere Dateien aus. Die Seite wurde neu veröffentlicht; der Workflow prüft jetzt vor dem Upload auf leere Dateien und vergleicht nach dem Deploy jede Datei live mit dem Repository.
- GitHub Actions: `actions/checkout` (v7.0.1) und `actions/upload-artifact` (v7.0.2) aktualisiert, die Warnung „Node.js 20 is deprecated“ entfällt.

## [2.4.0] – 2026-12-13

### Hinzugefügt
- **Vier neue Vorlagen für die KI-Zusammenstellung:** **Persönlichkeiten** (Personenkreis, Zeitraum, bekannte oder vergessene Köpfe, Kontextartikel), **Begleitbuch zu einem Werk** (reale Welt hinter Roman, Film, Serie, Oper, Spiel oder Album), **Lernbuch** (Fach, Niveau, Lernziele als geordneter Lehrgang) und **Zeitreise** (Epoche an einem Ort). Die Vorlagenauswahl erscheint jetzt als zweispaltiges Raster.

### Behoben
- KI-Zusammenstellung: Die Wikipedia-Sprache in Schritt 3 war mit der Import-Sprache (meist `de`) vorbelegt und blieb danach gespeichert, auch in der englischen Oberfläche. Sie folgt jetzt der Sprache der Oberfläche; nur eine selbst eingetragene Sprache wird gemerkt.

## [2.3.0] – 2026-12-13

### Hinzugefügt
- **KI-Zusammenstellung:** Neuer Button mit Zauberstab in der Kopfzeile. Ein Assistent führt in fünf Schritten (Vorlage → Angaben → Optionen → Prompt → Antwort importieren) zu einem Prompt für einen KI-Assistenten nach Wahl. Die KI liefert eine Projektdatei, die sich direkt einfügen und importieren lässt (auch mit Codeblock oder Begleittext; Import mit Rückgängig). WikiNachEpub selbst ruft keine KI auf.
  - Drei Vorlagen: **Reiseführer** (Reiseziel, Artikelzahl, Interessen, Art der Reise, Gliederung), **Themenheft** (Thema, Artikelzahl, Zielgruppe, Aspekte, Ausschlüsse), **Geburtstags- oder Jubiläumsbuch** (Datum, Anlass, Name, Fokus, Region, Artikelzahl).
  - Der Prompt erscheint in der Sprache der Oberfläche und ist vor dem Kopieren editierbar. Er verlangt nur existierende Artikel mit exakten Titeln, keine Begriffsklärungen, keine Dubletten und genau einen JSON-Block; optional schreibt die KI ein Vorwort.
  - Die Formatdefinition lässt sich in kompakter Form in den Prompt einbetten (Standard) oder nur verlinken.
  - Titel, die die KI nicht prüfen konnte (`extensions["x-ai"].unverified`), erscheinen nach dem Import als Warnung im Protokoll.

### Geändert
- Benutzerhandbuch: neues Kapitel 13 „KI-Zusammenstellung“; der Haftungsausschluss ist jetzt Kapitel 14.

## [2.2.0] – 2026-12-08

### Hinzugefügt
- **Weblinks-Abschnitt entfernen:** Neue Option unter „Artikel und Quellen“. Sie entfernt nur reine Weblinks-Abschnitte („Weblinks“, „External links“ u. a.); Einzelnachweise, Literatur und Mischabschnitte wie „Literatur und Weblinks“ bleiben.
- **Position per Nummer:** Im Buch-Inhalt lässt sich die Positionsnummer eines Eintrags direkt überschreiben; Enter verschiebt ihn an diese Stelle.
- **Mehrfachauswahl im Buch-Inhalt:** Kästchen je Zeile (Umschalt-Klick für Bereiche, „Alle“). Die Auswahl lässt sich gemeinsam um einen Platz oder an eine Position verschieben, alphabetisch als Block sortieren (ab der Position ihres ersten Eintrags) und entfernen; Drag & Drop und Positionsnummer bewegen die ganze Auswahl.
- **Eigene Texte:** Zusätzlich zur Einleitung lassen sich beliebig viele selbst geschriebene Kapitel anlegen und frei zwischen den Artikeln positionieren (gleicher Editor und gleiche Formatierung wie die Einleitung, Autor unter der Überschrift, in den Metadaten als Mitwirkender und im Quellenanhang).
- **Projektformat 2.1:** neues optionales Feld `texts` (eigene Texte mit Position) und Option `dropWeblinks`. Dateien im Format 2.0 bleiben unverändert lesbar.
- **Projektseite auf GitHub Pages:** zweisprachige Landing Page (Deutsch/Englisch umschaltbar) unter <https://cgdd-code.github.io/WikiNachEpub/> mit Beispielablauf „Städtereise Rom“ (eigenes Vorwort, einzelne Artikel, Auswahl aus einer Kategorie), Funktionsübersicht und ehrlichen Hinweisen. Screenshots mit Wikipedia-Bildern tragen direkt einen Bildnachweis mit Lizenz und Link auf die Nachweisseite; im Footer steht ein Markenhinweis (Wikipedia, Kindle, Kobo, Tolino, PocketBook, Apple Books u. a.). Die App selbst ist dort direkt unter `/app/` startbar. Veröffentlicht wird per Workflow `pages.yml` bei Änderungen auf `main`.
- `tools/make_screenshot.py`: Optionen `--scenario`, `--out-dir` und `--color-scheme` für Szenarien mit mehreren Ausschnitt-Aufnahmen (`tools/landing_scenario.js`).
- `tools/screenshot_credits.py --landing`: Bildnachweise der Landing-Page-Screenshots als `site/credits.html`.

## [2.1.0] – 2026-11-28

### Hinzugefügt
- **Nachfrage beim Export ohne Cover:** Ist kein Cover gewählt, fragt WikiNachEpub vor dem Export nach („Cover wählen“ / „Ohne Cover erstellen“). Mit „Nicht mehr nachfragen“ lässt sich die Frage abschalten, im Cover-Bereich wieder einschalten.
- **HTML-Datei als Release-Asset:** Jedes GitHub-Release enthält jetzt neben den Installern auch `WikiNachEpub.html` der jeweiligen Version.

### Behoben
- Wurde ein Bestätigungsdialog unmittelbar nach dem Schließen erneut geöffnet, konnte die verspätete Antwort des vorigen Dialogs den neuen beantworten (Firefox stellt das Schließen-Ereignis verzögert zu).

## [2.0.1] – 2026-11-28

### Behoben
- **Suchfeld „Artikel suchen“ (Firefox):** Nach dem Übernehmen eines Vorschlags blieb grauer Text im Feld stehen und überlagerte die nächste Eingabe. Ursache war Firefox' eingebaute Vorschlagsliste (`<datalist>`). Die Titelvorschläge in den Feldern für Artikel, Kategorie und Basisartikel nutzen jetzt eine eigene Liste: ↓/↑ markieren, Enter oder Klick übernimmt, Escape schließt. Sie verhält sich in allen Browsern und in der Desktop-App gleich (ADR-020).
- Enter auf einem markierten Kategorie- bzw. Basisartikel-Vorschlag übernimmt nur den Vorschlag und lädt noch nicht.

### Geändert
- Der Platzhalter im Artikel-Suchfeld ist ein kurzes Beispiel („z. B. Berlin“); die Erklärung steht als Hinweis unter dem Feld.

## [2.0.0] – 2026-11-28

**Neuer Name: WikiNachEpub.** Bis Version 1.7.1 hieß das Programm „wiki2epub“; weil es unter diesem Namen bereits andere Projekte gibt, wurde es umbenannt. Funktionen und Bedienung bleiben gleich.

### Geändert
- **Umbenennung in WikiNachEpub** überall: Oberfläche, Hilfe, Dokumentation, E-Book-Metadaten (Hersteller, Generator, Hinweis „Erstellt mit WikiNachEpub“), App-Datei `WikiNachEpub.html`, Desktop-App „WikiNachEpub“, Projektseite https://github.com/cgdd-code/WikiNachEpub.
- **Projektformat 2.0:** Kennung `wikinachepub-project`, Endung `.wikinachepub.json`, Schema `docs/wikinachepub-project.schema.json`. Projektdateien von wiki2epub (`wiki2epub-project`, Format 1.x) werden weiterhin ohne Warnung gelesen und beim Speichern ins neue Format übernommen.
- **Desktop-App mit neuer Kennung** (`io.github.cgddcode.wikinachepub`): Das System behandelt sie als neue App; die alte wiki2epub-App bleibt bis zum Löschen installiert. Die automatische Sicherung der alten Desktop-App wird nicht übernommen – vorher ggf. als Projekt speichern. In der Web-App bleiben Einstellungen und Sicherung erhalten.
- **Einleitung im Buch-Inhalt:** Die Einleitung steht jetzt als fester erster Eintrag in der Buchliste – mit Vorschau 👁 und Bearbeiten ✎ in einem eigenen Dialog („+ Einleitung hinzufügen“, solange keine vorhanden ist). Die Kapitelvorschau blättert von der Einleitung zu den Kapiteln. Die bisherige Karte in der linken Spalte entfällt.

### Hinweis
- Die Einleitung wird – wie seit 1.7.0 – beim Speichern in die Projektdatei geschrieben (Feld `introduction`); das ist jetzt zusätzlich über den Speichern-Weg der Oberfläche getestet.

## 1.7.1 – 2026-11-28

Vorbereitung der Veröffentlichung als öffentliches Repository.

### Hinzugefügt
- **Lizenztexte aller Rust-Abhängigkeiten** der Desktop-App (`desktop/THIRD_PARTY_RUST.md`, erzeugt mit cargo-about). Sie liegen der App zusammen mit `LICENSE` und `THIRD_PARTY_NOTICES.md` im Ordner `licenses` bei. `tools/build_desktop.py --licenses` erzeugt die Liste neu, `--check` erkennt eine veraltete Liste.
- `SECURITY.md`: vertrauliche Meldung von Sicherheitslücken über GitHub.
- Bildnachweise für den README-Screenshot (`docs/images/SCREENSHOT_CREDITS.md`, `tools/screenshot_credits.py`); Screenshot für 1.7 neu erzeugt.

### Geändert
- Windows-Workflow: Actions auf Commit-SHAs, Tauri-CLI auf exakte Version festgelegt.
- `.gitignore` deckt zusätzlich `.env*`, Schlüssel- und Zertifikatsdateien, Logs, virtuelle Umgebungen und lokale Agenten-Dateien ab.
- README und Handbücher beschreiben genauer, welche Tests automatisch laufen und dass EPUBCheck vor Releases von Hand ausgeführt wird.

### Sicherheit
- Rust-Abhängigkeiten aktualisiert: `url` 2.5.9 (RUSTSEC-2026-0592) und `cookie` 0.18.3 (RUSTSEC-2026-0594).
- Desktop-App: Der interne Befehl `smoke_report` ist außerhalb des Selbsttests wirkungslos.

### Behoben
- Hinweis in der Buchliste lautete „1 breite Tabellen“ statt „breite Tabelle“.

## 1.7.0 – 2026-11-28

### Hinzugefügt
- **Einleitung:** neuer Bereich „Einleitung“ in der linken Spalte für einen eigenen Text mit einfacher Formatierung (Absätze, `##`/`###`-Zwischenüberschriften, Listen, **fett**, *kursiv*). Er erscheint als eigene Seite nach dem Inhaltsverzeichnis und vor dem ersten Kapitel, mit Eintrag im Inhaltsverzeichnis.
- **Autor der Einleitung (optional):**
  - erster Autor in den Buch-Metadaten (`dc:creator`, MARC-Rolle `aui`), vor „Wikipedia-Mitwirkende“
  - eigener Abschnitt „Einleitung“ im Anhang „Quellen und Lizenzen“ mit Hinweis, dass die Einleitung nicht Teil der Wikipedia-Inhalte ist
- **Option „Tabellen“** unter „Weitere Optionen“: Wie Preset, Original, **Lesefreundlich** (breite Tabellen als Datensätze, für jedes Preset) oder Entfernen (Hinweis statt Tabelle).
- **Hinweis „breite Tabelle“** in der Buchliste für Kapitel mit Tabellen ab 5 Spalten; ein Klick öffnet die Kapitelvorschau.
- Projektformat **1.1**: neues optionales Feld `introduction`, neue Option `tables`. Ältere Versionen lesen die Dateien weiter und erhalten die neuen Felder.

### Geändert
- **Tabellen-Linearisierung** (Tolino bzw. „Lesefreundlich“) verarbeitet jetzt auch verbundene Zellen (`rowspan`/`colspan`) und mehrzeilige Kopfzeilen („COS – Ref.“). Die erste Spalte wird zum Titel des Datensatzes, Bildzellen erscheinen ohne Beschriftung, Zwischenzeilen über die ganze Breite als Zwischenüberschrift.
- Schnellere Bereinigung: leere Elemente werden in einem Durchlauf entfernt statt in bis zu vier (gleiches Ergebnis, im E2E-Test byte-gleich geprüft).
- Buchänderungen (Hinzufügen, Verschieben, Entfernen) bauen die Kandidatenliste mit bis zu 2000 Einträgen nicht mehr neu auf, sondern aktualisieren nur die Markierung „Im Buch“.

### Behoben
- Navigationsboxen „Teil einer Serie über …“ (Vorlage *Sidebar*, z. B. „Part of a series on the Bible“) wurden nicht entfernt und erschienen im E-Book als lange, ausgeklappte Link-Tabelle. Sie werden jetzt wie Navigationsleisten entfernt (mit „Navigationshinweise behalten“ bleiben sie erhalten) und nicht mehr als Cover-Bilder angeboten.

## 1.6.1 – 2026-11-21

### Hinzugefügt
- **Haftungsausschluss** (DE/EN) in README und als Kapitel 13 in beiden Benutzerhandbüchern bzw. der eingebauten Hilfe. Die Fußzeile der Oberfläche verlinkt darauf.
- README: Screenshot sowie Hinweise auf Datensparsamkeit, „kein Konto nötig“ und freie Software (MIT).
- `tools/make_screenshot.py` und `tools/screenshot_scenario.js`: reproduzierbarer README-Screenshot per Headless-Firefox (Marionette), ohne Zusatzabhängigkeiten.
- E2E-Test: Fußzeilen-Link „Haftungsausschluss“ öffnet Hilfe-Kapitel 13.

## 1.6.0 – 2026-11-20

### Hinzugefügt
- **Projekt speichern und öffnen** (`.wiki2epub.json`): Artikel, Reihenfolge, Einstellungen, Cover-Gestaltung und Metadaten, ohne Inhalte. Das Cover wird über die Bild-Dateinamen wiederhergestellt.
- **Offenes Austauschformat** mit Spezifikation (`docs/PROJECT_FORMAT.md`) und JSON-Schema (`docs/wiki2epub-project.schema.json`):
  - versioniert (`MAJOR.MINOR`)
  - unbekannte Felder werden beim Speichern erhalten (Round-Trip)
  - Namensraum `extensions` für Fremddaten
  - ungültige Werte führen zu Standardwerten und einer Warnung
- **Automatisches Sichern** der letzten Sitzung mit Angebot „Wiederherstellen/Verwerfen“ beim nächsten Start.
- **Globales Rückgängig/Wiederholen** (Buttons in der Kopfzeile, Strg/⌘ + Z, Strg/⌘ + Umschalt + Z, Strg + Y) für Artikel, Reihenfolge, Einstellungen, Cover, Metadaten und das Öffnen von Projekten. Die Schaltflächen zeigen an, was rückgängig gemacht wird.
- **Kapitelvorschau** mit dem CSS des gewählten Presets, Blättern zwischen Kapiteln.
- Desktop-App: Projektdateien öffnen (`dialog:allow-open`, `fs:allow-read-text-file`); der Smoke-Test prüft Projektdatei und Rückgängig.
- Tests: Format (Round-Trip, unbekannte Felder, Versionen, Fehler, Fallbacks), Doku-Beispiele gegen Schema und Parser, History (Unit); Rückgängig per Button und Tastatur, Projekt laden inkl. Cover und Rückgängig, Autosave, Vorschau (E2E).

## 1.5.0 – 2026-11-20

### Hinzugefügt
- **macOS Universal-Build** (Apple Silicon und Intel) als `…_universal.dmg`.
- **Fixierte Exportleiste** mit Größe und Export-Button; sie weicht, sobald der Export-Bereich sichtbar ist.
- **Einklappbare Bereiche** „Weitere Optionen“ (Links, Hinweise, Namensnennung) und „Metadaten“, jeweils mit Kurzzusammenfassung; der Zustand wird gemerkt.
- **Titelvorschläge** beim Tippen (OpenSearch-API): Artikelsuche, Kategorie- und Basisartikel-Feld.
- **Sortierung** der Kandidatenliste (Quelle, Titel, Länge) und Anzeige des Artikelumfangs; Längen für Kategorien werden nachgeladen.
- **Cover-Editor:** eigener Untertitel, Titelgröße (60–140 %), Titelposition (oben/Mitte/unten) in allen sechs Layouts.
- **Größenanzeige als Spanne**, kalibriert an berechneten Kapiteln und skalierten Bildern. Die Bytes-pro-Pixel-Werte sind an realen Exporten gemessen.

### Geändert
- Größenschätzung: Abweichung in den Testexporten von bis zu +73 % (v1.4) auf −13 % bis +8 %. Der E2E-Test prüft, dass die tatsächliche Größe in der Spanne liegt.

## 1.4.0 – 2026-11-20

### Hinzugefügt
- **„Erstellt mit wiki2epub“ im E-Book:** App-Icon, genaue Programmversion, Erstellungsdatum und Projekt-URL als letzter Abschnitt von „Quellen und Lizenzen“. Im Modus „Privat“ als eigene Schlussseite (`colophon.xhtml`). Bei Bildqualität 0 ohne Icon.
- **Metadaten:** `dc:contributor` mit MARC-Rolle `bkp` (Buchhersteller) „wiki2epub X.Y.Z – Projekt-URL“. Das Generator-Feld enthält zusätzlich die Projekt-URL.
- Das App-Icon (128 px, ca. 14 KB) wird über `tools/embed_fonts.py` eingebettet.
- Tests: Hinweis und Metadaten (Unit); Icon bzw. Schlussseite in allen Exportvarianten (E2E). EPUBCheck: 0 Fehler, 0 Warnungen.

## 1.3.2 – 2026-11-20

### Behoben
- Desktop-App (macOS/Windows): großer Leerraum über der Kopfzeile. Die CSP der Desktop-App blockiert `style`-Attribute im HTML. Dadurch wurde das unsichtbare Icon-Sprite als 150 px hoher Block angezeigt, und einige Abstände fehlten. Alle Inline-Styles sind jetzt CSS-Klassen; `tests/check_markup.py` verhindert neue `style`-Attribute, und der Smoke-Test der Desktop-App prüft das Layout.
- CI (Windows): Das Anhängen der Installer an das Release scheiterte an Sonderzeichen in den Release-Notizen (Python-Ausgabe in cp1252). `tools/build_desktop.py` gibt jetzt immer UTF-8 aus, und der Workflow setzt `PYTHONUTF8=1`. Die Installer für 1.3.1 wurden aus dem erfolgreichen Build übernommen.

## 1.3.1 – 2026-11-20

### Behoben
- macOS: Das gesamte App-Bundle wird jetzt ad hoc signiert (`signingIdentity: "-"`). Bisher war nur das Programm signiert. Nach dem Download konnte macOS die App deshalb als „beschädigt“ ablehnen, statt die Warnung zur fehlenden Notarisierung mit „Dennoch öffnen“ anzuzeigen. `tools/build_desktop.py` prüft die Signatur jetzt vor jeder Veröffentlichung.

### Hinzugefügt
- Die macOS-DMG hat ein Hintergrundbild mit zweisprachiger Anleitung: Installation per Ziehen in „Programme“ und erster Start trotz fehlender Notarisierung.
- README und beide Handbücher erklären ausführlich, was Notarisierung bedeutet, wie man die App unter macOS 15+ und ≤ 14 startet, und nennen die Terminal-Alternative bei der Meldung „beschädigt“.

## 1.3.0 – 2026-11-20

### Hinzugefügt
- Fußzeile mit Version, Link zur Projektseite auf GitHub, Lizenz und Vibecode-Hinweis (öffnet die Hilfe).
- Deutlicher Vibecode-Hinweis in README und beiden Benutzerhandbüchern (und damit in der eingebauten Hilfe).
- Desktop-App: Links (Projektseite, Links in der Hilfe) öffnen im Standardbrowser (`tauri-plugin-opener`, `Platform.openUrl`).

### Sicherheit / Datenschutz
- Desktop-Build bettet keine lokalen Pfade (Benutzername) mehr in das Programm ein (`--remap-path-prefix`). `tools/build_desktop.py` bricht ab, falls doch Pfade enthalten sind.

## 1.2.0 – 2026-11-20

### Hinzugefügt
- **Desktop-App (Tauri 2)** für macOS und Windows:
  - Speichern-Dialog für die EPUB-Datei
  - Smoke-Test der gepackten App (`W2E_SMOKE_TEST`)
  - Build-Werkzeug `tools/build_desktop.py` (lokaler macOS-Build)
  - GitHub-Actions-Workflow für Windows-Installer (`.msi`, `.exe`), ausgelöst bei Release-Tags oder manuell
  - App-Icon
- **Zufallsauswahl** bei großen Trefferlisten (über 250 Artikel): wählt eine frei wählbare Anzahl (Vorgabe 100) zufällig aus den gefilterten Artikeln aus, ohne Begriffsklärungen. Erneuter Klick würfelt neu.
- **Cover-Editor:**
  - sechs Layouts: Vollbild, Titelleiste, Gerahmt, Collage 2 × 2, Mosaik 1 + 2, Streifen
  - fünf Schriften: Playfair, Oswald, Lobster und Special Elite (eingebettet), System
  - sechs Farbschemata
  - **Würfeln** kombiniert Layout, Schrift, Farben und Bildauswahl zufällig
  - alle Cover-Bilder erscheinen in den Bildnachweisen
- `tools/embed_fonts.py`, `assets/fonts/`, `THIRD_PARTY_NOTICES.md`.
- Tests: Zufallsauswahl, Cover-Design, Aktualität der eingebetteten Schriften (Unit); Zufallsauswahl über die Oberfläche, Schriften geladen, alle Layouts × Schriften, Würfeln, Export mit Collage-Cover (E2E).

### Geändert
- Die Cover-Vorschau ist größer und zeigt den Rechenstatus an.
- Handbücher: Desktop-Installation inkl. Hinweisen zu unsignierten Apps, Zufallsauswahl, Cover-Editor.
- Technische Dokumentation: Abschnitte 10.1 und 10.2, ADR-013 und ADR-014.

## 1.1.0 – 2026-11-20

### Hinzugefügt
- **Englische Oberfläche:** Umschalter DE/EN in der Kopfzeile, jederzeit ohne Datenverlust. Die Wahl wird gespeichert, Voreinstellung ist die Browsersprache. Übersetzt sind alle Texte einschließlich Fortschritts-, Protokoll- und Fehlermeldungen, Presets und Qualitätsstufen.
- **Eingebaute Hilfe:** Benutzerhandbuch auf Deutsch und Englisch als Hilfefenster mit Inhaltsverzeichnis. Öffnen über **Hilfe**, F1 oder das „?“ an jedem Bereich, das direkt zum passenden Kapitel springt. Die Sprache ist im Fenster umschaltbar, die Hilfe funktioniert offline.
- `tools/embed_help.py`: bettet die Handbücher aus `docs/` ein (mit `--check` für die Tests).
- Tests: I18n-Parität (Schlüssel und Platzhalter), Aktualität der eingebetteten Hilfe; E2E-Checks für Sprachumschaltung und Hilfe, UI-Durchlauf auf Englisch.

### Geändert
- Das englische Benutzerhandbuch verwendet die englischen Bezeichnungen der Oberfläche. Beide Handbücher erklären Sprachumschaltung und Hilfe.
- Zahlen- und Zeitformate folgen der Sprache der Oberfläche.
- Technische Dokumentation um Abschnitt 11 sowie ADR-011 und ADR-012 erweitert.

## 1.0.0 – 2026-11-20

Stabile Version; inhaltlich identisch mit 1.0.0-rc.1, vom Nutzer freigegeben.

### Geprüft
- Offizielles EPUBCheck 5.1.0 (EPUB-3.3-Regeln): alle E2E-Exporte (generic/apple/tolino/kindle, Bildstufen 0/1/3/5) und die Unit-Test-EPUB ohne Fehler und Warnungen.

## 1.0.0-rc.1 – 2026-11-20

Erste vollständige Version (Release Candidate).

### Hinzugefügt
- Single-File-Anwendung `wiki2epub.html` ohne externe Abhängigkeiten, mit zweispaltigem, responsivem UI und Dark Mode.
- **Import:**
  - Kategorie mit Unterkategorien (Tiefe 0–2, `cmcontinue`), Sicherheitsabfrage bei sehr großen Kategorien
  - einzelne Artikel (URLs/Titel, Weiterleitungen, Begriffsklärungen, `lang:Titel`)
  - Basisartikel (verlinkte Artikel in Artikelreihenfolge, `generator=links`)
- **Mehrsprachigkeit:** automatische Spracherkennung aus URLs, gemischte Sprachversionen in einem Buch.
- **Kuratierung:** filterbare Kandidatenliste, Drag & Drop, Hoch/Runter, A–Z, Erneut laden, Warnung ab 250 Artikeln.
- **Reader-Presets:** Generisch (Standard), Kindle, Kobo, Tolino/PocketBook, Apple Books, Desktop.
- **Inhaltsaufbereitung:**
  - Umfang „Nur Artikel“ / „Artikel und Quellen“ mit funktionierenden Fußnoten
  - mehrsprachiger Abschnittsfilter
  - optionale Bearbeitungs- und Navigationselemente
  - Link-Modi Deaktiviert / Smart Links (inkl. Weiterleitungs-Aliasse) / Online-Links
- **Formeln:** natives MathML oder Rendering als PNG (`foreignObject`) mit Text-Fallback.
- **Bilder:**
  - sechs Qualitätsstufen, eine Quelle pro Bild (Original ≤ 1920 px oder 1920-px-Thumbnail)
  - lokale Canvas-Skalierung, SVG-Rasterung mit weißem Hintergrund
  - Filter für Icons und Audio/Video
- **Cover** aus Artikelbildern, optional mit Titel-Overlay, mit Live-Vorschau.
- **Metadaten:** automatisch vorbelegt (Titel, Autor, Sprachen, Beschreibung, Herausgeber, Datum, UUID) und editierbar.
- **Namensnennung:** Anhang „Quellen und Lizenzen“ in drei Modi (inkl. Bildnachweise via `extmetadata`).
- **Live-Größenvorschau** (Schätzung → berechnet), permanent in der Kopfzeile, Warnung ab 500 MB.
- **EPUB 3.3:**
  - eigener ZIP-Writer (`deflate-raw`/STORE)
  - `content.opf`, `nav.xhtml` (toc + landmarks), `toc.ncx`, `cover.xhtml`, preset-abhängiges CSS
  - strikt serialisiertes XHTML
- **Netzwerk:** zentrale Request-Queue (2 parallel, Backoff bei 429/5xx, `Retry-After`, `maxlag`), Abbrechen-Button, Meldungsprotokoll.
- **Plattformadapter** für Browser-Download und Tauri v2 (`dialog`/`fs`).
- **Tests:**
  - Unit-Tests (JavaScriptCore)
  - EPUB-Strukturvalidator
  - End-to-End-Test in Headless-Firefox gegen Live-Wikipedia (UI-Klickpfad, 4 Exportkonfigurationen)
- **Dokumentation:** Benutzerhandbuch (de/en), technische Dokumentation mit ADRs.

---

Versionen bis 1.7.1 erschienen unter dem Namen **wiki2epub**; ihre Einträge oben sind unverändert übernommen.

[Unreleased]: https://github.com/cgdd-code/WikiNachEpub/compare/v2.7.1...HEAD
[2.7.1]: https://github.com/cgdd-code/WikiNachEpub/compare/v2.7.0...v2.7.1
[2.7.0]: https://github.com/cgdd-code/WikiNachEpub/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/cgdd-code/WikiNachEpub/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/cgdd-code/WikiNachEpub/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/cgdd-code/WikiNachEpub/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/cgdd-code/WikiNachEpub/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/cgdd-code/WikiNachEpub/releases/tag/v2.2.0
[2.1.0]: https://github.com/cgdd-code/WikiNachEpub/releases/tag/v2.1.0
[2.0.1]: https://github.com/cgdd-code/WikiNachEpub/releases/tag/v2.0.1
[2.0.0]: https://github.com/cgdd-code/WikiNachEpub/releases/tag/v2.0.0
