# WikiNachEpub – Technische Dokumentation

*Bis Version 1.7.1 hieß das Programm „wiki2epub“ (siehe ADR-019).*

Dieses Dokument beschreibt Architektur, Datenflüsse und die wichtigsten Entscheidungen. Die Entscheidungen sind als Architecture Decision Records (ADR) am Ende festgehalten. Es richtet sich an Entwickler, die WikiNachEpub erweitern, testen oder als Desktop-App verpacken.

---

## 1. Rahmenbedingungen

| Anforderung | Umsetzung |
|---|---|
| Eine einzige, autarke Datei | `WikiNachEpub.html` enthält HTML, CSS, SVG-Sprite und JavaScript |
| Kein CDN, kein Build-Step, kein Backend | Ausschließlich Browser-APIs: `fetch`, `DOMParser`, `XMLSerializer`, `<canvas>`, `CompressionStream` |
| Später als Desktop-App (macOS/Windows, z. B. Tauri) | Plattformspezifisches nur im Adapter `Platform`; Zustand nur im Speicher |
| Spezifikationskonformes EPUB 3.3 | Eigener ZIP-Writer und EPUB-Builder, strikte XHTML-Serialisierung, Validator im Test |

**Browser-Mindestversionen:** Chrome/Edge 103, Firefox 113, Safari 16.4. Begrenzend ist `CompressionStream('deflate-raw')`. Ohne diese API gibt es einen Fallback auf unkomprimiertes STORE.

## 2. Modulübersicht

Der gesamte Code steht in einer IIFE `W2E` im Block `<script id="w2e-app">`. Die Module sind nach Abhängigkeiten geordnet:

```
┌──────────────────────────────── UIController (einziges DOM-Rendering) ───────────────────────────────┐
│  Dialogs · TaskManager (AbortController, Fortschritt) · Platform (Browser-Download / Tauri dialog+fs) │
└───────────────┬───────────────────────────┬───────────────────────────────┬──────────────────────────┘
                │                           │                               │
         ContentLoader               SizeEstimator                    ExportService
       (action=parse, Dedupe,   (Schätzung → Berechnung,        (Laden → Aliase → Refs → Bilder →
        Redirect-Rekey)           Kapitel-Cache)                  Lizenzen → Cover → Kapitel → ZIP)
                │                           │                               │
   ┌────────────┴─────────┐     ┌───────────┴──────────┐      ┌─────────────┴──────────────┐
   │ WikiApiClient        │     │ ContentSanitizer     │      │ ImageProcessor             │
   │  └ RequestQueue      │     │  ├ ImageRefs         │      │  ├ LruCache (Quellen)      │
   │ WikiUrl              │     │  ├ MathTools         │      │  └ CoverComposer           │
   └──────────────────────┘     │  ├ MathFallback      │      │ EpubBuilder · EpubCss      │
                                │  ├ WikiLinks         │      │ Attribution · ZipPackager  │
                                │  └ XhtmlWriter       │      └────────────────────────────┘
                                └──────────────────────┘
          Store (Zustand, Events) · Logger · Emitter · Util · Konfiguration (APP, QUALITY_LEVELS, READER_PRESETS)
```

| Modul | Aufgabe | DOM-Abhängigkeit |
|---|---|---|
| `Util`, Konfiguration | Escaping, Titel-Normalisierung, UTF-8, UUID, Hashing, Presets | keine |
| `UI_TEXTS`, `I18n`, `t()` | Alle Texte der Oberfläche und Meldungen (de/en), Platzhalter `{name}`, Sprachwahl | keine (optional `localStorage`) |
| `Emitter`, `Logger`, `LruCache`, `Store` | Events, Meldungsprotokoll, Byte-Budget-Cache, Anwendungszustand | keine |
| `ProjectFormat`, `ProjectError` | Projekt- und Austauschformat (`.wikinachepub.json`): Erzeugen, Prüfen, Round-Trip unbekannter Felder | keine |
| `AiAssist` | KI-Zusammenstellung: Prompt-Vorlagen mit Variablen, Prompt-Bau (system/user), kompakte Formatdefinition, Auslesen der KI-Antwort als Projektdatei | keine |
| `History` | Rückgängig/Wiederholen über Momentaufnahmen des Buchzustands | keine |
| `RequestQueue` | Parallelität 2, 120 ms Abstand, Retry/Backoff bei 429/5xx, `Retry-After`, Abbruch | `fetch` (injizierbar) |
| `WikiApiClient` | MediaWiki Action API (Titel auflösen, Kategorien, Links, parse, Weiterleitungen, extmetadata) | `fetch` |
| `WikiUrl`, `WikiLinks` | URL- und Link-Erkennung | `URL` |
| `ContentSanitizer` | Bereinigung des Artikel-HTML (Pipeline, siehe §4) | `DOMParser` (eigenes Dokument) |
| `XhtmlWriter` | Whitelist-Kopie in ein XHTML-Dokument, Reparatur der Verschachtelung, `XMLSerializer` | eigenes XML-Dokument |
| `ImageProcessor`, `CoverComposer` | Download, Skalierung, SVG- und MathML-Rasterung, Cover | `<canvas>`, `Image` |
| `ZipPackager`, `EpubBuilder`, `EpubCss`, `Attribution` | ZIP und EPUB-Paketdateien (reines String-/Byte-Templating) | keine |
| `IntroText` | Einleitungstext: Mini-Markdown → XHTML-Seite (maskiert, Absätze, h2/h3, Listen, fett/kursiv) | keine |
| `ContentLoader`, `SizeEstimator`, `ExportService` | Orchestrierung | indirekt |
| `Platform`, `Dialogs`, `TaskManager`, `UIController` | Plattform und Oberfläche inkl. Sprachumschaltung und Hilfe-Dialog | ja |

Für Tests und eine spätere Desktop-Hülle wird `window.W2E` exportiert. `window.W2E_NO_AUTOSTART = true` vor dem Skript unterdrückt den UI-Start.

## 3. Zustand und Events

`Store` hält den gesamten Zustand **nur im Speicher**:

- `candidates`: Ergebnis des letzten Imports (Kategorie oder Basisartikel) mit Auswahlstatus und Filter
- `book`: geordnete Kapitelfolge aus Artikelschlüsseln `${lang}:${normalizedTitle}` und Schlüsseln eigener Texte `@text:n` (2.2, ADR-021)
- `articles`: Map Schlüssel → Datensatz (`status` new/loading/ready/error, `html`, `revid`, `displayTitle`, `disambiguation`, …)
- `options`: Preset, Inhaltsumfang, Link-Modus, Bildstufe, Namensnennung, UI-Elemente, Covertitel
- `cover`, `metadata` (mit `metaDirty` für manuell geänderte Felder), `sources` für die automatische Beschreibung
- `texts`: Map `@text:n` → `{ key, title, text, author }` der eigenen Texte (2.2). `bookEntries()` liefert die Kapitelfolge typisiert (`article`/`text`), `bookArticles()` weiterhin nur Artikel. Gruppenoperationen: `moveKeysTo` (Block an Position), `moveKeysBy`, `sortKeysAsBlock`, `removeKeysFromBook`. Die Mehrfachauswahl in der Buchliste ist reiner UI-Zustand (`UIController.bookSelection`), nicht Teil von Store oder Historie.
- `intro`: Einleitung `{ title, text, author }` (1.7). In der Oberfläche ist sie seit 2.0 die feste erste Zeile der Buchliste (`UIController.fillIntroItem`, ohne `data-key`, nicht ziehbar) und wird im Dialog `#introDialog` bearbeitet. Die Vorschau nutzt den Sonderschlüssel `UIController.INTRO_KEY` und blättert über `previewOrder()` = Einleitung + Kapitel.

Events: `candidates`, `book`, `article`, `options`, `cover`, `metadata`, `sources`, `intro`, `texts`. Der `UIController` rendert daraufhin gezielt. Bei Artikel-Updates wird nur das betroffene Listenelement aktualisiert, nicht die ganze Liste. Buchänderungen (`book`) bauen die Kandidatenliste nicht neu auf, sondern aktualisieren nur die Markierungen „Im Buch“ (`updateCandidateBadges`).

**Schlüssel und Weiterleitungen:** Liefert `action=parse` einen anderen kanonischen Titel (Weiterleitung), vergibt `Store.rekeyArticle` den Schlüssel neu und entfernt Duplikate.

## 4. Inhaltspipeline (`ContentSanitizer.process`)

Eingabe ist `parse.text` aus `action=parse` (formatversion=2). Geparst wird mit `<!DOCTYPE html>` (Standards Mode, damit `<p>` vor `<table>` korrekt geschlossen wird). Die Schritte:

