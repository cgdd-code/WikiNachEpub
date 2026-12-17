# WikiNachEpub-Projektformat (Austauschformat) – Spezifikation

**Formatversion 2.4** · eingeführt mit WikiNachEpub 2.7.0 (Format 2.3 seit 2.6.0, 2.2 seit 2.5.0, 2.1 seit 2.2.0, 2.0 seit 2.0.0; zuvor als „wiki2epub“, Format 1.0/1.1) · JSON-Schema: [`wikinachepub-project.schema.json`](wikinachepub-project.schema.json)

*English summary: a `*.wikinachepub.json` file is a small UTF-8 JSON document that describes an e-book compilation – which Wikipedia articles in which order, the export settings, cover design, metadata, an optional introduction text and optional custom text chapters – without any article content (only the user's own cover images, if any, are embedded as scaled-down data URLs). Readers accept every file with the same major `formatVersion`, ignore unknown fields but write them back unchanged, and treat invalid values as defaults with a warning. Third-party data goes into the namespaced `extensions` object.*

---

## 1. Zweck

Eine Projektdatei beschreibt eine **Zusammenstellung**: welche Wikipedia-Artikel in welcher Reihenfolge ein E-Book bilden, mit welchen Einstellungen es erzeugt wird, wie das Cover aussieht und welche Metadaten es trägt.

So lassen sich Zusammenstellungen:
- **speichern und später weiterbearbeiten**,
- **mit anderen teilen** (die Datei ist klein und enthält keine urheberrechtlich relevanten Inhalte),
- **mit anderen Programmen austauschen** oder von Skripten erzeugen.

Die Datei enthält **keine Artikeltexte und keine Bilder**, nur Verweise (Sprachversion + Titel bzw. Dateiname). Beim Öffnen lädt WikiNachEpub die Inhalte aktuell von Wikipedia.

## 2. Datei

| Eigenschaft | Festlegung |
|---|---|
| Dateiendung | `.wikinachepub.json` (empfohlen; jede `.json`-Datei wird akzeptiert) |
| Kodierung | UTF-8, ein vorangestelltes BOM wird toleriert |
| Medientyp | `application/json` |
| Inhalt | ein JSON-Objekt (RFC 8259) |
| Größe | typischerweise 1–50 KB |

## 3. Versionierung und Kompatibilität

`formatVersion` hat die Form **`MAJOR.MINOR`** als Zeichenkette, z. B. `"1.0"`. Eine reine Zahl wie `"1"` gilt als `"1.0"`.

| Situation beim Lesen | Verhalten |
|---|---|
| gleiche MAJOR-Version, gleiche oder ältere MINOR | normal lesen |
| gleiche MAJOR-Version, **neuere MINOR** | lesen, **Warnung** anzeigen; unbekannte Felder ignorieren und beim Speichern erhalten |
| **höhere MAJOR-Version** | **ablehnen** mit Hinweis, WikiNachEpub zu aktualisieren |
| `format` fehlt oder ist falsch | ablehnen |

**Regeln für Weiterentwicklungen:**
- **MINOR-Erhöhung:** Es dürfen nur **optionale** Felder oder neue erlaubte Werte hinzukommen. Bestehende Felder behalten Bedeutung und Typ, und ältere Leser verarbeiten die Datei weiterhin sinnvoll.
- **MAJOR-Erhöhung:** nur, wenn sich Bedeutung oder Struktur bestehender Felder ändert. Eine neue MAJOR-Version soll ältere Dateien weiterhin lesen können (Migration beim Laden).
- Felder werden **nie umgedeutet**. Statt ein Feld zu ändern, wird ein neues eingeführt und das alte als „veraltet“ dokumentiert.

**Pflichten eines Lesers (WikiNachEpub verhält sich so):**
1. **Robust lesen:**
   - Unbekannte Felder auf jeder Ebene **ignorieren**.
   - Ungültige Werte durch Standardwerte ersetzen und **warnen**; die Datei nie wegen einzelner Werte ablehnen.
   - Fehlende optionale Felder durch Standardwerte ersetzen.
2. **Round-Trip:** Unbekannte Felder, die beim Lesen auftauchen, beim Speichern **unverändert zurückschreiben**. Das gilt für die oberste Ebene, `options`, `metadata`, `introduction`, einzelne Einträge in `articles` und `texts`, `cover` und `cover.design`, außerdem für das ganze `extensions`-Objekt. Daten neuerer Versionen und anderer Programme gehen dadurch nicht verloren.
3. Beim Speichern die **eigene** `formatVersion` schreiben.

## 4. Struktur im Überblick

```text
{
  format          "wikinachepub-project"                    Pflicht
  formatVersion   "2.4"                                  Pflicht
  generator       { name, version, url }                 optional, informativ
  createdAt       "2026-11-20T21:00:00Z"                 optional
  modifiedAt      "2026-11-20T21:30:00Z"                 optional
  title           "Zwergplaneten"                        optional, informativ
  articles        [ { lang, title, displayTitle?, revid?, tables? } ]   Pflicht (darf leer sein)
  sources         [ { type, lang, label, depth? } ]      optional
  options         { preset, scope, dropWeblinks, keepUi, linkMode, imageLevel, attribution, coverTitle, tables }   optional
  metadata        { fields: {…}, manualFields: [...] }   optional
  introduction    { title, text, author }                optional (ab 1.1)
  texts           [ { title, text, author?, position } ] optional (ab 2.1)
  cover           { mode, article, images[], design{}, graphic{}, texts{}, uploads[] } | null   optional
  extensions      { "<namensraum>": … }                  optional
}
```

## 5. Felder im Detail

### 5.1 `format`, `formatVersion` (Pflicht)
- `format` muss exakt `"wikinachepub-project"` sein. Leser akzeptieren zusätzlich die frühere Kennung `"wiki2epub-project"` (siehe 5.1a).
- `formatVersion` folgt Abschnitt 3.

### 5.1a Frühere Kennung `wiki2epub-project` (Format 1.x)

Bis Version 1.7.1 hieß das Programm „wiki2epub“; seine Projektdateien tragen `"format": "wiki2epub-project"`, die Formatversion `1.0` oder `1.1` und meist die Endung `.wiki2epub.json`. Inhaltlich sind sie mit Format 2.0 identisch. WikiNachEpub liest sie **ohne Warnung** und speichert sie beim nächsten Speichern mit der neuen Kennung und der aktuellen Formatversion. Ältere Programmversionen (wiki2epub) können Dateien im Format 2.0 nicht öffnen.

### 5.2 `generator`, `createdAt`, `modifiedAt`, `title` (optional)
- `generator`: Objekt mit `name`, `version` und `url` des schreibenden Programms. Es ist rein informativ, Leser werten es nicht aus.
- `createdAt` und `modifiedAt`: Zeitstempel nach ISO 8601 in UTC. `createdAt` bleibt beim erneuten Speichern erhalten.
- `title`: Anzeigename der Zusammenstellung, informativ. Maßgeblich für das E-Book ist `metadata.fields.title`.

### 5.3 `articles` (Pflicht, Reihenfolge = Kapitelreihenfolge der Artikel; eigene Texte siehe 5.6b)

| Feld | Typ | Bedeutung |
|---|---|---|
| `lang` | String, **Pflicht** | Wikipedia-Sprachcode (`de`, `en`, `zh-yue` …) |
| `title` | String, **Pflicht** | Artikeltitel wie in der URL, mit Leerzeichen oder Unterstrichen; der erste Buchstabe wird normalisiert |
| `displayTitle` | String, optional | Anzeigetitel, falls abweichend; informativ |
| `revid` | Ganzzahl, optional | Revisions-ID zum Zeitpunkt des Speicherns. **Informativ in 1.0**: WikiNachEpub lädt immer die aktuelle Version. Künftige Versionen können damit Revisionen festhalten. |
| `tables` | String, optional (ab 2.4) | Tabellenmodus nur für diesen Artikel, überschreibt `options.tables`: `keep`, `readable`, `image`, `imageAll`, `remove` (Bedeutung wie in 5.5). Fehlt das Feld, gilt die Buch-Option. Ungültige Werte werden mit Warnung ignoriert. |

Ein Artikel ist eindeutig über `lang` + normalisierten `title`. Doppelte Einträge werden beim Lesen zusammengefasst, ungültige übersprungen (mit Warnung). Weiterleitungen werden beim Laden aufgelöst.

### 5.4 `sources` (optional)
Herkunft der Zusammenstellung, genutzt für automatische Titel und Beschreibung.

| Feld | Werte |
|---|---|
| `type` | `"category"`, `"base"` (Basisartikel/Liste), `"manual"`; unbekannte Werte gelten als `"manual"` |
| `lang` | Sprachcode |
| `label` | Name der Kategorie bzw. des Basisartikels |
| `depth` | optional, Tiefe der Unterkategorien (Ganzzahl ≥ 1) |

### 5.5 `options` (optional)

| Feld | Typ / erlaubte Werte | Standard |
|---|---|---|
| `preset` | `generic`, `kindle`, `kobo`, `tolino`, `xteink` (ab 2.2), `apple`, `desktop` | `generic` |
| `scope` | `article` (nur Artikel), `sources` (mit Einzelnachweisen) | `article` |
| `dropWeblinks` | ab 2.1: Boolean; nur bei `scope: sources` wirksam: reine Weblinks-Abschnitte („Weblinks“, „External links“ …) entfernen, Mischabschnitte wie „Literatur und Weblinks“ bleiben | `false` |
| `keepUi` | Boolean: Bearbeitungs- und Navigationselemente behalten | `false` |
| `linkMode` | `none`, `smart`, `online` | `none` |
| `imageLevel` | Ganzzahl 0–5 | `3` |
| `attribution` | `full`, `end`, `private` | `full` |
| `coverTitle` | Boolean: Buchtitel auf dem Cover | `true` |
| `tables` | ab 1.1: `preset` (wie Preset), `keep` (Original), `readable` (breite Tabellen als Datensätze), `remove` (Datentabellen entfernen); ab 2.4 zusätzlich `image` (breite Tabellen als Bild) und `imageAll` (alle Datentabellen als Bild) | `preset` |

Unbekannte Werte führen zum Standardwert und einer Warnung; unbekannte Felder werden aufbewahrt (Round-Trip).

### 5.6 `metadata` (optional)
- `fields`: `title`, `creator`, `publisher`, `description`, `date` (JJJJ-MM-TT), `identifier` (z. B. `urn:uuid:…`) als Strings, `languages` als **Array** von Sprachcodes.
- `manualFields`: Liste der Feldnamen, die von Hand gesetzt wurden. Nur diese bleiben fest; alle übrigen berechnet WikiNachEpub beim Öffnen automatisch neu (z. B. die Beschreibung aus der Artikelliste). Wer eine Datei per Skript erzeugt und einen Titel vorgeben will, trägt `"title"` hier ein.

### 5.6a `introduction` (optional, ab Format 1.1)

Eigener Einleitungstext, der im E-Book als Seite vor dem ersten Kapitel erscheint.

| Feld | Bedeutung |
|---|---|
| `title` | Überschrift der Seite; leer = „Einleitung“ bzw. „Introduction“ je nach Hauptsprache des Buches |
| `text` | Text in einfacher Auszeichnung (Absätze, `##`/`###`-Überschriften, `-`/`1.`-Listen, `**fett**`, `*kursiv*`); leer = keine Einleitung |
| `author` | Autor der Einleitung; erscheint in den Buch-Metadaten (Rolle „Autor der Einleitung“) und im Quellenanhang |

Alle Felder sind Strings. Fehlt das Objekt, hat das Buch keine Einleitung. Ältere Leser (Format 1.0) ignorieren das Feld und schreiben es unverändert zurück.

### 5.6b `texts` (optional, ab Format 2.1)

Eigene, selbst geschriebene Kapitel, die frei zwischen den Artikeln stehen. Anders als die Einleitung (immer vor dem ersten Kapitel) hat jeder Text eine Position in der Kapitelfolge.

| Feld | Typ | Bedeutung |
|---|---|---|
| `title` | String, optional | Kapitelüberschrift; leer = „Eigener Text“ bzw. „Custom text“ |
| `text` | String, **Pflicht** | Text in derselben einfachen Auszeichnung wie `introduction.text` |
| `author` | String, optional | Autor; erscheint unter der Überschrift, als Mitwirkender in den Buch-Metadaten und im Quellenanhang |
| `position` | Ganzzahl ≥ 0, **Pflicht** | 0-basierte Position in der **Gesamtfolge** aus Artikeln und Texten |

Beim Lesen werden die Texte nach `position` aufsteigend in die Artikelfolge eingefügt. Zu große Positionen bedeuten „am Ende“. Einträge ohne gültigen `text` oder ohne gültige `position` sowie Einträge ohne Titel und Text werden mit Warnung übersprungen. Ein Text mit leerem `text` erscheint nicht im E-Book. Ältere Leser (Format 2.0) ignorieren das Feld; die Artikel bleiben vollständig, die eigenen Texte gehen dort beim erneuten Speichern verloren.

### 5.7 `cover` (optional, `null` = kein Cover)

| Feld | Bedeutung |
|---|---|
| `mode` | ab 2.3: Art des Covers – `article` (Artikelbilder, Standard, wenn das Feld fehlt), `graphic` (Grafik-Cover ohne Bilder) oder `upload` (eigene Bilder). Die Felder der anderen Arten dürfen zusätzlich vorhanden sein; WikiNachEpub merkt sie sich für einen späteren Wechsel. |
| `article` | `{ lang, title }` des Artikels, aus dem die Bilder stammen; `null`, wenn kein Artikel gewählt ist. Bei `mode` = `article` Pflicht. |
| `images` | Bildfolge, Hauptbild zuerst. Jedes Element ist `{ "file": "Dateiname.jpg", "repo": "commons" }` (Dateiname ohne Namensraum wie „Datei:“) oder `{ "url": "…" }` für Bilder ohne Dateinamen. Nicht mehr gefundene Bilder werden übersprungen (Warnung); bei Collagen ergänzt WikiNachEpub fehlende Bilder zufällig aus dem Artikel. Bei `mode` = `article` mindestens ein Element. |
| `design` | Gestaltung für Artikelbilder und eigene Bilder, siehe unten |
| `graphic` | ab 2.3: Gestaltung des Grafik-Covers, siehe unten |
| `texts` | ab 2.3: Covertexte des Grafik-Covers, die von den Metadaten abweichen: `title`, `creator`, `date`, `free` (jeweils String, auch leer). Fehlt ein Feld, gilt der Wert aus den Metadaten (`date`: die ersten vier Ziffern, `free`: leer). |
| `uploads` | ab 2.3: eigene Bilder, Hauptbild zuerst, höchstens 4: `{ "name": "foto.jpg", "data": "data:image/jpeg;base64,…" }`. Erlaubt sind Data-URLs mit `image/jpeg`, `image/png` oder `image/webp`; ungültige Einträge werden mit Warnung übersprungen. WikiNachEpub schreibt verkleinerte JPEGs (längste Seite höchstens 1600 px). Die automatische Sicherung lässt `uploads` weg. |

`design`: `layout` (`classic`, `band`, `frame`, `grid`, `mosaic`, `strips`), `font` (`playfair`, `oswald`, `lobster`, `specialelite`, `system`), `palette` (`night`, `paper`, `ocean`, `forest`, `wine`, `mono`), `titlePos` (`auto`, `top`, `middle`, `bottom`), `titleScale` (Zahl 0,5–1,6), `subtitle` (String; leer = Herausgeber). Unbekannte Werte werden durch Standardwerte ersetzt.

`graphic`: `typo` (`centered`, `initial`, `classicBands`, `swiss`, `framed`), `bg` (`solid`, `linear`, `radial`, `pattern`), `color1`, `color2`, `shapeColor` (Farben als `#rrggbb`), `dir` (Verlaufsursprung: `top`, `bottom`, `left`, `right`, `tl`, `tr`, `bl`, `br`, `center`; `center` nur radial), `pattern` (`stripes`, `dots`, `waves`, `grid`, `diagonal`), `shape` (`none`, `circle`, `rings`, `halfCircle`, `triangles`, `band`, `arcs`, `diagonal`, `blocks`), `textPlace` (`inside`, `outside`), `textPos` (`top`, `middle`, `bottom`), `font` (wie bei `design`), `titleScale` (Zahl 0,5–1,6). Unbekannte Werte werden durch Standardwerte ersetzt, unbekannte Felder beim Speichern beibehalten.

Ältere Programmversionen (Format bis 2.2) kennen nur Artikelbild-Cover: Ein Grafik-Cover oder ein Cover aus eigenen Bildern verwerfen sie mit einer Warnung, der Rest der Datei bleibt lesbar.

### 5.8 `extensions` (optional)
Namensraum für **Zusatzdaten anderer Programme oder künftiger Funktionen**, die WikiNachEpub selbst nicht auswertet:

```json
"extensions": {
  "org.example.leseliste": { "rating": 5, "tags": ["Astronomie"] }
}
```

- **Schlüssel:** umgekehrte Domain (`org.example.tool`) oder ein Präfix `x-`, damit es keine Kollisionen gibt.
- **Werte:** beliebiges JSON.
- **Aufbewahrung:** WikiNachEpub bewahrt das gesamte Objekt unverändert auf.
- **Abgrenzung:** Neue Funktionen von WikiNachEpub selbst kommen als reguläre Felder über eine MINOR-Erhöhung, nicht über `extensions`.

## 6. Verhalten von WikiNachEpub beim Öffnen
1. Prüfen nach Abschnitt 3. Bei Fehlern erscheint eine verständliche Meldung, die Datei wird nicht übernommen.
2. Ist das aktuelle Buch nicht leer, fragt WikiNachEpub nach. Das Öffnen ist **ein Schritt der Änderungshistorie** und lässt sich mit „Rückgängig“ zurücknehmen.
3. Artikel, eigene Texte, Optionen, Quellen und Metadaten werden übernommen, dann die Artikel von Wikipedia geladen.
4. Grafik-Cover und eigene Bilder werden sofort übernommen, Artikelbilder nach dem Laden ihres Artikels über die Dateinamen.
5. Alle Warnungen erscheinen im Meldungsprotokoll.

## 7. Beispiele

### 7.1 Minimal (z. B. von einem Skript erzeugt)
```json
{
  "format": "wikinachepub-project",
  "formatVersion": "2.2",
  "articles": [
    { "lang": "de", "title": "Ceres (Zwergplanet)" },
    { "lang": "de", "title": "Pluto" },
    { "lang": "en", "title": "Eris (dwarf planet)" }
  ]
}
```

### 7.2 Vollständig
```json
{
  "format": "wikinachepub-project",
  "formatVersion": "2.4",
  "generator": { "name": "WikiNachEpub", "version": "2.7.0", "url": "https://github.com/cgdd-code/WikiNachEpub" },
  "createdAt": "2026-11-20T20:10:00Z",
  "modifiedAt": "2026-11-20T21:30:00Z",
  "title": "Zwergplaneten",
  "articles": [
    { "lang": "de", "title": "Zwergplanet", "revid": 251234567 },
    { "lang": "de", "title": "(1) Ceres", "displayTitle": "Ceres", "tables": "imageAll" },
    { "lang": "en", "title": "Pluto", "revid": 1260000000 }
  ],
  "sources": [ { "type": "category", "lang": "de", "label": "Zwergplanet" } ],
  "options": {
    "preset": "kobo", "scope": "sources", "dropWeblinks": true, "keepUi": false, "linkMode": "smart",
    "imageLevel": 2, "attribution": "full", "coverTitle": true, "tables": "readable"
  },
  "metadata": {
    "fields": {
      "title": "Zwergplaneten", "creator": "Wikipedia-Mitwirkende", "publisher": "Wikipedia",
      "languages": ["de", "en"], "description": "Sammlung von 3 Wikipedia-Artikeln …",
      "date": "2026-11-20", "identifier": "urn:uuid:3f1c2d6e-8a51-4c7b-9d0e-2b6f4a1c9e77"
    },
    "manualFields": ["title"]
  },
  "introduction": {
    "title": "Vorwort",
    "text": "## Worum es geht\nDieses Buch stellt die **Zwergplaneten** vor.\n\n- Ceres\n- Pluto",
    "author": "Erika Muster"
  },
  "texts": [
    { "title": "Zwischenruf: Was ist ein Planet?", "text": "Seit 2006 gilt die Definition der **IAU** …", "author": "Erika Muster", "position": 1 }
  ],
  "cover": {
    "article": { "lang": "en", "title": "Pluto" },
    "images": [ { "file": "Pluto in True Color - High-Res.jpg", "repo": "commons" } ],
    "design": { "layout": "classic", "font": "playfair", "palette": "night", "titlePos": "auto", "titleScale": 1, "subtitle": "" }
  },
  "extensions": {}
}
```

### 7.3 Grafik-Cover (ab 2.3)
```json
{
  "format": "wikinachepub-project",
  "formatVersion": "2.3",
  "articles": [ { "lang": "de", "title": "Pluto" } ],
  "cover": {
    "mode": "graphic",
    "article": null,
    "images": [],
    "graphic": {
      "typo": "centered", "bg": "radial", "color1": "#1b2a41", "color2": "#3d5a80", "dir": "tl", "pattern": "stripes",
      "shape": "circle", "shapeColor": "#e0b84f", "textPlace": "inside", "textPos": "middle", "font": "playfair", "titleScale": 1
    },
    "texts": { "creator": "Erika Muster", "free": "Band 1" }
  }
}
```

## 8. Prüfen mit dem JSON-Schema
[`wikinachepub-project.schema.json`](wikinachepub-project.schema.json) (JSON Schema 2020-12) beschreibt Pflichtfelder und Typen. Zusätzliche Eigenschaften sind dort erlaubt, damit neuere Dateien gültig bleiben. Für die Werte ist das Schema bewusst etwas großzügiger als WikiNachEpub selbst; maßgeblich ist das in Abschnitt 3 beschriebene Leseverhalten.

## 9. Versionsgeschichte des Formats

| Format | Programmversion | Änderungen |
|---|---|---|
| 1.0 | 1.6.0 (wiki2epub) | erste Fassung |
| 1.1 | 1.7.0 (wiki2epub) | neues optionales Feld `introduction`; neue Option `tables` |
| 2.0 | 2.0.0 | Umbenennung des Programms in WikiNachEpub: Kennung `wikinachepub-project`, Endung `.wikinachepub.json`. Inhalt wie 1.1; Dateien mit `wiki2epub-project` (1.x) bleiben lesbar. |
| 2.1 | 2.2.0 | neues optionales Feld `texts` (eigene Kapitel mit Position); neue Option `dropWeblinks` |
| 2.2 | 2.5.0 | neuer erlaubter Wert `xteink` für `options.preset` (ältere Versionen verwenden stattdessen `generic` mit Warnung) |
| 2.3 | 2.6.0 | Cover-Arten: neue optionale Felder `cover.mode`, `cover.graphic`, `cover.texts`, `cover.uploads`; `cover.article` darf `null` und `cover.images` leer sein, wenn `mode` nicht `article` ist |
| 2.4 | 2.7.0 | neue erlaubte Werte `image` und `imageAll` für `options.tables` (ältere Versionen verwenden stattdessen `preset` mit Warnung); neues optionales Feld `articles[].tables` (Tabellenmodus je Artikel; ältere Versionen ignorieren es und behalten es beim Speichern) |