1. **Legacy-Formeln normalisieren:** Alte `span.mwe-math-element` mit verstecktem MathML werden zu `<math>`.
2. **Immer entfernen:** Skripte, Styles, Formulare, iframes, Medienplayer (samt Containern), versteckte Elemente (`display:none`, `[hidden]`), Kartographer-Karten, Sortierschlüssel.
3. **UI entfernen** (sofern nicht „behalten“): `.mw-editsection`, Navboxen und Sidebars (`.sidebar`, `table[role=navigation]`, z. B. „Part of a series on …“), Schwesterprojekt-, Wartungs- und Hinweisboxen, Normdaten. Entfernte Navigationsboxen zählt `stats.boxesRemoved`.
4. **Abschnittsfilter** („Nur Artikel“): Überschriften auf oberster Ebene werden erkannt (modernes `div.mw-heading` und Legacy-`h2`). Der Abschnitt bis zur nächsten gleich- oder höherrangigen Überschrift wird entfernt. Das Vokabular ist mehrsprachig (de/en/fr/es/it/pt/nl/sv/pl/ru), Kombinationen wie „Literatur und Weblinks“ werden erkannt. Bei „Artikel und Quellen“ mit Option `dropWeblinks` (2.2) entfernt derselbe Filter nur exakte Treffer aus `WEBLINK_SECTIONS`; Mischabschnitte bleiben.
5. **Fußnoten entfernen** („Nur Artikel“): `sup.reference`, `.mw-references-wrap`, `ol.references` usw.
6. **Abbildungen vereinheitlichen:** `figure[typeof=mw:File/*]`, Legacy-`div.thumb`/`.tmulti` und `ul.gallery` werden zu `figure.w2e-figure` (+ `figcaption`).
7. **Bilder:** `ImageRefs.fromImg` filtert Icons (< 100 px längste Kante, Wartungsicon-Muster, `/static/`), Audio/Video und Fremd-Hosts und bestimmt die **eine** Bildquelle (§5). `ctx.resolveImage(ref)` liefert den Pfad im E-Book oder `null`, dann wird das Bild entfernt.
8. **Formeln:**
   - Preset `mathml`: Die Formeln bleiben, der Writer kopiert sie mit Attribut-Whitelist.
   - Preset `png`: Die Formel wird zur Referenz (`MathTools.ref`, Hash des bereinigten MathML) und erscheint als `<img class="math-img">` mit `em`-Breite und `vertical-align` aus der Messung.
   - Preset `inline-text` (Xteink): Formeln im Fließtext erzeugt direkt `MathFallback` als Text (`stats.mathText`), abgesetzte Formeln (`display="block"`) werden wie bei `png` zu Bildern (ADR-023).
   - Ohne Bild (Stufe 0 oder Rendering nicht möglich): `MathFallback` erzeugt Text mit `<sup>`/`<sub>`.
9. **Tabellen** (Modus aus `Planner.effectivePreset`: Option `tables` oder Wert des Presets, ADR-017):
   - `linearize`: `wikitable` mit ≥ 5 Spalten (bzw. `preset.wideTable`, Xteink: 4) wird zu Datensätzen. `tableGrid` löst `rowspan`/`colspan` in ein Zellraster auf; führende reine `th`-Zeilen werden zu Spaltennamen „Gruppe – Spalte“ kombiniert. Die erste Spalte wird zum Titel (`.tl-title`), reine Bildzellen zu `.tl-img`, Zeilen mit einer Zelle über die ganze Breite zu Zwischenüberschriften (`.tl-group`). Über mehrere Zeilen verbundene Zellen werden als Kopie (ohne Bilder) wiederholt.
   - `remove`: Datentabellen werden durch `p.table-omitted` mit der Beschriftung ersetzt.
   - `image` / `image-all` (ADR-025): `tableImages` läuft **vor** Bild- und Formelverarbeitung. Breite bzw. alle Datentabellen werden in Kacheln (`TableTools.chunks`, je ≤ 25 Zeilen bzw. ≤ 2500 Zeichen, nur an rowspan-freien Grenzen, Kopfzeilen wiederholt) über `XhtmlWriter.writeFragment` bereinigt serialisiert und als Ref `kind: 'table'` (mit Zellbild-Refs und Alt-Text) gemeldet; ersetzt durch `div.table-img` (Beschriftung als `p.table-img-cap`, je Kachel `img.table-img`). Liefert `resolveImage` für eine Kachel `null` (Stufe 0, Rendern fehlgeschlagen), wird die Tabelle stattdessen linearisiert.
   - Verbleibende breite Tabellen zählt `stats.wideTables` (Hinweis-Badge in der Buchliste).
10. **Leere Elemente entfernen:** ein Post-Order-Durchlauf (linear in der Baumgröße). Das Ergebnis entspricht dem Fixpunkt des früheren Verfahrens mit wiederholtem `textContent`; der E2E-Test prüft Byte-Gleichheit an echten Artikeln.
11. **ID-Abbildung:** Jede ID wird in einen gültigen, eindeutigen XML-Namen umgewandelt (NFKD-Transliteration, `[A-Za-z0-9_.-]`, Präfix `id_`). Die Tabelle dient auch der Umschreibung von Fragment-Links.
12. **Links** (§6).
13. **`XhtmlWriter`:** Element- und Attribut-Whitelist, Klassen-Whitelist, Kontextkorrekturen:
    - Block in Inline wird zu `span`.
    - Text oder Fremdelemente in `ul`/`ol`/`dl`/`table`/`tr` werden automatisch in `li`/`dd`/`td` verpackt.
    - `<dl>` ohne führendes `<dt>` wird zu `div.indent`.
    - `caption`, `figcaption`, `li`, `dt`/`dd` werden außerhalb ihres gültigen Elternelements umgewandelt.
    - Steuerzeichen und einzelne Surrogates werden entfernt.

    Die Ausgabe erfolgt per `XMLSerializer` mit XML-Deklaration und `<!DOCTYPE html>`. h2-Überschriften werden für die Navigation gesammelt.

Die Pipeline ist deterministisch. Für die Größenschätzung läuft sie mit **Platzhalter-Resolvern gleicher Länge** (`images/img_0000.jpg`), dadurch ist die berechnete Kapitelgröße byte-genau.

## 5. Bilder

**Quellenwahl (eine Quelle pro Bild):**

| Fall | Quelle (in Reihenfolge der Versuche) |
|---|---|
| SVG | Original-SVG → 1920-px-PNG-Thumbnail → angezeigte Quelle |
| JPEG/PNG/GIF/WebP mit Originalbreite ≤ 1920 px | Original → 1920-px-Thumbnail → angezeigte Quelle |
| breiter als 1920 px | Thumbnail mit **1920 px** (Wikimedia-Standardgröße) → angezeigte Quelle |
| TIFF/PDF/DjVu | 1920-px-Thumbnail → angezeigte Quelle |

Thumbnails liefert inzwischen `thumb.wikimedia.org`, Originale `upload.wikimedia.org`. Beide antworten mit `Access-Control-Allow-Origin: *`.

**Verarbeitung (`ImageProcessor`):**
- Die Quelle liegt in einem LRU-Cache mit 192 MB Byte-Budget.
- Gerenderte Ergebnisse werden je Stufe gecacht.
- Ein Stufenwechsel löst nur eine lokale Neuskalierung aus, keinen neuen Download.
- Skalierung erfolgt mehrstufig auf `<canvas>` mit weißem Hintergrund.
- JPEG-Quellen werden als JPEG ausgegeben. Bei anderen Quellen wird PNG gewählt, wenn es höchstens 25 % größer als JPEG ist (scharfe Diagramme), sonst JPEG.
- SVG wird über `DOMParser` repariert (`width`/`height`/`viewBox`) und auf die Zielbreite gerastert. Bei Fehlern greift die Raster-Thumbnail-Quelle.

**Formeln als PNG:** Das MathML wird im unsichtbaren `#mathHost` gemessen (Breite, Höhe, Unterlänge über eine Baseline-Sonde). Danach wird es mit dreifacher Auflösung über SVG-`foreignObject` auf `<canvas>` gerendert. Falls der Browser das Canvas dabei sperrt (Tainting), wird `mathUnsupported` gesetzt und der Textfallback greift.

**Cover:** Format 1600 × 2400 (2:3), JPEG 86 %. Drei Arten: Artikelbilder bzw. eigene Bilder (Cover-Fit, Verlauf und Titel- und Herausgeberzeile, optional) oder Grafik-Cover ohne Bilder (Hintergrund, Formen, Covertexte).

## 6. Links

`WikiLinks.classify` unterscheidet Fragment, Wiki-Artikel (beliebige `*.wikipedia.org`-Sprache), Aktionen (Bearbeiten, Rotlinks) und externe Links.

| Modus | Wiki-Artikel | Extern | Fragment (`#…`) |
|---|---|---|---|
| none | Text | Text | behalten, falls Ziel existiert |
| smart | `chapter_XXX.xhtml`, falls im Buch (inkl. Weiterleitungs-Aliasse über `prop=redirects`), sonst Text | Text | behalten, falls Ziel existiert |
| online | `https://{lang}.wikipedia.org/wiki/…` | URL | behalten, falls Ziel existiert |

Fragmente auf *andere* Kapitel werden bewusst nicht übernommen. Das Zielkapitel könnte den Abschnitt entfernt haben, was EPUBCheck als RSC-012 melden würde.

## 7. EPUB-Paket

```
mimetype                    (erste Datei, STORE, ohne Extra-Field)
META-INF/container.xml
OEBPS/content.opf           EPUB 3 (version="3.0"; EPUB 3.3 verwendet weiterhin 3.0)
OEBPS/nav.xhtml             toc (mit h2-Unterpunkten) + landmarks (hidden)
OEBPS/toc.ncx               Abwärtskompatibilität, eindeutige playOrder
OEBPS/styles.css            preset-abhängig (EpubCss)
OEBPS/cover.xhtml           optional, epub:type="cover"
OEBPS/introduction.xhtml    optional (1.7): Einleitung, nach nav und vor dem ersten Kapitel
OEBPS/chapter_001.xhtml …   Breite der Nummer = max(3, Stellen der Kapitelzahl)
OEBPS/attribution.xhtml     Quellen und Lizenzen, endet mit „Erstellt mit WikiNachEpub“ (nicht im Modus Privat)
OEBPS/colophon.xhtml        nur im Modus Privat: Schlussseite „Erstellt mit WikiNachEpub“
OEBPS/images/wikinachepub-icon.png  App-Icon für den Hinweis (entfällt bei Bildstufe 0)
OEBPS/images/…              img_0001.jpg, math_0001.png, cover.jpg (STORE)
```

**OPF:**
- Metadaten: `dc:identifier` (urn:uuid), `dc:title`, optional `dc:creator` (id `creator-intro`) für den Autor der Einleitung mit `role=aui` (zuerst), `dc:creator` + `role=aut`, mehrere `dc:language`, `dc:publisher`, `dc:description`, `dc:date`, `dc:rights`, `dcterms:modified`
- Herkunft: `dc:contributor` (id `producer`) mit `<meta refines="#producer" property="role" scheme="marc:relators">bkp</meta>` und `<meta name="generator">`, beide mit Programmversion und Projekt-URL (`APP.repoUrl`)
- Kindle-kompatibel: `<meta name="cover">`
- Manifest-Properties: `nav`, `cover-image`, `mathml` (exakt bei Kapiteln mit MathML)
- Spine: Cover → Inhaltsverzeichnis → Einleitung → Kapitel → Anhang, `page-progression-direction="rtl"` bei RTL-Hauptsprache
- Legacy-`<guide>` für ältere Reader und Kindle (Einleitung als `type="preface"`; im nav-Landmark `epub:type="preface"`)

**ZIP (`ZipPackager`):** Local File Header mit CRC32 und Größen (kein Data Descriptor), UTF-8-Flag nur bei Nicht-ASCII-Namen, Central Directory, EOCD. Kompression per `CompressionStream('deflate-raw')`. Ein Eintrag wird nur komprimiert gespeichert, wenn er dadurch kleiner wird, Bilder immer mit STORE. Grenzen: 65.535 Einträge, 4 GB (kein ZIP64, mit klarer Fehlermeldung).

## 8. Größenvorschau (`SizeEstimator`)

- **Sofort:** Heuristik für Text, Bilder und Verwaltungsdateien.
  - **Text:** Rohtext × Kompressionsverhältnis, **kalibriert** an den bereits berechneten Kapiteln (komprimierte Bytes je Byte HTML bzw. Wikitext).
  - **Bilder:** `estimateRef` rechnet Pixel (aus Original- bzw. Anzeigemaßen, begrenzt auf die Stufe) × Bytes pro Pixel. Die Werte sind gemessen: JPEG 0,087/0,10/0,13/0,19/0,29 für Stufe 1–5, Grafiken (SVG/PNG/GIF) 0,05, Formeln 5,5 KB. Kalibriert wird mit dem Verhältnis tatsächlich/geschätzt bereits skalierter Bilder der **nächstgelegenen** Stufe.
  - **Anzeige:** eine **Spanne**. Berechnete Anteile bleiben fest, geschätzte gehen mit −20 % / +25 % ein. Der E2E-Test prüft, dass die tatsächliche Größe in der Spanne liegt; bei v1.5 lag die Abweichung des Mittelwerts zwischen −13 % und +8 %.
- **Schrittweise:** Für jeden geladenen Artikel läuft die echte Pipeline mit Platzhaltern, die Ausgabe wird per `deflate-raw` komprimiert. Ergebnis ist eine exakte Kapitelgröße, gecacht nach Options-Signatur.
- **Bilder:** Tatsächliche Bytes aus dem Render-Cache, sobald gerendert („Exakte Größe berechnen“ oder Export).
- **Kennzeichnung:** „Berechnet“, wenn alle Kapitel, Bilder und das Cover berechnet sind. Die Verwaltungsdateien (OPF, nav, NCX, CSS, Anhang) bleiben geschätzt.
- Im E2E-Test lag die Abweichung von der tatsächlichen Dateigröße bei 0,9 %.

Die Signatur enthält nur Optionen, die das XHTML verändern (Umfang, UI, Link-Modus, Bilder ja/nein, Formelmodus, Semantik, wirksamer Tabellenmodus nach Option `tables`). Der Cache speichert zusätzlich die Bereinigungsstatistik (`chapterStats`), aus der die Buchliste den Hinweis „breite Tabelle“ ableitet. Eine Einleitung geht als Verwaltungsdatei mit geschätzter Größe ein. Bei Smart Links kommt die Buchzusammensetzung hinzu. Ein Wechsel der Bildstufe 2 → 4 verarbeitet die Kapitel also nicht neu.

## 9. Netzwerk und Wikipedia-Freundlichkeit

- **Alle API-Aufrufe:**
  - Parameter: `origin=*`, `format=json`, `formatversion=2`, `maxlag=5`
  - Header: `Api-User-Agent: WikiNachEpubClient/2.0 (Client-Side E-Book Generator)`
- **Zentrale Queue:** höchstens 2 parallele Anfragen, mindestens 120 ms zwischen Starts.
- **Wiederholungen:** bei 429/500/502/503/504 und Netzwerkfehlern bis zu 5-mal mit exponentiellem Backoff (1 s, 2 s, 4 s … + Jitter, max. 60 s, `Retry-After` wird beachtet). `maxlag`-Fehler werden separat wiederholt.
- **Batches:** Titel werden in Paketen zu je 50 übertragen (max. ~6 KB URL), Kategorien mit `cmlimit=max` und Fortsetzung.
- **Abbruch:** über `AbortController` je Vorgang (`TaskManager`), auch für Anfragen, die noch in der Warteschlange stehen.

## 10. Plattformadapter und Tauri

`Platform.saveFile(blob, filename)`:
- **Tauri v2** mit `app.withGlobalTauri = true` sowie den Plugins `dialog` und `fs`: Speichern-Dialog über `__TAURI__.dialog.save`, Schreiben über `__TAURI__.fs.writeFile`.
- **Sonst:** Download per Objekt-URL.

`Platform.fetch` ist der einzige Netzwerkzugang und kann z. B. durch `@tauri-apps/plugin-http` ersetzt werden, falls CORS in einer Hülle stört.

### 10.1 Desktop-App (Tauri 2)

```
desktop/src-tauri/
  Cargo.toml, build.rs          Rust-Projekt (tauri, tauri-plugin-dialog, tauri-plugin-fs)
  src/main.rs, src/lib.rs       Fenster, Plugins, Smoke-Test-Hook
  src/smoke.js                  Selbsttest der App (nur mit W2E_SMOKE_TEST)
  tauri.conf.json               Fenster, CSP, Bundles, Icons (withGlobalTauri: true)
  capabilities/default.json     dialog:allow-save, fs:allow-write-file (Scope: Benutzerordner)
  icons/                        aus assets/icon/icon.png erzeugt (cargo tauri icon)
desktop/dist/index.html         Kopie von WikiNachEpub.html (generiert, nicht im Repo)
```

- **Frontend:** Es gibt keine eigene Desktop-Oberfläche, `tools/build_desktop.py` kopiert `WikiNachEpub.html` nach `desktop/dist/index.html`. Web-App und Desktop-App sind dadurch immer identisch. Die Versionsnummer kommt aus `APP.version` und wird in `tauri.conf.json` und `Cargo.toml` übernommen.
- **Fenster:** `dragDropEnabled: false` ist nötig, sonst fängt Tauri das HTML5-Drag-and-Drop der Kapitelliste ab.
- **CSP:**
  - `connect-src` und `img-src` erlauben nur Wikipedia und Wikimedia.
  - `data:`/`blob:` werden für Bilder und Formeln gebraucht.
  - Tauri ergänzt beim Build Hashes für Inline-`<script>` und -`<style>`. Dadurch ignoriert der Browser `'unsafe-inline'`, und **`style`-Attribute im HTML werden blockiert**. Alle Styles gehören deshalb in CSS-Klassen, was `tests/check_markup.py` prüft. Per JavaScript gesetzte Styles (`el.style.…`) sind davon nicht betroffen.
- **Speichern:** `Platform.saveFile` nutzt `__TAURI__.dialog.save` und `__TAURI__.fs.writeFile`. Der vom Nutzer gewählte Pfad liegt im erlaubten Scope (Benutzerordner).
- **Signatur und DMG (macOS):**
  - `signingIdentity: "-"` signiert das ganze Bundle ad hoc, ohne Kosten und ohne Notarisierung. Ohne versiegelte Ressourcen meldet Gatekeeper heruntergeladene Apps sonst als „beschädigt“.
  - Die DMG nutzt ein Hintergrundbild (`desktop/src-tauri/dmg/background.png`, Quelle `assets/dmg/background.svg`) mit Installations- und Startanleitung.
  - `tools/build_desktop.py` bricht ab, wenn `codesign --verify --deep --strict` fehlschlägt.
  - `syspolicy_check distribution` meldet als einzigen Fehler das fehlende Notarisierungsticket. Das ist bewusst so, siehe ADR-013.
- **Links:** In der WebView öffnen Links mit `target=_blank` nichts. Ein globaler Klick-Handler leitet `http(s)`-Links in der Desktop-App an `Platform.openUrl` weiter, das `tauri-plugin-opener` aufruft (Capability `opener:default`). Im Browser öffnet sich ein neuer Tab.
- **Datenschutz beim Build:** Rust bettet Quellpfade für Fehlermeldungen ins Programm ein, z. B. `/Users/<name>/.cargo/…`. `tools/build_desktop.py` setzt deshalb `--remap-path-prefix` für das Home- und das Repository-Verzeichnis und bricht ab, wenn das fertige Programm trotzdem noch den Home-Pfad enthält.
- **Lizenzen der Rust-Abhängigkeiten:** `desktop/THIRD_PARTY_RUST.md` enthält die Lizenztexte aller ausgelieferten Crates (macOS arm64/x64, Windows x64; ohne Build- und Dev-Abhängigkeiten). Erzeugt wird sie mit `cargo-about` (`desktop/src-tauri/about.toml`, `about.hbs`) über `python3 tools/build_desktop.py --licenses`. Die Datei trägt die SHA-256 von `Cargo.lock` (Zeilenenden normalisiert); `--check` und damit der Unit-Testlauf schlagen fehl, wenn sie veraltet ist. Sie wird zusammen mit `LICENSE` und `THIRD_PARTY_NOTICES.md` über `bundle.resources` im Ordner `licenses` der App ausgeliefert.
- **CI-Lieferkette:** Im Windows-Workflow sind alle Actions auf Commit-SHAs und die Tauri-CLI auf eine exakte Version festgelegt. Auslöser sind nur Release-Tags und der manuelle Start, kein `pull_request_target`.
- **Smoke-Test:** `W2E_SMOKE_TEST=1` (oder `=<Berichtsdatei>`) startet nach dem Laden `smoke.js`. Der Befehl `smoke_report` ist ohne diese Variable wirkungslos, damit im Normalbetrieb kein Skript die App darüber beenden kann. Er prüft:
  - dass das Skript trotz CSP läuft und die Tauri-APIs vorhanden sind
  - Wikipedia-API, Bild-Skalierung, Schriften und Formel-PNG
  - einen EPUB-Export und das Schreiben über `fs`

  Danach wird das Ergebnis ausgegeben und die App beendet. Im Normalbetrieb ist der Test inaktiv.

**Builds:**

| Plattform | Wo | Befehl / Auslöser | Ergebnis |
|---|---|---|---|
| macOS (Universal: Apple Silicon + Intel) | lokal | `python3 tools/build_desktop.py` (`--native` für schnelle Entwicklungs-Builds) | `build/desktop/WikiNachEpub.app`, `…_universal.dmg` |
| Windows (x64) | GitHub Actions (`.github/workflows/desktop-windows.yml`) | Release-Tag `v*` oder „Run workflow“ | `.msi` und NSIS-`.exe` als Artefakt (7 Tage) und am Release, dazu `WikiNachEpub.html` der Version |

**Release-Ablauf:**
1. Version in `APP.version` und `CHANGELOG.md` eintragen und Tests ausführen.
2. Lokal `python3 tools/build_desktop.py` ausführen und den Smoke-Test starten:
   ```sh
   W2E_SMOKE_TEST=1 build/desktop/WikiNachEpub.app/Contents/MacOS/wikinachepub
   ```
3. Merge nach `main`, Tag `vX.Y.Z` pushen. Die CI baut Windows und hängt die Installer sowie `WikiNachEpub.html` an das Release.
4. Lokal das GitHub-Release anlegen bzw. ergänzen:
   ```sh
   gh release upload vX.Y.Z build/desktop/*.dmg
   ```

Die CI baut absichtlich kein macOS, weil macOS-Minuten im Free-Plan zehnfach zählen.

Es werden keine Binärdaten im `localStorage` gehalten. Der gesamte Zustand liegt im Speicher, Blobs werden nach Gebrauch freigegeben.

### 10.2 Zufallsauswahl und Cover-Editor

- **Zufallsauswahl:** `Store.randomSelect(n)` mischt per Fisher-Yates mit `crypto.getRandomValues`.
  - Bezugsmenge sind die ausgewählten Einträge der gefilterten Liste, ohne Begriffsklärungen und ohne Artikel, die schon im Buch sind.
  - Sind das höchstens n Einträge, nimmt die Funktion alle gefilterten Einträge. Ein erneuter Klick würfelt dadurch neu.
- **Cover-Editor:**
  - `CoverDesign` (DOM-frei) beschreibt 6 Layouts, 5 Schriften und 6 Farbschemata. `pickRefs` liefert das Hauptbild plus bis zu 3 Zufallsbilder des Artikels, `roll` würfelt ein Design, das sich in Layout oder Schrift unterscheidet.
  - `store.cover = { mode, articleKey, ref, refs, pool, uploads, design, graphic, texts }`. `mode` ist `article` (Artikelbilder), `graphic` (Grafik-Cover) oder `upload` (eigene Bilder). Alle Arten liegen im selben Objekt, ein Wechsel (`setCoverMode`) verwirft nichts. `CoverDesign.ready(cover)` sagt, ob die gewählte Art vollständig ist (Upload ohne Bilder: nein); Export, Größenschätzung und die Nachfrage „kein Cover“ richten sich danach.
  - Der `CoverComposer` zeichnet auf `<canvas>`: Bilder werden beschnitten eingepasst, Titel automatisch umbrochen und verkleinert. `composeCover(cover, metadata, …)` ist der gemeinsame Einstieg für Vorschau (400 × 600) und Export.
  - **Grafik-Cover (ADR-024):** `CoverDesign` enthält die Kataloge (5 Gestaltungen, 4 Hintergrundarten, 9 Verlaufsursprünge, 5 Muster, 9 Formen, Text in/neben der Form), Farbhelfer (HSL, WCAG-Kontrast, Harmonien) und `graphicPlan(graphic, texts, W, H)`. Der Plan ist rein: Hintergrund, Formen als Primitive (`rect`, `circle`, `ring`, `arc`, `poly`, `line`, `letter`) und Textboxen je Rolle (`free`, `title`, `creator`, `date`) samt Textfarbe. `composeGraphic` arbeitet ihn nur ab. `rollGraphic` würfelt Farben nach Harmonieregeln und verwirft Würfe mit Textkontrast unter 4,5.
  - **Covertexte:** `cover.texts` hält nur Überschreibungen; `CoverDesign.coverTexts(cover, metadata)` ergänzt fehlende Felder aus den Metadaten (Jahr = erste vier Ziffern von `date`). Die Metadaten selbst ändern sich nie.
  - **Eigene Bilder:** Der `UIController` liest bis zu 4 Dateien über `ImageProcessor.decodeRaster`, verkleinert sie auf höchstens 1600 px (JPEG 88 %) und speichert sie als Data-URL in Bildreferenzen mit `isUpload` (`CoverDesign.uploadRef`, Kennung aus einem FNV-Hash). `CoverComposer.loadPic` dekodiert sie direkt, ohne Netz.
  - Der Cover-Cache-Schlüssel enthält Art, Bildfolge bzw. Grafik-Design und Covertexte, Design, Titel, Herausgeber, Ersteller und Datum.
  - Alle für das Cover genutzten Wikipedia-Bilder erscheinen in den Bildnachweisen; eigene Bilder nicht.
- **Schriften:** `tools/embed_fonts.py` bettet die WOFF2-Dateien aus `assets/fonts/` (lateinischer Zeichensatz) samt Lizenztexten als `<script type="application/json" id="w2e-fonts">` ein. `CoverFonts.ensure()` lädt sie über die FontFace-API. Fehlende Zeichen, etwa Kyrillisch oder CJK, ersetzt der Browser automatisch durch Systemschriften.

### 10.3 Projektdateien, Änderungshistorie, Autosave und Vorschau (1.6)

- **Projektformat:** Die Spezifikation steht in [PROJECT_FORMAT.md](PROJECT_FORMAT.md).
  - `ProjectFormat.fromStore()` erzeugt das Objekt, `parse()` prüft und normalisiert, `Store.applyProject()` übernimmt es.
  - Unbekannte Felder kommen in `store.projectExtras` und werden beim nächsten Speichern zurückgeschrieben. Das gilt für die oberste Ebene, Optionen, Metadaten, Artikel, Cover und Cover-Design sowie `extensions`.
  - Das Cover wird über Dateinamen gespeichert und nach dem Laden des Artikels über `listImages` wieder aufgelöst; das Design wird geprüft. Grafik-Cover und eigene Bilder (ab Format 2.3) werden sofort übernommen. Eigene Bilder bettet nur die Projektdatei ein (`fromStore(store, { embedUploads })`), nicht die automatische Sicherung im `localStorage`.
- **History:**
  - **Erfasster Zustand:** Momentaufnahmen von Kapitelreihenfolge, Optionen, Cover (Objektreferenz, Änderungen erzeugen neue Objekte), Metadaten samt manueller Felder und Quellen.
  - **Nicht erfasst:** die Artikelinhalte. Sie bleiben im `Store.articles`-Cache, deshalb ist Rückgängig sofort und ohne Netz möglich.
  - **Schritte:** Änderungen innerhalb von 500 ms bilden einen Schritt. Automatische Metadaten-Aktualisierungen (`metadata`-Event mit `'*'`) zählen nicht als eigener Schritt.
  - **Projekt öffnen:** `commit()` vorher und nachher, das Cover wird per `amend()` in denselben Schritt aufgenommen.
  - **Grenze:** 100 Schritte.
  - **Tastatur:** Strg/⌘+Z, Umschalt+Strg/⌘+Z und Strg+Y. In Eingabefeldern greift das native Rückgängig, in offenen Dialogen ist die Funktion inaktiv.
- **Autosave:** Nach jedem History-Schritt landet das Projekt-JSON (ohne Inhalte, wenige KB) in `localStorage['w2e.autosave']`. Beim Start wird es nicht automatisch geladen, sondern als Banner „Letzte Sitzung …“ angeboten. Bis zur Entscheidung ist der Autosave gesperrt, damit der leere Startzustand die Sicherung nicht überschreibt.
- **Datei öffnen:** `Platform.openTextFile` nutzt im Browser ein `<input type="file">`. In der Desktop-App kommen `dialog.open` und `fs.readTextFile` zum Einsatz (Capabilities `dialog:allow-open`, `fs:allow-read-text-file`).
- **Kapitelvorschau:**
  - Dieselbe Pipeline wie beim Export, mit zwei Unterschieden: Bilder verweisen auf die Wikimedia-Thumbnails, und Formeln bleiben als MathML.
  - Ausgabe in einen **Shadow-Root**. Das Preset-CSS wird über eine konstruierbare Stylesheet-Instanz (`adoptedStyleSheets`) eingehängt, weil die Desktop-CSP Inline-Styles blockiert; `body` wird dabei auf `.w2e-body` umgeschrieben.
  - Links auf andere Kapitel blättern innerhalb der Vorschau.

## 11. Mehrsprachige Oberfläche und eingebaute Hilfe

**Oberfläche:**
- `UI_TEXTS.de` und `UI_TEXTS.en` enthalten alle Texte, auch Fortschritts-, Protokoll- und Fehlermeldungen der Dienste. Werte sind Strings mit `{platzhalter}` oder Funktionen für Plural und Satzbau.
- Statisches Markup trägt `data-i18n` (Text), `data-i18n-placeholder`, `data-i18n-title` und `data-i18n-aria`. `UIController.applyLanguage()` setzt diese Texte und rendert alle dynamischen Bereiche neu. Der Wechsel ist dadurch jederzeit ohne Zustandsverlust möglich.
- Die Sprachwahl wird unter `localStorage['w2e.uiLang']` gespeichert, mit `try/catch`, weil der Speicher fehlen kann. Ohne gespeicherten Wert gilt die Browsersprache.
- Protokolleinträge behalten die Sprache, in der sie entstanden sind.
- Die Sprache der E-Book-Inhalte (`BOOK_TEXTS`) richtet sich weiterhin nach der Hauptsprache des Buches, nicht nach der Oberfläche.

**Hilfe:**
- `tools/embed_help.py` wandelt `docs/BENUTZERHANDBUCH.md` und `docs/USER_GUIDE.md` in HTML um und schreibt das Ergebnis als `<template id="help-de|en">` zwischen `<!-- HELP:BEGIN -->` und `<!-- HELP:END -->`.
- Nummerierte Überschriften erhalten stabile IDs (`help-sec-3-4`), auf die die Kontext-Buttons `.help-btn[data-help]` verweisen. Deshalb müssen beide Handbücher dieselbe Kapitelnummerierung haben.
- Der Hilfe-Dialog klont das passende Template, baut die Navigation aus h2/h3 und öffnet externe Links in einem neuen Tab. `#help:de`/`#help:en` wechselt die Sprache des Handbuchs.

## 12. Tests

| Ebene | Werkzeug | Inhalt |
|---|---|---|
| Unit | `tests/run_unit_tests.sh` (macOS `jsc`, Shims in `tests/unit/jsc_shim.js`) | Util, WikiUrl, CRC32, Planner, CSS-Profile, EPUB-Builder und ZIP (STORE) → Test-EPUB; I18n (gleiche Schlüssel und Platzhalter in de/en, Interpolation, Zahlenformat); Aktualität der eingebetteten Hilfe (`embed_help.py --check`) |
| Struktur | `tests/validate_epub.py` | EPUBCheck-nahe Regeln (siehe Kopf der Datei). Auch für eigene Exporte nutzbar. |
| End-to-End | `tests/browser/run_browser_tests.py` (Headless-Firefox, Live-Wikipedia) | Sidebar-Entfernung und Tabellenmodi (synthetisch), `removeEmpty` byte-gleich zum alten Verfahren, Export „List of inscriptions in biblical archaeology“ mit „Lesefreundlich“ und Einleitung; Sprachumschaltung (keine Rohschlüssel, englische Meldungen), Hilfe (Button, F1, Kontext-Sprung, Sprachwechsel), UI-Klickpfad auf Englisch, Sanitizer-Checks, Live-API, 4 Exportkonfigurationen (generic/apple/tolino/kindle, Stufen 0/1/3/5) inkl. Validierung |

Offizielles EPUBCheck (Java) zusätzlich ausführen. Letzter Lauf (EPUBCheck 5.1.0, 2026-11-20): alle E2E-Exporte und die Unit-Test-EPUB mit 0 Fehlern und 0 Warnungen.


```sh
java -jar epubcheck.jar tests/out/e2e_generic-l3-full.epub
```

## 13. Bekannte Grenzen

- Wikipedia-Lagekarten mit überlagerter Markierung (Positionskarten) verlieren die Markierung, weil absolute Positionierung nicht übernommen wird.
- Bildcollagen in Infoboxen werden untereinander statt im Raster dargestellt.
- Formel-PNG erfordert einen Browser, der SVG-`foreignObject` ohne Canvas-Sperre rendert. Getestet ist das in Firefox; Chromium-Browser und Safari sind noch ungetestet. Sperrt ein Browser das Canvas, greift automatisch der Textfallback und das Protokoll meldet es. Mit den Presets Apple und Desktop bleibt MathML erhalten.
- Kein ZIP64: Bücher über 4 GB sind nicht möglich.
- Die Oberfläche gibt es auf Deutsch und Englisch. Die E-Book-Texte (Inhaltsverzeichnis, Anhang) sind deutsch oder englisch je nach Hauptsprache des Buches.

---

## 14. Architecture Decision Records

### ADR-001: Single-File ohne Build-Step
**Kontext:** Vorgabe einer einzigen autarken Datei ohne CDN.
**Entscheidung:** Ein Skriptblock mit klar getrennten Klassen in Abhängigkeitsreihenfolge, gemeinsamer Namensraum `W2E`.
**Konsequenz:** Kein Tree-Shaking und keine TypeScript-Prüfung. Ausgeglichen wird das durch Unit- und E2E-Tests sowie ausführliche JSDoc-Kommentare.

### ADR-002: Eigener ZIP-Writer mit `CompressionStream`
**Kontext:** Keine Bibliotheken wie JSZip erlaubt.
**Entscheidung:** Minimaler ZIP-Writer (APPNOTE 6.3, ohne Data Descriptor), `deflate-raw` nativ, Fallback STORE. Bilder werden immer per STORE gespeichert.
**Konsequenz:** Kleiner, prüfbarer Code und deterministischer `mimetype`-Eintrag. Ohne ZIP64 liegt die Grenze bei 4 GB.

### ADR-003: Whitelist-Kopie statt Blacklist-Bereinigung für XHTML
**Kontext:** Wikipedia-HTML enthält beliebige Elemente, Attribute und ungültige Verschachtelungen. EPUBCheck validiert gegen das HTML5-Schema.
**Entscheidung:** Erst wird im HTML-DOM entfernt, was nicht ins Buch gehört. Danach erfolgt eine **Whitelist-Kopie** in ein neues XHTML-Dokument mit Kontextregeln, serialisiert per `XMLSerializer`.
**Konsequenz:** Wohlgeformtheit ist garantiert, und unbekannte Elemente werden ausgepackt statt übernommen. Neue Wikipedia-Markup-Varianten führen zu verlorener Formatierung, nicht zu ungültigem XHTML.

### ADR-004: Eine Bildquelle, lokale Skalierung
**Kontext:** Wikimedia beschränkt Thumbnails auf Standardgrößen (Rate-Limits/429 bei beliebigen Breiten). Die Anwendung hat fünf Qualitätsstufen.
**Entscheidung:** Pro Bild wird genau eine Quelle geladen (Original ≤ 1920 px oder das Standard-Thumbnail mit 1920 px). Alle Stufen werden lokal per Canvas berechnet.
**Konsequenz:** Ein Stufenwechsel braucht keinen neuen Download. Zum Ausgleich wird der Speicher über das LRU-Budget von 192 MB begrenzt.

### ADR-005: Kein `Api-User-Agent` bei Mediendownloads
**Kontext:** Die Vorgabe verlangt den Header bei Wikipedia-Anfragen. Ein Preflight gegen `upload.wikimedia.org` zeigte `Access-Control-Allow-Headers: Range,X-Wikimedia-Debug`. Der eigene Header würde die CORS-Anfrage dort scheitern lassen.
**Entscheidung:** Der Header wird bei allen `*.wikipedia.org`-API-Aufrufen gesetzt, nicht bei Medien von `upload`/`thumb.wikimedia.org`. Diese laufen trotzdem über dieselbe gedrosselte Queue.
**Konsequenz:** Bilder laden zuverlässig, die Rücksichtnahme bleibt durch Drosselung und Backoff gewahrt.

### ADR-006: Formeln – natives MathML vs. PNG
**Kontext:** Wikipedia liefert Formeln inzwischen (Stand: November 2026) als natives MathML **ohne** SVG-Fallback und ohne TeX-Quelltext. Viele E-Ink-Reader (Adobe RMSDK, Kindle) können kein MathML.
**Entscheidung:** Presets Generisch, Kindle, Kobo und Tolino rendern MathML im Browser zu PNG (SVG-`foreignObject`), mit `em`-basierter Größe und Grundlinienausgleich. Apple und Desktop behalten MathML (`properties="mathml"`). Als Fallback dient vereinfachter Text mit `sup`/`sub`.
**Konsequenz:** Die Formeln sind auf allen Readern lesbar. PNG-Formeln skalieren nicht verlustfrei.

### ADR-007: Größenvorschau über dieselbe Pipeline
**Kontext:** Die Größe soll „exakt“ werden, sobald Assets vorliegen.
**Entscheidung:** Für die Schätzung läuft die Export-Pipeline mit Platzhaltern gleicher Länge und echter Kompression. Bilder kommen aus dem Render-Cache. Die Kennzeichnung „Berechnet“ erscheint erst, wenn alles berechnet ist.
**Konsequenz:** Hohe Genauigkeit (< 1 % Abweichung) bei zusätzlichem CPU-Aufwand. Dieser fällt nur bei relevanten Optionsänderungen an und wird in Häppchen mit UI-Yield abgearbeitet.

### ADR-008: Namensnennung als Anhang mit drei Modi
**Kontext:** CC BY-SA verlangt bei Weitergabe Quellen, Autoren (Versionsgeschichte), Lizenz und den Hinweis auf Änderungen. Bilder haben eigene Lizenzen.
**Entscheidung:** Ein Anhang „Quellen und Lizenzen“ in kleiner Schrift mit Permalink (`oldid`), Versionsgeschichte, Abrufdatum und Änderungshinweis. Im Modus „full“ kommen per `extmetadata` (gebündelt zu je 50) Urheber und Lizenz jedes Bildes hinzu. Der Modus „private“ verzichtet auf den Anhang und setzt `dc:rights` entsprechend.
**Konsequenz:** Das Buch ist weitergabefähig, ohne den Lesefluss zu stören. Der Modus „full“ kostet wenige zusätzliche API-Aufrufe.

### ADR-009: Reader-Presets statt Einzeloptionen
**Kontext:** Formel-, Tabellen- und CSS-Kompatibilität hängen vom Gerät ab. Einzeloptionen würden Laien überfordern.
**Entscheidung:** Sechs Presets bündeln Formelmodus, CSS-Profil, HTML5-Semantik, Infobox-Darstellung, Tabellenmodus und die empfohlene Bildstufe. „Generisch“ ist Standard und maximal kompatibel.
**Konsequenz:** Einfache Bedienung. Neue Geräte lassen sich durch einen Eintrag in `READER_PRESETS` ergänzen.

### ADR-010: IDs als XML-Namen, keine kapitelübergreifenden Fragmente
**Kontext:** Wikipedia-IDs enthalten Umlaute, Satzzeichen und Ziffern am Anfang. Kapitelübergreifende `#abschnitt`-Links können ins Leere zeigen.
**Entscheidung:** Alle IDs werden transliteriert und eindeutig gemacht, Fragment-Links über dieselbe Tabelle umgeschrieben. Smart Links zeigen nur auf den Kapitelanfang.
**Konsequenz:** Keine Fragment-Fehler, dafür springen Links nicht mehr zu einem bestimmten Abschnitt.

### ADR-011: Eigene I18n-Schicht statt Bibliothek
**Kontext:** Die Oberfläche soll zwischen Deutsch und Englisch umschaltbar sein. Externe Bibliotheken sind ausgeschlossen.
**Entscheidung:** Ein flaches Wörterbuch je Sprache mit `{platzhalter}` und optionalen Funktionswerten, Übersetzung über `t()`. Statisches Markup wird über `data-i18n*`-Attribute übersetzt, dynamische Bereiche werden beim Umschalten neu gerendert. Ein Unit-Test erzwingt identische Schlüssel und Platzhalter in beiden Sprachen.
**Konsequenz:** Ein Umschalten ohne Neuladen ist möglich, und neue Sprachen kommen als weiteres Wörterbuch dazu. Neue Texte müssen immer in beiden Sprachen angelegt werden, sonst schlägt der Test fehl.

### ADR-012: Handbücher als Single Source, Einbettung per Werkzeug
**Kontext:** Die Benutzerhandbücher sollen in der App als Hilfe verfügbar sein und gleichzeitig als Markdown im Repository gepflegt werden. Die App soll ohne Build-Schritt laufen.
**Entscheidung:** `tools/embed_help.py` schreibt das gerenderte HTML zwischen Marker in `WikiNachEpub.html`. Es ist ein Pflegewerkzeug für Entwickler, kein Build der App. `--check` ist Teil der Unit-Tests.
**Konsequenz:** Hilfe und Repository-Dokumentation können nicht auseinanderlaufen. Die Datei wächst dafür um etwa 40 KB. Nach jeder Änderung der Handbücher muss das Werkzeug ausgeführt werden; die Tests erinnern daran.

### ADR-013: Desktop-App mit Tauri 2 – macOS lokal, Windows in der CI
**Kontext:** Gewünscht sind installierbare Apps für macOS und Windows, ohne Kosten (GitHub Free) und ohne Windows-Rechner.
**Entscheidung:** Tauri 2 mit der unveränderten Single-File-App als Frontend (Kopie nach `desktop/dist`), Plugins `dialog` und `fs` für das Speichern. macOS wird bei jedem Release lokal gebaut. Windows baut ein GitHub-Actions-Workflow nur bei Release-Tags oder manuell, mit Rust-Cache und 7 Tagen Aufbewahrung der Artefakte. Ein eingebauter Smoke-Test prüft die gepackte App in der echten WebView.
**Konsequenz:**
- Pakete sind klein (dmg ≈ 2 MB) und es gibt keine doppelte Codebasis.
- Die Apps sind unsigniert, beim ersten Start erscheinen die bekannten Warnungen von macOS und Windows (siehe Handbuch).
- Unter Windows prüft nur der automatische Smoke-Test die App, ein Test durch Menschen steht aus.

### ADR-014: Eingebettete Schriften für den Cover-Editor
**Kontext:** Der Cover-Editor soll mindestens vier deutlich verschiedene Schriften bieten. Systemschriften unterscheiden sich zwischen macOS, Windows und Linux, ein CDN ist ausgeschlossen.
**Entscheidung:** Vier frei lizenzierte Schriften (Playfair Display, Oswald, Lobster: OFL 1.1; Special Elite: Apache 2.0) werden als WOFF2 nur mit lateinischem Zeichensatz eingebettet, etwa 140 KB Base64. Die Lizenztexte stehen in der Datei und in `THIRD_PARTY_NOTICES.md`.
**Konsequenz:** Das Cover sieht überall gleich aus und funktioniert offline. Die HTML-Datei wächst um etwa 165 KB.

### ADR-015: Offenes, vorwärtskompatibles Projektformat
**Kontext:** Zusammenstellungen sollen gespeichert und zwischen Personen und Programmen ausgetauscht werden können, auch über künftige WikiNachEpub-Versionen hinweg.
**Entscheidung:**
- JSON mit `format` und `formatVersion` (`MAJOR.MINOR`) und strikten Lesepflichten: unbekannte Felder ignorieren und zurückschreiben, ungültige Werte durch Standardwerte ersetzen und warnen, höhere MAJOR-Versionen ablehnen.
- Ein Namensraum `extensions` für Fremddaten.
- Keine Inhalte, nur Verweise. Bilder werden über Dateinamen statt URLs adressiert, weil sich die Thumbnail-Hosts ändern können.
- Spezifikation plus JSON-Schema. Die Doku-Beispiele werden automatisch gegen Schema und Parser getestet.
**Konsequenz:** Dateien bleiben klein und urheberrechtlich unkritisch, und neue Funktionen lassen sich ohne Formatbruch ergänzen. Beim Öffnen braucht es allerdings Netzzugriff, und Inhalte können sich seit dem Speichern geändert haben (`revid` ist vorbereitet, aber noch informativ).

### ADR-016: Rückgängig über Zustands-Momentaufnahmen statt Befehlsobjekte
**Kontext:** Ein globales Rückgängig soll alle Änderungen am Buch abdecken. Diese kommen aus vielen Stellen: Import, Liste, Optionen, Cover, Metadaten, Projekt öffnen.
**Entscheidung:** Momentaufnahmen des kleinen Buchzustands (Schlüssel, Optionen, Referenzen) statt Befehls-/Gegenbefehls-Paaren. Gesteuert wird über die vorhandenen Store-Events mit Entprellung.
**Konsequenz:**
- Neue Funktionen sind automatisch rückgängig machbar, ohne eigenen Undo-Code.
- Der Speicherbedarf ist gering, weil Inhalte nicht kopiert werden.
- Nicht erfasst werden flüchtige Zustände wie Kandidatenliste oder Filter; das ist gewollt.

### ADR-017: Tabellenmodus als Option über dem Preset
**Kontext:** Breite Wikipedia-Tabellen (Listenartikel mit 6–10 Spalten) sind auf E-Readern kaum lesbar. Lesbare Datensätze gab es bisher nur im Preset Tolino, und Tabellen mit `rowspan` oder mehrzeiligen Kopfzeilen wurden übersprungen.
**Entscheidung:**
- Option `tables` (`preset` | `keep` | `readable` | `remove`), die den Tabellenmodus des Presets überschreibt. `Planner.effectivePreset` ist die einzige Stelle, an der Preset und Option zusammenkommen; Pipeline, CSS, Größensignatur und Vorschau nutzen sie.
- Die Linearisierung arbeitet auf einem aufgelösten Zellraster statt auf `rows`/`cells`. Verbundene Zellen werden wiederholt (ohne Bilder, damit keine Bildreferenz doppelt erscheint), weil jeder Datensatz für sich lesbar sein soll.
- Infoboxen bleiben unberührt; ihr Layout steuert weiterhin `preset.infobox`.
**Konsequenz:** Presets bleiben einfache Gerätebeschreibungen, die Tabellenwahl ist trotzdem für jedes Gerät möglich. Die Projektdatei erhält die neue Option (Format 1.1). Wiederholte Zellen vergrößern den Text geringfügig.

### ADR-018: Einleitung als eigene Seite, Autor mit MARC-Rolle `aui`
**Kontext:** Nutzer wollen dem Buch einen eigenen Text voranstellen und als dessen Autor genannt werden, ohne die Namensnennung der Wikipedia-Inhalte zu verfälschen.
**Entscheidung:**
- Eigene Seite `introduction.xhtml` nach dem Inhaltsverzeichnis, im Inhaltsverzeichnis (nav, NCX) und als Landmark `preface`. Auszeichnung über ein kleines Mini-Markdown (`IntroText`), das zuerst alles maskiert; kein HTML-Durchgriff.
- Der Autor wird als erster `dc:creator` mit der Rolle `aui` (Autor der Einleitung) geführt, vor „Wikipedia-Mitwirkende“ (`aut`), damit Reader ihn anzeigen. `dc:rights` nennt ihn zusätzlich.
- Im Quellenanhang (nicht im Modus „Privat“) ein eigener Abschnitt mit dem Hinweis, dass die Einleitung nicht Teil der Wikipedia-Inhalte ist und nicht automatisch unter CC BY-SA steht.
- Speicherung als optionales Feld `introduction` im Projektformat 1.1; ältere Versionen erhalten es über den Round-Trip.
**Konsequenz:** Eigene und fremde Inhalte sind klar getrennt. Reader, die nur den ersten Autor zeigen, nennen den Autor der Einleitung; das ist gewollt, weil er die Zusammenstellung verantwortet.

### ADR-019: Umbenennung in WikiNachEpub, Formatkennung mit Rückwärtskompatibilität
**Kontext:** Unter dem Namen „wiki2epub“ gibt es bereits andere Projekte. Das Programm heißt ab 2.0.0 „WikiNachEpub“.
**Entscheidung:**
- Umbenannt wird alles Sichtbare und Technische: App-Datei `WikiNachEpub.html`, Oberfläche, Doku, E-Book-Metadaten (`APP.name`, Producer, Generator, Colophon, Icon-Pfad), User-Agent, Desktop-App (Produktname, Kennung `io.github.cgddcode.wikinachepub`, Crate `wikinachepub`), Projektformat.
- **Projektformat 2.0** mit Kennung `wikinachepub-project` und Endung `.wikinachepub.json`. Der Leser akzeptiert zusätzlich die frühere Kennung `wiki2epub-project` (Format 1.x) ohne Warnung (`ProjectFormat.LEGACY_FORMATS`); gespeichert wird immer im neuen Format.
- **Bewusst unverändert** bleiben interne Kürzel (`W2E`, `w2e-*`-IDs und -Klassen, `localStorage`-Schlüssel `w2e.*`, `W2E_SMOKE_TEST`, `W2E_NO_AUTOSTART`): Sie sind für Nutzer unsichtbar, und ihr Erhalt bewahrt Spracheinstellung, aufgeklappte Bereiche und die Autosicherung der Web-App.
- Neues Repository `cgdd-code/WikiNachEpub` mit frischer Historie; die Entwicklungsgeschichte bis 1.7.1 bleibt im alten, privaten Repository. Der Changelog führt die Einträge bis 1.7.1 als Vorgeschichte.
**Konsequenz:** Alte Projektdateien bleiben nutzbar. Ältere wiki2epub-Versionen können Dateien im Format 2.0 nicht öffnen. Die Desktop-App gilt für das Betriebssystem als neue App; ihre Autosicherung beginnt leer.

### ADR-020: Eigene Vorschlagsliste statt `<datalist>`
**Kontext:** Die Titelvorschläge (Artikel, Kategorie, Basisartikel) nutzten `<input list>` mit `<datalist>`. Firefox steuert dabei Vorschlagsmenü und Vorschau-Text selbst; nach dem Übernehmen eines Vorschlags blieb grauer Text im Feld stehen und überlagerte die nächste Eingabe. Seiten können diesen Browser-Text weder per CSS noch per Skript zuverlässig beeinflussen; auch das Ausblenden des Platzhalters beim Fokus (2.0.1-Entwurf) half nicht.
**Entscheidung:** `UIController.initSuggestions` rendert eine eigene Liste (`ul.suggest-list`, Combobox-Muster nach WAI-ARIA: `role="combobox"`, `aria-expanded`, `aria-activedescendant`, Optionen mit `role="option"`). Bedienung: ↓/↑ markieren, Enter übernimmt (im Artikelfeld ohne Markierung den getippten Titel), Escape bzw. Verlassen des Feldes schließt, Mausklick übernimmt (`mousedown` mit `preventDefault`, damit der Fokus im Feld bleibt). Enter in Kategorie-/Basisartikelfeld lädt nur, wenn kein Vorschlag markiert ist.
**Konsequenz:** Gleiches Verhalten in Firefox, Chromium, Safari und der Desktop-App (WebView); der Browser fügt keinen eigenen Text mehr ein. Etwas mehr eigener Code, abgedeckt durch E2E-Prüfungen.

### ADR-021: Eigene Texte als Einträge der Kapitelfolge
**Kontext:** Nutzer wollen neben der Einleitung weitere selbst geschriebene Kapitel frei zwischen Artikeln platzieren und sie wie Artikel verschieben, auswählen und sortieren.
**Entscheidung:**
- Eigene Texte stehen mit eigenem Schlüsselraum `@text:n` direkt in `Store.book`; der Inhalt liegt in `Store.texts`. Dadurch gelten Pfeile, Drag & Drop, Positionsnummer, Mehrfachauswahl, A–Z und Rückgängig ohne Sonderfälle. `@` kommt in Sprachcodes nicht vor, Kollisionen mit Artikelschlüsseln sind ausgeschlossen.
- Export und Vorschau rendern Texte mit `IntroText` (Mini-Markdown, `bodyClass` `custom-text`, Autorzeile `p.text-author`). Kapitelnummern und Dateinamen laufen über die gemeinsame Folge (`Planner.chapterEntries`); Texte mit leerem Inhalt entfallen. Autoren werden als `dc:contributor` geführt, im Quellenanhang gibt es den Abschnitt „Eigene Texte“.
- Die Einleitung bleibt bewusst fest vor dem ersten Kapitel (Landmark `preface`, ADR-018).
- Projektformat 2.1: optionales Feld `texts` mit `position` in der Gesamtfolge; `articles` bleibt eine reine Artikelliste, damit Leser für Format 2.0 die Artikel vollständig lesen.
**Konsequenz:** Code, der `book` durchläuft, muss Text-Schlüssel berücksichtigen (`bookArticles()` bzw. `bookEntries()` statt `articles.get` für jeden Schlüssel). Ältere Programmversionen verlieren eigene Texte beim erneuten Speichern.

### ADR-022: KI-Zusammenstellung – Prompt-Vorlagen und Transport getrennt
**Kontext:** Nutzer sollen sich Bücher von einer KI zusammenstellen lassen. In der ersten Ausbaustufe ohne API-Anbindung (Prompt per Kopieren und Einfügen), später z. B. über OpenRouter mit eigenem API-Schlüssel. Die Antwort soll eine Projektdatei sein.
**Entscheidung:**
- Das DOM-freie Modul `AiAssist` enthält die Vorlagen als **Daten** (`TEMPLATES`: Variablen mit Typ, Pflicht, Vorgabe, Grenzen und Auswahlwerten samt Formulierung je Prompt-Sprache) und eine minimale Template-Syntax (`{{VAR}}`, `{{#VAR}}…{{/VAR}}`, `{{^VAR}}…{{/VAR}}`). Neue Vorlagen brauchen nur einen Eintrag in `TEMPLATES` und ihre Beschriftungen in `UI_TEXTS` (`ai.tpl.<id>.*`); Unit-Tests erzwingen beides.
- Gemeinsame Bausteine (Rolle, Qualitätsregeln, Ausgabeformat, Selbstkontrolle) stehen einmal je Sprache in `BLOCKS`. Die Prompt-Sprache folgt der Oberflächensprache.
- `buildPrompt` liefert `system` (Rolle, Regeln, Ausgabe, Format) und `user` (Aufgabe der Vorlage) getrennt sowie `text` zum Kopieren. Die eingebettete Formatdefinition entsteht aus den Konstanten von `ProjectFormat`; ihr Beispiel wird im Test gegen den Parser geprüft.
- `extractJson`/`parseResponse` lesen Antworten tolerant (Codeblock, Begleittext, BOM, Kommas vor `}`/`]`) und geben sie an `ProjectFormat.parse`. Importiert wird über denselben Weg wie „Öffnen“ (Nachfrage, Rückgängig, Warnungen).
- Metadaten der KI stehen im Projekt unter `extensions["x-ai"]` (`template`, `notes`, `unverified`) und bleiben per Round-Trip erhalten; das Projektformat ändert sich nicht.
**Späterer Ausbau (nicht umgesetzt):** ein `AiTransport` mit den Ausprägungen `clipboard` (heute) und z. B. `openrouter`, der `system`/`user` sendet und die Antwort an `parseResponse` gibt. Der API-Schlüssel wird nur lokal gespeichert (`localStorage` bzw. Tauri-Store), nie in Projektdateien. Anfragen laufen über `Platform.fetch`, nicht über die `RequestQueue` (kein Wikipedia-Verkehr); die Desktop-App braucht dafür eine Freigabe der Domain.
**Konsequenz:** Eingaben im Assistenten gehen mit dem Prompt an den vom Nutzer gewählten KI-Anbieter; das Handbuch weist darauf hin. KI-Ergebnisse können nicht existierende Titel enthalten; sie fallen beim Laden als Fehler im Protokoll auf.

### ADR-023: Preset Xteink – Inline-Formeln als Text für Reader, die Bilder nur als Block setzen
**Kontext:** Die Mini-Reader Xteink X3/X4 (ESP32, 480 px Lesebreite) laufen mit der Original-Firmware oder der freien Firmware CrossPoint. CrossPoint beendet vor jedem `<img>` den laufenden Textblock (`ChapterHtmlSlimParser`), Inline-Bilder gibt es dort nicht. Formel-PNGs im Fließtext würden jeden Absatz an jeder Formel umbrechen. MathML und SVG unterstützt die Firmware nicht.
**Entscheidung:** Eigenes Preset `xteink` (Profil `compat`, Infobox als Block) mit dem Formelmodus `inline-text`: Inline-Formeln als Text über `MathFallback`, abgesetzte Formeln als PNG. Tabellen gelten schon ab 4 Spalten als breit (`wideTable`, linearisiert), die Tabellenschrift ist 0.9em. Empfohlene Bildstufe 1 (400 px); größere Bilder verkleinert das Gerät ohnehin auf die Lesebreite.
**Konsequenz:** Komplexe Inline-Formeln (Brüche, Wurzeln) sind als Text nur angenähert lesbar. Projektformat 2.2 (neuer erlaubter Wert `xteink`); ältere Versionen fallen mit Warnung auf `generic` zurück. Grundlage ist der Quellcode von CrossPoint; die Original-Firmware ist nicht dokumentiert.

### ADR-024: Grafik-Cover als reiner Zeichenplan, eigene Bilder eingebettet
**Kontext:** Nicht jedes Buch hat passende Artikelbilder, und manche Nutzer wollen ein eigenes Foto. Gewünscht waren ein Cover ohne Bilder (Farben, Verläufe, Muster, geometrische Formen, Texte aus den Metadaten, Zufallsfunktion) und ein Cover aus eigenen Bildern. Die Unit-Tests laufen ohne Browser, Canvas ist dort nicht verfügbar.
**Entscheidung:** Drei Cover-Arten in einem `cover`-Objekt (`mode`). Die gesamte Logik des Grafik-Covers steckt im DOM-freien `CoverDesign`: Kataloge, Farbhelfer und `graphicPlan`, der Hintergrund, Formen und Textboxen als Daten liefert. `CoverComposer.composeGraphic` zeichnet den Plan nur. Die Textfarbe (hell/dunkel) folgt dem besten WCAG-Kontrast; liegt er unter 4,5, legt der Plan eine halbtransparente Fläche unter die Texte. Der Würfel verwirft Würfe unter 4,5. Eigene Bilder werden verkleinert (max. 1600 px, JPEG) als Data-URL in der Projektdatei gespeichert (Format 2.3, `cover.uploads`), nicht aber in der automatischen Sicherung.
**Konsequenz:** Geometrie und Kontrast sind per Unit-Test prüfbar (alle Gestaltungen × Formen × Textlagen × Hintergründe). Projektdateien mit eigenen Bildern werden je Bild einige hundert KB groß; die Regel „keine Bilder in der Projektdatei“ gilt nur noch für Wikipedia-Bilder. Das `localStorage`-Limit (~5 MB) bleibt unberührt; nach dem Wiederherstellen einer Sitzung müssen eigene Bilder neu gewählt werden. Ältere Versionen (Format ≤ 2.2) verwerfen Grafik- und Upload-Cover mit Warnung.

### ADR-025: Tabellen als Bild, Tabellenmodus je Kapitel
**Kontext:** Auch kompakte oder linearisierte Tabellen sehen je nach Reader unterschiedlich und oft unschön aus. Nutzer wollten Tabellen als Bild, das überall gleich aussieht und im Reader zoombar ist. Welche Darstellung passt, hängt zudem stark vom Artikel ab (Listenartikel vs. einzelne Klimatabelle).
**Entscheidung:**
- Zwei weitere Werte der Option `tables`: `image` (Tabellen ab `wideTable` Spalten) und `imageAll` (alle Datentabellen) → Modi `image` / `image-all`. Tabellenbilder sind Refs `kind: 'table'` in der vorhandenen Zwei-Pass-Pipeline wie Formeln; `ImageProcessor.renderTable` misst die Tabelle in einem Shadow-DOM (ohne App-CSS) und rastert sie per SVG-`foreignObject` zu PNG (JPEG nur, wenn bei Fotos in den Zellen deutlich kleiner). Zellbilder werden vorher geladen und als Data-URL eingesetzt, damit das Canvas nicht „tainted“ wird; ihre Bildnachweise kommen in den Quellenanhang.
- Textalternative nur als Alt-Text (Beschriftung, Zeilen-/Spaltenzahl, Spaltennamen); die Beschriftung bleibt sichtbarer Text.
- Tabellenmodus je Artikel in `Store.tableModes` (nicht am Artikel-Datensatz, damit Historie, automatische Sicherung und Projektdatei ihn erfassen). `Planner.articleOptions` setzt ihn in die Optionen ein; dadurch wirken Pipeline, Größenschätzung (Signatur je Artikel) und Vorschau ohne Sonderwege. Eine Steuerung je einzelner Tabelle gibt es bewusst nicht: Tabellen haben keine stabilen IDs, und Artikel werden immer in der aktuellen Revision geladen.
**Konsequenz:** Text in Tabellenbildern ist nicht durchsuchbar und nicht skalierbar, Links in Tabellen entfallen. Das CSS bleibt buchweit (Tabellenschrift nach dem Buchmodus). Projektformat 2.4 (`options.tables`: `image`, `imageAll`; `articles[].tables`); ältere Versionen fallen bei den neuen Optionswerten auf `preset` zurück und behalten `articles[].tables` per Round-Trip. Browser, die `foreignObject`-Canvas nicht exportieren können, erhalten Datensätze mit Protokollhinweis.
