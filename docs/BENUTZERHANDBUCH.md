# WikiNachEpub – Benutzerhandbuch

*English version: [USER_GUIDE.md](USER_GUIDE.md)*

> ⚠️ **Hinweis: Dieses Projekt ist „Vibecode“.** Quellcode, Tests und Dokumentation wurden überwiegend von einer KI (Anthropic Claude) nach den Vorgaben und Rückmeldungen des Projektinhabers erzeugt. Es gibt automatisierte Tests (Unit- und End-to-End-Tests mit einer EPUB-Strukturprüfung; das offizielle EPUBCheck wird vor Releases von Hand ausgeführt), aber **kein unabhängiges menschliches Code-Review und kein Sicherheitsaudit**. Die Nutzung erfolgt auf eigenes Risiko und ohne Gewähr (siehe MIT-Lizenz). Hinweise auf Fehler sind willkommen: https://github.com/cgdd-code/WikiNachEpub

WikiNachEpub macht aus Wikipedia-Artikeln, ganzen Kategorien oder den Links eines Listenartikels ein E-Book im Format **EPUB 3.3**. Die Anwendung läuft vollständig in deinem Browser. Es gibt keinen Server, keine Anmeldung, kein Konto, kein Tracking und keine Installation. Deine Auswahl verlässt den Rechner nur in Form von Anfragen an Wikipedia und Wikimedia Commons. Projekte und die automatische Sicherung bleiben lokal. WikiNachEpub ist **freie Software** unter der MIT-Lizenz: kostenlos, quelloffen, frei nutzbar, veränderbar und weitergebbar. Bitte beachte den **Haftungsausschluss** in Kapitel 14.

---

## 1. Starten

1. Öffne die Datei `WikiNachEpub.html` per Doppelklick in einem aktuellen Browser:
   - Chrome oder Edge ab Version 103
   - Firefox ab Version 113
   - Safari ab Version 16.4
2. Für den Abruf der Artikel und Bilder ist eine Internetverbindung nötig.

Die Datei lässt sich auch über einen lokalen Webserver oder ein Intranet ausliefern. Sie braucht keine weiteren Dateien.

Ohne Download geht es online: <https://cgdd-code.github.io/WikiNachEpub/app/> öffnet dieselbe App direkt im Browser. Auch dort bleiben Auswahl, Projekte und Sicherung lokal auf deinem Rechner.

### Desktop-App für macOS und Windows

WikiNachEpub gibt es auch als eigenständige Anwendung. Die Installer findest du unter **Releases** im GitHub-Repository:
- **macOS:** `WikiNachEpub_<Version>_universal.dmg` für alle Macs (Apple Silicon und Intel). Datei öffnen und **WikiNachEpub** in den Ordner **Programme** ziehen.
- **Windows:** `WikiNachEpub_<Version>_x64_en-US.msi` oder `WikiNachEpub_<Version>_x64-setup.exe`. Der Installer installiert bei Bedarf die von Windows benötigte WebView2-Laufzeit nach.

Die Desktop-App funktioniert wie die HTML-Datei. Beim Export erscheint ein **Speichern-Dialog**, in dem du Ort und Namen der EPUB-Datei wählst.

### Erster Start auf dem Mac: App ist nicht notarisiert

Apple „notarisiert“ (prüft und beglaubigt) Apps nur, wenn der Entwickler am kostenpflichtigen Apple-Developer-Programm teilnimmt (99 US-Dollar pro Jahr). WikiNachEpub ist ein kostenloses Projekt mit offenem Quellcode und deshalb **nicht notarisiert**. macOS blockiert darum den ersten Start mit einer Warnung. Die App ist trotzdem in Ordnung; du musst sie einmalig ausdrücklich freigeben.

**So startest du WikiNachEpub (macOS 15 und neuer):**
1. Öffne die DMG-Datei und ziehe **WikiNachEpub** auf **Programme**. Das Fenster der DMG zeigt diese Schritte ebenfalls.
2. Doppelklicke **WikiNachEpub** im Ordner **Programme**. Es erscheint „‚WikiNachEpub‘ wurde nicht geöffnet – Apple konnte nicht überprüfen …“. Klicke **Fertig**, *nicht* „In den Papierkorb legen“.
3. Öffne **Systemeinstellungen → Datenschutz & Sicherheit** und scrolle ganz nach unten zum Abschnitt **Sicherheit**. Dort steht „WikiNachEpub wurde blockiert, um deinen Mac zu schützen“. Klicke **Dennoch öffnen**.
4. Bestätige mit deinem Passwort oder Touch ID und klicke im nächsten Dialog auf **Öffnen**.

Danach startet die App bei jedem weiteren Mal normal. Unter **macOS 14 und älter** geht es auch kürzer: Rechtsklick (oder Ctrl-Klick) auf die App → **Öffnen** → **Öffnen**.

**Alternative über das Terminal:** Wenn macOS stattdessen meldet, die App sei „beschädigt und kann nicht geöffnet werden“, oder wenn du den Weg über die Systemeinstellungen nicht gehen möchtest, entfernt dieser Befehl die Download-Markierung (Quarantäne) nur von WikiNachEpub:

```
xattr -dr com.apple.quarantine /Applications/WikiNachEpub.app
```

Danach lässt sich die App normal starten.

### Erster Start unter Windows

Auch unter Windows ist die App nicht kostenpflichtig signiert. Beim ersten Start erscheint „Der Computer wurde durch Windows geschützt“. Klicke auf **Weitere Informationen → Trotzdem ausführen**.

## 2. Aufbau der Oberfläche

| Bereich | Inhalt |
|---|---|
| **Kopfzeile** | Voraussichtliche Größe des E-Books (immer sichtbar, Klick springt zum Export), **Rückgängig ↶ / Wiederholen ↷**, Sprachumschalter **DE/EN**, **KI-Zusammenstellung** (Kapitel 13), **Hilfe** und das **Protokoll** mit Zähler für Warnungen und Fehler |
| **Fortschrittsleiste** | Erscheint bei laufenden Vorgängen, z. B. „Lade Artikel 8/25 …“ oder „Skaliere Bild 14/42 …“. Daneben steht der Button **Abbrechen**. |
| **Linke Spalte** | Quellen importieren und gefundene Artikel auswählen |
| **Rechte Spalte** | Buch-Inhalt (mit Einleitung), Zielgerät und Inhaltsoptionen, Cover, Metadaten, Export |
| **Fußzeile** | Version, Link zur Projektseite auf GitHub (https://github.com/cgdd-code/WikiNachEpub), Lizenz und der Vibecode-Hinweis (öffnet diese Hilfe) |

### Rückgängig und Wiederholen

Jede Änderung am Buch lässt sich schrittweise zurücknehmen:
- Artikel hinzufügen oder entfernen, Reihenfolge ändern
- Einstellungen, Cover, Metadaten
- ein geöffnetes Projekt

Dafür gibt es die Buttons **↶** und **↷** in der Kopfzeile oder **Strg/⌘ + Z** bzw. **Strg/⌘ + Umschalt + Z** (auch Strg + Y). Ein Mauszeiger über dem Button verrät, was rückgängig gemacht wird, z. B. „Rückgängig: 12 Artikel entfernt“. Schnell aufeinanderfolgende Änderungen, etwa beim Tippen, zählen als ein Schritt. In Textfeldern wirkt Strg/⌘ + Z wie gewohnt nur auf den Text. Es werden bis zu 100 Schritte gemerkt.

### Sprache der Oberfläche

Mit dem Schalter **DE/EN** in der Kopfzeile wechselst du die Sprache der Oberfläche zwischen Deutsch und Englisch, auch mitten in der Arbeit, ohne dass etwas verloren geht. Die Wahl wird im Browser gespeichert. Beim ersten Start richtet sich die Sprache nach der Browsereinstellung.

Die Oberflächensprache ist unabhängig von der Sprache der Artikel und vom E-Book selbst. Die Texte im E-Book (Inhaltsverzeichnis, Quellenanhang) richten sich nach der ersten Sprache unter **Sprache(n)** in den Metadaten.

### Hilfe

Dieses Handbuch ist in die Anwendung eingebaut und funktioniert auch offline:
- **Hilfe** in der Kopfzeile oder die Taste **F1** öffnet es in der Sprache der Oberfläche.
- Das **?** an jedem Bereich springt direkt zum passenden Kapitel.
- Im Hilfefenster wechselt **English version** zur englischen Fassung.

## 3. Artikel hinzufügen

Wähle oben links die **Sprachversion** (Deutsch, Englisch oder „Andere …“ mit freiem Sprachcode wie `fr`, `es` oder `nl`). Wenn du eine Wikipedia-URL einfügst, erkennt WikiNachEpub die Sprache automatisch. Artikel aus verschiedenen Sprachen kannst du in einem Buch mischen. Intern wird jeder Artikel eindeutig als `sprache:Titel` geführt, `de:Berlin` und `en:Berlin` sind also zwei verschiedene Kapitel.

### 3.1 Kategorie

1. Gib den Kategorienamen ein (z. B. `Kategorie:Zwergplanet` oder nur `Zwergplanet`) oder füge die URL der Kategorieseite ein.
2. Wähle, wie tief **Unterkategorien** einbezogen werden:
   - **0**: nur Artikel direkt in der Kategorie
   - **1**: zusätzlich die Artikel der direkten Unterkategorien
   - **2**: auch die nächste Ebene darunter
3. Klicke **Kategorie laden**.

Bei sehr großen Kategorien fragt WikiNachEpub nach je 5.000 gefundenen Artikeln nach, ob es weiterlesen soll. Ab 250 Artikeln erscheint ein Warnhinweis.

### 3.2 Einzelne Artikel

Im Feld **Artikel suchen** erscheinen beim Tippen passende Titelvorschläge aus der gewählten Sprachversion. Mit ↓/↑ oder der Maus wählst du einen Vorschlag; Enter bzw. Klick übernimmt ihn als neue Zeile in die Liste darunter (Enter ohne Auswahl übernimmt den getippten Titel), Escape schließt die Vorschläge. Auch die Felder für Kategorie und Basisartikel machen Vorschläge.

Alternativ trägst du eine URL oder einen Titel **pro Zeile** ein und klicke **Zum Buch hinzufügen** (Kurzbefehl: Strg/⌘ + Enter). Die Artikel landen direkt im Buch.

- **Weiterleitungen** werden automatisch aufgelöst.
- Nicht gefundene Artikel und **Begriffsklärungsseiten** werden im Protokoll gemeldet.
- Mit `en:Titel` erzwingst du eine bestimmte Sprachversion.

### 3.3 Basisartikel (z. B. Listenartikel)

Gib einen Artikel ein, etwa „Liste der Planeten des Sonnensystems“, und klicke **Verlinkte Artikel laden**. Alle verlinkten Wikipedia-Artikel erscheinen in der Reihenfolge, in der sie im Artikel vorkommen.

- Begriffsklärungsseiten sind dabei bereits abgewählt.
- Mit **Basisartikel selbst ebenfalls aufnehmen** kommt der Listenartikel als erstes Kapitel ins Buch.

### 3.4 Gefundene Artikel auswählen

Die Liste **Gefundene Artikel** zeigt das Ergebnis von Kategorie- und Basisartikel-Import.

- **Filterfeld**: grenzt die Liste ein.
- **Sortierung**: Reihenfolge der Quelle, Titel A–Z oder Länge (größte zuerst). Hinter jedem Artikel steht der Umfang seines Wikitexts; bei Kategorien wird er im Hintergrund nachgeladen.
- **Alle auswählen** und **Abwählen**: wirken auf alle *gefilterten* Einträge.
- **Einzelne Häkchen**: wählen einzelne Artikel an oder ab.
- Bereits enthaltene Artikel sind mit „im Buch“ markiert, Begriffsklärungen mit „BKL“.
- **… Artikel zum Buch hinzufügen** übernimmt die Auswahl.

**Zufallsauswahl bei großen Listen:** Bei mehr als 250 gefundenen Artikeln erscheint ein Warnhinweis mit dem Feld **Zufallsauswahl** und dem Button **Zufällig auswählen**. So funktioniert sie:
- Trage die gewünschte Anzahl ein (Vorgabe 100) und klicke den Button. WikiNachEpub wählt dann so viele Artikel zufällig aus.
- Sie wirkt auf die gefilterte Liste. Begriffsklärungsseiten und Artikel, die schon im Buch sind, bleiben außen vor.
- Ein weiterer Klick würfelt eine neue Auswahl.
- Mit dem Filter kannst du die Zufallsauswahl vorher auf ein Thema eingrenzen.

## 4. Das Buch kuratieren

Unter **Buch-Inhalt** steht das spätere Inhaltsverzeichnis.

- **Reihenfolge ändern:** per Drag & Drop am Griff ⋮⋮, mit den Pfeil-Buttons oder über die **Positionsnummer**: Klicke auf die Nummer vor dem Eintrag, tippe die gewünschte Position ein (z. B. `12`) und drücke Enter. Der Eintrag springt direkt an diese Stelle; Escape bricht ab.
- **Mehrere Einträge gemeinsam bearbeiten:** Mit dem Kästchen am Zeilenanfang wählst du Einträge aus, mit Umschalt-Klick einen ganzen Bereich, mit **Alle** über der Liste alles. Sobald etwas ausgewählt ist, erscheint über der Liste eine Leiste mit:
  - **▲ / ▼:** die Auswahl als Block um einen Platz verschieben,
  - **an Position … Verschieben:** die Auswahl als zusammenhängenden Block ab der angegebenen Position einfügen,
  - **A–Z:** die Auswahl alphabetisch sortieren und als Block ab der Position ihres ersten Eintrags zusammenfassen (Beispiel: Ausgewählt sind die Plätze 3, 7 und 12 – danach stehen die drei sortiert auf den Plätzen 3 bis 5),
  - **Entfernen** und **Auswahl aufheben**.
  
  Auch die Positionsnummer und Drag & Drop wirken auf die ganze Auswahl, wenn der bewegte Eintrag ausgewählt ist. Die Auswahl selbst wird nicht gespeichert.
- **Entfernen:** mit ✕. **A–Z** in der Kopfzeile sortiert das ganze Buch alphabetisch, **Leeren** entfernt alle Einträge.
- **Eigener Text:** fügt ein selbst geschriebenes Kapitel hinzu (Abschnitt 4.2).
- **Status:** „wartet“ und „lädt …“ zeigen den Ladefortschritt. „Fehler“ zeigt beim Überfahren mit der Maus den Grund. **Erneut laden** versucht fehlgeschlagene Artikel noch einmal.
- Neben jedem Artikel steht seine (geschätzte) Größe im E-Book.
- **„breite Tabelle“:** Dieser Hinweis erscheint, wenn ein Kapitel Tabellen mit 5 oder mehr Spalten enthält, die auf E-Readern schwer lesbar sein können. Ein Klick öffnet die Kapitelvorschau; dort lässt sich der Tabellenmodus für dieses Kapitel ändern. Abhilfe schafft z. B. **Lesefreundlich** oder **Als Bild** (Abschnitt 5.7).
- **„Tabellen: …“:** Für dieses Kapitel gilt ein eigener Tabellenmodus (Abschnitt 5.7). Ein Klick öffnet die Vorschau.

Artikel werden im Hintergrund geladen, sobald sie im Buch sind.

**Kapitelvorschau:** Das Auge 👁 neben einem Artikel öffnet eine Vorschau des Kapitels, so wie es mit den aktuellen Einstellungen und dem CSS des gewählten Presets ins E-Book kommt. Mit den Pfeilen (oder ← →) blätterst du durch alle Kapitel. Bilder stammen in der Vorschau direkt von Wikipedia, und Formeln werden als MathML angezeigt; im E-Book sind sie je nach Preset skaliert bzw. Bilder.

**Projekt speichern und öffnen:** Mit **Speichern** und **Öffnen** sicherst du die Zusammenstellung als Projektdatei bzw. lädst sie wieder (siehe Kapitel 12).

### 4.1 Einleitung

Die Einleitung ist ein eigener Text für das Buch, etwa ein Vorwort oder eine kurze Einführung in das Thema. Sie steht im **Buch-Inhalt als erster Eintrag**, vor Kapitel 1:

- Solange es keine Einleitung gibt, steht dort **„+ Einleitung hinzufügen“**.
- Danach zeigt der Eintrag Überschrift, Wortzahl und Autor. **✎** öffnet den Dialog zum Bearbeiten, **👁** die Vorschau. In der Vorschau blätterst du mit den Pfeilen von der Einleitung zu den Kapiteln.
- Der Eintrag lässt sich nicht verschieben: Die Einleitung steht im E-Book immer vor dem ersten Kapitel.

Im Dialog gibt es drei Felder:

- **Überschrift:** Ohne Eingabe heißt die Seite „Einleitung“ (bzw. „Introduction“ bei englischen Büchern).
- **Text:** Die Einleitung erscheint als eigene Seite nach dem Inhaltsverzeichnis und vor dem ersten Kapitel. Bleibt das Feld leer, hat das Buch keine Einleitung.
- **Autor der Einleitung (optional):** Der Name wird in den Buch-Metadaten als erster Autor geführt, mit der Rolle „Autor der Einleitung“, gefolgt von „Wikipedia-Mitwirkende“. E-Reader zeigen dann beide Namen an. Bei den Namensnennungs-Modi mit Quellen erscheint im Anhang „Quellen und Lizenzen“ zusätzlich der Abschnitt „Einleitung“: Er nennt den Autor und weist darauf hin, dass die Einleitung nicht Teil der Wikipedia-Inhalte ist.

Einfache Formatierung ist möglich:

| Eingabe | Ergebnis |
|---|---|
| Leerzeile | neuer Absatz |
| einfacher Zeilenumbruch | Zeilenumbruch im Absatz |
| `## Titel` | Zwischenüberschrift (erscheint im Inhaltsverzeichnis) |
| `### Titel` | kleinere Zwischenüberschrift |
| `- Punkt` oder `* Punkt` | Aufzählung |
| `1. Punkt` | nummerierte Liste |
| `**fett**`, `*kursiv*` | **fett**, *kursiv* |

Andere Zeichen, auch HTML, werden unverändert als Text übernommen. Die Einleitung wird im Projekt gespeichert und kann rückgängig gemacht werden.

### 4.2 Eigene Texte

Zusätzlich zur Einleitung kannst du beliebig viele **eigene Kapitel** schreiben, etwa Zwischenbemerkungen, Überleitungen zwischen Themenblöcken oder ein Nachwort. Anders als die Einleitung lassen sie sich **frei positionieren**.

- **Eigener Text** in der Kopfzeile des Buch-Inhalts legt einen neuen Text am Ende der Liste an und öffnet den Editor. Schließt du ihn, ohne etwas einzugeben, wird der leere Eintrag wieder verworfen.
- Im Buch-Inhalt erscheint der Text als Zeile mit der Kennzeichnung **„Eigener Text“**, Überschrift, Wortzahl und Autor. **✎** öffnet den Editor, **👁** die Vorschau, ✕ entfernt den Text.
- Die Position änderst du wie bei Artikeln: per Drag & Drop, mit den Pfeilen, über die Positionsnummer oder als Teil einer Auswahl. **A–Z** sortiert eigene Texte nach ihrer Überschrift mit ein.

Der Editor hat dieselben Felder und dieselbe Formatierung wie die Einleitung (Abschnitt 4.1):

- **Überschrift:** wird zum Kapiteltitel im Inhaltsverzeichnis; ohne Eingabe heißt das Kapitel „Eigener Text“.
- **Text:** Ein Text mit leerem Textfeld erscheint nicht im E-Book. `##`-Zwischenüberschriften stehen im Inhaltsverzeichnis.
- **Autor (optional):** steht im Kapitel unter der Überschrift und wird in den Buch-Metadaten als Mitwirkender geführt. Bei den Namensnennungs-Modi mit Quellen listet der Anhang „Quellen und Lizenzen“ alle eigenen Texte im Abschnitt „Eigene Texte“ mit dem Hinweis, dass sie nicht Teil der Wikipedia-Inhalte sind.

Eigene Texte werden im Projekt gespeichert (Kapitel 12) und lassen sich wie alle Änderungen rückgängig machen.

## 5. Zielgerät und Inhalt

### 5.1 Ziel-Reader (Preset)

Jedes Preset passt Formeln, Tabellen, Layout und die empfohlene Bildqualität an:

| Preset | Formeln | Tabellen und Layout | Empfohlene Bildstufe |
|---|---|---|---|
| **Generisch** (Standard) | als PNG-Bild | einfache Tabellen, keine Floats, konservatives CSS | 3 |
| **Amazon Kindle** (Send to Kindle) | PNG | wie Generisch, plus Kindle-Cover-Metadaten | 3 |
| **Kobo** | PNG | kompakt, Infoboxen als Block | 2 |
| **Tolino / PocketBook** | PNG | breite Tabellen werden zu lesbaren Datensätzen | 2 |
| **Xteink X3/X4** (kleine Pocket-Reader) | im Fließtext als Text, abgesetzte Formeln als PNG | Tabellen schon ab 4 Spalten als Datensätze, Tabellenschrift etwas größer | 1 |
| **Apple Books** | natives MathML | Infoboxen rechts umflossen, Tabellen wie im Original | 4 |
| **Desktop-Reader** (Calibre, Thorium) | natives MathML | reichhaltiges Layout | 4 |

Wenn du das Preset wechselst, stellt WikiNachEpub die empfohlene Bildqualität ein. Du kannst sie danach frei ändern.

**Xteink X3/X4:** Die Mini-Reader zeigen im Hochformat nur etwa 480 Pixel Breite. Ihre Firmware setzt jedes Bild als eigenen Block, auch die freie CrossPoint-Firmware. Eine Formel als Bild mitten im Satz würde den Absatz deshalb auseinanderreißen. Das Preset schreibt solche Formeln als Text mit Hoch- und Tiefstellungen; Formeln in eigener Zeile bleiben Bilder. Mit CrossPoint-Firmware sollte unter *Reader → Embedded Style* „ON“ eingestellt sein, damit die Formatierung des E-Books gilt. Die Original-Firmware stellt Bilder nicht immer dar; Stufe 0 („Keine Bilder“) ergibt dort das kleinste Buch.

Links im Text, Bearbeitungshinweise und Namensnennung findest du unter **Weitere Optionen**. Der Bereich ist eingeklappt und zeigt die aktuelle Wahl als Kurzfassung. Ein Klick klappt ihn auf, und der Zustand wird gemerkt.

### 5.2 Inhaltsumfang

- **Nur Artikel** (Standard): Entfernt Einzelnachweise, Anmerkungen, Literatur, Weblinks, „Siehe auch“ und alle Fußnotenzeichen.
- **Artikel und Quellen**: Behält Einzelnachweise und Literatur. Die Fußnoten sind im E-Book anklickbar, auch der Rücksprung funktioniert.
  - **Weblinks-Abschnitt entfernen:** Nur bei „Artikel und Quellen“ wählbar. Entfernt ausschließlich den Abschnitt „Weblinks“ (bzw. „External links“, „Liens externes“ usw.). Einzelnachweise, Anmerkungen und Literatur bleiben erhalten, ebenso gemischte Abschnitte wie „Literatur und Weblinks“, damit keine Literaturangaben verloren gehen.

### 5.3 Bearbeitungs- und Navigationshinweise

Normalerweise werden entfernt:
- „[Bearbeiten]“-Links
- Navigationsleisten
- Schwesterprojekt-Boxen
- Wartungs- und Begriffsklärungshinweise
- Normdaten

Dazu zählen auch die Navigationsboxen am Artikelanfang wie „Teil einer Serie über …“ (englisch „Part of a series on …“). Ihre eingeklappten Listen würden im E-Book sonst vollständig aufgeklappt erscheinen.

Wenn du diese Elemente behalten möchtest, aktiviere das Häkchen.

### 5.4 Links im Text

- **Deaktiviert** (Standard): Links werden zu normalem Text.
- **Smart Links**: Nur Links auf Artikel, die *ebenfalls im Buch* sind, bleiben erhalten und springen zum entsprechenden Kapitel. Dabei werden Sprachversion und Weiterleitungen berücksichtigt.
- **Online-Links**: Alle Links bleiben als `https://…wikipedia.org/wiki/…` erhalten.

Fußnoten-Sprungmarken innerhalb eines Kapitels funktionieren in allen drei Modi.

### 5.5 Bildqualität

| Stufe | Name | Max. Breite | JPEG-Qualität |
|---|---|---|---|
| 0 | Keine Bilder | – | – |
| 1 | Minimal (E-Ink) | 400 px | 45 % |
| 2 | Sparsam | 640 px | 60 % |
| 3 | Ausgewogen (Standard) | 900 px | 75 % |
| 4 | Hoch | 1280 px | 85 % |
| 5 | Maximal | 1800 px | 92 % |

So werden die Bilder verarbeitet:
- Kleine Symbole (unter 100 px), Wartungsicons sowie Audio- und Videodateien werden nie übernommen.
- SVG-Grafiken (Karten, Diagramme) werden mit weißem Hintergrund in Rastergrafiken umgewandelt.
- Jedes Bild wird nur **einmal** von Wikimedia geladen. Ein Wechsel der Qualitätsstufe skaliert lokal neu, ohne erneuten Download.
- In Stufe 0 erscheinen Formeln als vereinfachter Text (z. B. *a*² + *b*² = *c*²).

### 5.6 Namensnennung und Lizenzen

Wikipedia-Texte stehen unter **CC BY-SA 4.0**. Wer das E-Book weitergibt, muss die Quellen nennen.

- **Quellen am Buchende + Bildnachweise** (Standard, empfohlen zur Weitergabe): Ein Anhang „Quellen und Lizenzen“ in kleiner Schrift enthält für jeden Artikel einen Permalink auf die verwendete Version, einen Link zur Versionsgeschichte (Autoren) und das Abrufdatum. Für **jedes Bild** kommen Urheber, Lizenz und Dateiseite dazu.
- **Quellen am Buchende**: wie oben, aber ohne Einzelnachweis pro Bild. Es folgt nur ein allgemeiner Hinweis auf die Dateiseiten.
- **Privat**: kein Quellenanhang. Nur für den persönlichen Gebrauch, *nicht* zur Weitergabe.

Hast du eine Einleitung mit Autor geschrieben (Abschnitt 4.1), nennt der Anhang den Autor in einem eigenen Abschnitt „Einleitung“. Im Modus „Privat“ entfällt der Anhang; der Autor bleibt aber in den Buch-Metadaten.

Am Ende jedes E-Books steht der Hinweis **„Erstellt mit WikiNachEpub“**. Er enthält das App-Icon, die genaue Programmversion, das Erstellungsdatum und die Projektseite https://github.com/cgdd-code/WikiNachEpub. Normalerweise ist er der letzte Abschnitt von „Quellen und Lizenzen“. Im Modus „Privat“ bildet er eine eigene kurze Schlussseite. Bei Bildqualität 0 entfällt das Icon, der Text bleibt.

### 5.7 Tabellen

Wikipedia-Tabellen sind oft breit, z. B. Listen mit Bild-, Datums-, Orts- und Beschreibungsspalten. Auf einem 6-Zoll-Reader werden solche Tabellen sehr schmal und schwer lesbar. Unter **Weitere Optionen → Tabellen** wählst du die Darstellung:

| Einstellung | Wirkung |
|---|---|
| **Wie Preset** (Standard) | Das Preset entscheidet: Tolino/PocketBook wandelt breite Tabellen in Datensätze um, Apple und Desktop behalten sie wie im Original, die übrigen zeigen kompakte Tabellen. |
| **Original** | Tabellen bleiben weitgehend wie in Wikipedia. |
| **Lesefreundlich** | Tabellen ab 5 Spalten werden zu Datensätzen untereinander. Die erste Spalte wird zum fett gedruckten Titel, die übrigen Spalten erscheinen als „Spalte: Wert“, Bilder ohne Beschriftung. Mehrzeilige Kopfzeilen werden zusammengefasst (z. B. „COS – Ref.“), über mehrere Zeilen verbundene Zellen werden in jedem Datensatz wiederholt. **Empfohlen für E-Reader.** |
| **Als Bild (breite Tabellen)** | Tabellen ab 5 Spalten (Xteink: ab 4) werden zu Bildern. Sie sehen auf jedem Reader gleich aus und lassen sich dort meist durch Antippen vergrößern. Schmale Tabellen bleiben Text. |
| **Als Bild (alle Tabellen)** | Alle Datentabellen werden zu Bildern. |
| **Entfernen** | Datentabellen werden durch einen kurzen Hinweis „[Tabelle ausgelassen]“ ersetzt. |

Infoboxen sind von dieser Einstellung nie betroffen. Schmale Tabellen mit weniger als 5 Spalten bleiben auch bei „Lesefreundlich“ Tabellen.

**Tabellen als Bild** im Detail:

- Die Tabellenüberschrift steht weiterhin als Text über dem Bild. Lange Tabellen werden auf mehrere Bilder verteilt (je etwa 25 Zeilen), die Kopfzeile steht auf jedem Bild.
- Bilder in den Zellen und Formeln kommen mit ins Tabellenbild. Ihre Bildnachweise stehen wie gewohnt in „Quellen und Lizenzen“.
- Jedes Bild hat einen Alternativtext mit Überschrift, Zeilen- und Spaltenzahl und den Spaltennamen, z. B. für Vorlesefunktionen.
- Der Text in den Bildern ist nicht durchsuchbar und nicht markierbar, Links in der Tabelle entfallen, und die Schriftgröße des Readers wirkt nicht darauf. Sehr breite Tabellen werden auf kleinen Displays klein; dann im Reader hineinzoomen oder „Lesefreundlich“ wählen.
- Die Bildgröße richtet sich nach der Bildqualität (Abschnitt 5.5). Bei Stufe 0 (keine Bilder) oder wenn der Browser die Tabelle nicht als Bild erzeugen kann, erscheinen breite Tabellen als Datensätze; das Protokoll meldet das.

**Je Kapitel abweichend:** Öffne die Kapitelvorschau (👁 oder Klick auf den Hinweis „breite Tabelle“) und wähle oben unter **Tabellen in diesem Kapitel** einen anderen Modus. „Wie im Buch“ übernimmt wieder die Einstellung unter Weitere Optionen. Die Vorschau zeigt das Ergebnis sofort, auch die Tabellenbilder. Kapitel mit eigenem Modus tragen im Buch-Inhalt den Hinweis „Tabellen: …“. Die Auswahl lässt sich rückgängig machen und wird in der Projektdatei gespeichert.

## 6. Cover

Wähle oben im Bereich **Cover** zuerst die Art des Covers:

| Art | Grundlage |
|---|---|
| **Artikelbilder** | Bilder eines Artikels aus deinem Buch (6.1) |
| **Grafik** | kein Bild: Farben, Verläufe, Muster und Formen mit den Texten aus den Metadaten (6.2) |
| **Eigene Bilder** | bis zu vier Bilder von deinem Rechner (6.3) |

Beim Wechseln der Art geht nichts verloren: Wechselst du zurück, ist dein vorheriger Entwurf noch da. Ins Buch kommt das Cover der gerade gewählten Art.

Für alle Arten gilt:

- **Würfeln** kombiniert die Gestaltung zufällig neu. Du kannst so lange würfeln, bis dir ein Entwurf gefällt, und ihn dann über die Auswahlfelder feinjustieren.
- **Buchtitel auf dem Cover einblenden** schaltet die Texte auf dem Cover ein oder aus.
- **Cover entfernen** erstellt das Buch ohne Cover.
- **Vor dem Export nachfragen, wenn kein Cover gewählt ist:** Ist kein Cover gewählt, fragt WikiNachEpub beim Export nach, ob das Buch wirklich ohne Cover entstehen soll. **Cover wählen** führt zurück zum Cover-Bereich, **Ohne Cover erstellen** exportiert. Mit **Nicht mehr nachfragen** im Dialog entfällt die Frage künftig; mit diesem Ankreuzfeld schaltest du sie wieder ein. Die Einstellung gilt für diesen Browser bzw. die Desktop-App. Als „kein Cover“ zählt auch die Art **Eigene Bilder**, solange noch kein Bild gewählt ist.

### 6.1 Artikelbilder

1. Wähle unter **Bilder aus Artikel wählen** einen Artikel aus deinem Buch. Seine Bilder erscheinen als Raster.
2. Klicke ein Bild an. Es wird zum Hauptbild. Die Vorschau zeigt das fertige Cover im Format 2:3.
3. Gestalte das Cover im **Cover-Editor**:
   - **Layout:**
     - **Vollbild**, **Titelleiste**, **Gerahmt**: mit einem Bild
     - **Collage 2 × 2**, **Mosaik 1 + 2**, **Streifen**: mit drei bis vier Bildern des Artikels
   - **Schrift:** Playfair (Antiqua), Oswald (schmal, Versalien), Lobster (Schreibschrift), Special Elite (Schreibmaschine) oder System (Grotesk). Die Schriften sind eingebettet und sehen auf jedem Gerät gleich aus.
   - **Farben:** Nacht, Papier, Ozean, Wald, Bordeaux oder Schwarzweiß.
4. **Text auf dem Cover:**
   - **Untertitel**: leer bedeutet den Herausgeber, also „Wikipedia“.
   - **Titelgröße**: 60–140 %.
   - **Titelposition**: Automatisch, Oben, Mitte oder Unten. Bei Collagen wandert die Titelleiste nach oben oder unten.
5. **Würfeln** kombiniert Layout, Schrift, Farben, Titelposition und die Bildauswahl zufällig neu; Untertitel und Titelgröße bleiben.

Alle für das Cover verwendeten Bilder werden im Anhang „Quellen und Lizenzen“ mit Urheber und Lizenz genannt.

### 6.2 Grafik-Cover

Ein Grafik-Cover braucht kein Bild. Es entsteht sofort, wenn du die Art **Grafik** wählst.

- **Gestaltung:**
  - **Zentriert**: Texte mittig gesetzt
  - **Initiale**: der erste Buchstabe des Titels groß in der Formfarbe, gegenüber den Texten (bei Textposition Mitte blass dahinter); die Form entfällt hier
  - **Taschenbuch-Bänder**: farbige Bänder oben und unten, Titel im hellen Mittelfeld; die Form entfällt hier
  - **Schweizer Raster**: linksbündig mit kräftigem Balken und feinen Rasterlinien
  - **Doppelrahmen**: zwei Rahmenlinien um das Cover
- **Schrift:** dieselben fünf Schriften wie bei den Artikelbildern.
- **Hintergrund:**
  - **Einfarbig**: Farbe 1
  - **Verlauf (linear)**: von Farbe 2 zu Farbe 1; **Verlauf von** wählt die Seite (oben, unten, links, rechts) oder eine Ecke
  - **Verlauf (radial)**: kreisförmig aus einer Seite, einer Ecke oder der Mitte
  - **Muster**: dezente Streifen, Punkte, Wellen, ein Raster oder eine Schraffur in Farbe 2 auf Farbe 1
- **Form** und **Formfarbe:** Keine, Kreis, Ringe, Halbkreis, Dreiecke, Band, Bögen, Schräge oder Blöcke.
- **Text:** **in der Form** setzt die Texte in die Form, **neben der Form** in die freie Fläche daneben.
- **Textposition:** Oben, Mitte oder Unten.
- **Titelgröße:** 60–140 %.

**Covertexte:** Die Felder **Titel**, **Autor/Ersteller** und **Jahr/Datum** sind aus den Metadaten (Kapitel 7) vorbelegt. Das Jahr sind die ersten vier Ziffern des Datums. Änderst du ein Feld, gilt die Änderung nur für das Cover; die Metadaten des E-Books bleiben unverändert. Die Schaltfläche **↺** neben dem Feld übernimmt wieder den Wert aus den Metadaten. Im **Freitext** kannst du z. B. eine Reihe, eine Widmung oder ein Motto ergänzen. Ein leeres Feld erscheint nicht auf dem Cover.

**Lesbarkeit:** Die Schriftfarbe (hell oder dunkel) wählt WikiNachEpub automatisch nach dem besten Kontrast. Reicht der Kontrast trotzdem nicht, legt es eine halbtransparente Fläche unter die Texte.

**Würfeln** wählt Gestaltung, Hintergrund, Muster bzw. Verlaufsrichtung, Form, Textlage, Schrift und Farben neu. Die Farben folgen einer Harmonieregel: komplementär, analog, triadisch, geteilt komplementär oder Ton in Ton. Jeder Wurf erreicht an der Textstelle mindestens das Kontrastverhältnis 4,5 : 1 (WCAG AA). Covertexte und Titelgröße bleiben erhalten.

### 6.3 Eigene Bilder

1. Wähle die Art **Eigene Bilder** und klicke auf **Bilder wählen …**. Du kannst bis zu vier Bilder (JPEG, PNG, WebP oder GIF) auswählen, auch in mehreren Schritten.
2. WikiNachEpub verkleinert jedes Bild auf höchstens 1600 Pixel an der längsten Seite. Es bleibt auf deinem Rechner und wird nirgends hochgeladen.
3. Das erste Bild ist das Hauptbild. Ein Klick auf eine Miniatur macht dieses Bild zum Hauptbild. **×** entfernt es.
4. Layout, Schrift, Farben und Text gestaltest du wie bei den Artikelbildern (6.1). Collagen verwenden alle eigenen Bilder.
5. **Würfeln** wählt Layout, Schrift, Farben und Titelposition neu und mischt die Reihenfolge der Bilder.

Du brauchst die Rechte an den Bildern. Eigene Bilder erscheinen nicht im Anhang „Quellen und Lizenzen“. Die Projektdatei enthält die verkleinerten Bilder (Kapitel 12), die automatische Sicherung im Browser nicht.

## 7. Metadaten

Der Bereich ist eingeklappt und zeigt Titel und Sprachen als Kurzfassung. Alle Felder sind automatisch vorbelegt und frei editierbar:

| Feld | Automatische Vorbelegung |
|---|---|
| Buchtitel | Kategoriename, Basisartikel oder Titel des ersten Artikels |
| Autor | „Wikipedia-Mitwirkende“ |
| Herausgeber | „Wikipedia“ |
| Sprache(n) | ISO-Codes aller enthaltenen Artikel; der erste Code ist die Hauptsprache des Buches |
| Beschreibung | Zusammenfassung der Quellen und der ersten Artikeltitel |
| Datum | heute |
| Identifier | zufällige UUID (mit ↻ neu erzeugen) |

Felder, die du von Hand änderst, werden nicht mehr automatisch überschrieben. **Automatisch** stellt die Vorbelegung wieder her.

Zusätzlich schreibt WikiNachEpub zwei Metadaten-Felder automatisch und ohne Eingabe:
- **Mitwirkender** mit der Rolle „Buchhersteller“: „WikiNachEpub 2.0.0 – https://github.com/cgdd-code/WikiNachEpub“
- **Generator**: Programmversion und Projektseite

Calibre zeigt den Mitwirkenden an; die meisten E-Reader werten diese Felder nur intern aus.

## 8. Größe und Export

### 8.1 Größenanzeige

Die Größe wird in der Kopfzeile und im Export-Bereich angezeigt.

- **Schätzung** (gelb), angezeigt als **Spanne** wie „≈ 8,1–10,4 MB“: WikiNachEpub schätzt aus bereinigter Textgröße und den Maßen der Bilder. Die Schätzung kalibriert sich laufend an bereits berechneten Kapiteln und skalierten Bildern; in Tests lag die tatsächliche Größe immer innerhalb der Spanne.
- **Berechnet** (grün): Mit jedem geladenen Artikel wird der Textanteil exakt berechnet (komprimiertes Kapitel). **Exakte Größe berechnen** lädt und skaliert alle Bilder vorab und macht damit auch den Bildanteil exakt. Nur die Verwaltungsdateien bleiben geschätzt, die Abweichung liegt unter 1 %.

Ab **500 MB** erscheint eine deutliche Warnung. Viele Reader und Übertragungsdienste können so große Dateien nicht verarbeiten. Es gibt aber keine harte Grenze.

Ist das Buch nicht leer, schwebt unten eine **Exportleiste** mit Größe und Export-Button. Sie verschwindet, sobald der Export-Bereich sichtbar ist.

### 8.2 EPUB erstellen

**EPUB erstellen & herunterladen** baut das E-Book und speichert es unter dem Buchtitel, z. B. `Zwergplanet.epub`.

- Einzelne nicht ladbare Bilder werden übersprungen und protokolliert. Der Export bricht deswegen nie ab.
- Ist kein Cover gewählt, fragt WikiNachEpub vorher nach (abschaltbar, siehe Kapitel 6).
- Mit **Abbrechen** stoppst du jeden laufenden Vorgang.

## 9. Protokoll

Das Protokoll (Kopfzeile, rechts) listet verständlich auf:
- Weiterleitungen
- nicht gefundene Artikel
- Begriffsklärungsseiten
- übersprungene Bilder
- Server-Wartezeiten
- Ergebnisse

Du kannst nach Warnungen und Fehlern filtern.

## 10. Rücksicht auf Wikipedia

WikiNachEpub stellt höchstens zwei Anfragen gleichzeitig, mit kurzen Pausen dazwischen. Wenn die Wikimedia-Server ausgelastet sind (HTTP 429/503), wartet es automatisch und versucht es erneut. Bitte stelle trotzdem keine unnötig riesigen Bücher zusammen.

## 11. Tipps und Fehlerbehebung

| Problem | Lösung |
|---|---|
| „Ungültiger Sprachcode“ | Bei „Andere …“ einen Wikipedia-Code wie `fr` oder `zh-yue` eingeben |
| Kategorie nicht gefunden | Name prüfen. Der Kategoriename muss zur gewählten Sprache passen, am einfachsten die URL einfügen. |
| Formeln erscheinen als Text | Der Browser kann Formeln nicht als Bild rendern (meldet das Protokoll). Firefox oder Chrome verwenden oder das Preset „Apple Books“/„Desktop“ (MathML) wählen. |
| E-Book zu groß | Bildqualität senken (Stufe 1–2 genügt für E-Ink) oder Artikel entfernen |
| Kindle | Die Datei über „Send to Kindle“ (App oder Web) übertragen. Amazon konvertiert EPUB automatisch. |
| Desktop-App startet nicht (macOS, „nicht geöffnet“) | **Systemeinstellungen → Datenschutz & Sicherheit → Dennoch öffnen** (siehe Kapitel 1) |
| macOS meldet „beschädigt“ | Im Terminal `xattr -dr com.apple.quarantine /Applications/WikiNachEpub.app` ausführen (siehe Kapitel 1) |
| Desktop-App: Warnung unter Windows | **Weitere Informationen → Trotzdem ausführen** (siehe Kapitel 1) |

## 12. Projekte speichern, öffnen und austauschen

Eine **Projektdatei** (`….wikinachepub.json`) enthält deine Zusammenstellung:
- die Artikel in ihrer Reihenfolge
- die Einleitung und deine eigenen Texte samt Position
- die Einstellungen (Preset, Umfang, Links, Bildqualität, Namensnennung)
- das Cover samt Gestaltung und Covertexten
- die Metadaten

Artikeltexte und Wikipedia-Bilder enthält sie nicht. Sie ist deshalb klein, lässt sich gut **weitergeben** und lädt beim Öffnen immer den aktuellen Stand von Wikipedia.

- **Speichern** (Bereich Buch-Inhalt): speichert die Projektdatei. In der Desktop-App wählst du den Speicherort im Dialog.
- **Öffnen**: lädt eine Projektdatei. Ist dein Buch nicht leer, fragt WikiNachEpub nach; das Öffnen lässt sich mit **Rückgängig** zurücknehmen. Die Artikel werden danach von Wikipedia geladen und das Cover über die Dateinamen der Bilder wiederhergestellt. Grafik-Cover erscheinen sofort.
- **Eigene Cover-Bilder** (Kapitel 6.3) sind verkleinert in der Projektdatei enthalten. Die Datei wird dadurch je Bild einige hundert Kilobyte größer.
- **Automatisches Sichern:** WikiNachEpub merkt sich die aktuelle Zusammenstellung im Browser bzw. in der App. Beim nächsten Start erscheint der Hinweis „Letzte Sitzung vom …“ mit **Wiederherstellen** oder **Verwerfen**. Eigene Cover-Bilder sind darin nicht enthalten; nach dem Wiederherstellen wählst du sie erneut.
- **Ältere und neuere Versionen:**
  - Projektdateien neuerer WikiNachEpub-Versionen mit derselben Hauptversion des Formats lassen sich öffnen. Unbekannte Angaben werden ignoriert, aber beim Speichern beibehalten.
  - Ungültige Einträge werden übersprungen und im Protokoll gemeldet.
- **Für Fortgeschrittene:** Das Format ist offen dokumentiert, siehe `docs/PROJECT_FORMAT.md` im Projekt. So lassen sich Projektdateien z. B. mit einem Skript erzeugen. Eine Minimaldatei braucht nur `format`, `formatVersion` und eine Artikelliste.

## 13. KI-Zusammenstellung

Mit **KI-Zusammenstellung** (Zauberstab in der Kopfzeile) lässt du dir ein Buch von einem KI-Assistenten deiner Wahl zusammenstellen, z. B. ChatGPT, Claude, Gemini oder Le Chat. WikiNachEpub selbst ruft dabei keine KI auf: Es erzeugt einen ausgefeilten **Prompt**, den du in die KI kopierst. Die KI antwortet mit einer Projektdatei (JSON), die du wieder in WikiNachEpub importierst.

Es gibt sieben Vorlagen:

| Vorlage | Angaben |
|---|---|
| **Reiseführer** | Reiseziel, Artikelzahl, besondere Interessen (z. B. Architektur, Kulinarik), Art der Reise, Gliederung (nach Themen, nach Orten oder als Route) |
| **Themenheft** | Thema, Artikelzahl, Zielgruppe (Einsteiger, Laien, Vorwissen), besondere Aspekte, was nicht hinein soll |
| **Persönlichkeiten** | Personenkreis (z. B. „Physikerinnen des 20. Jahrhunderts“), Zeitraum, Auswahl (bekannte Namen, gemischt oder vergessene Köpfe), Kontextartikel ja/nein, Artikelzahl. Die Personen werden nach Geburtsjahr geordnet. |
| **Begleitbuch zu einem Werk** | Werk (z. B. ein Roman, Film oder eine Serie), Art des Werks, Schwerpunkt (historischer Hintergrund, reale Schauplätze, Entstehung und Wirkung), Artikelzahl |
| **Lernbuch** | Fach und Thema, Niveau (Mittelstufe bis Studium oder Selbststudium), Lernziele bzw. Prüfungsthemen (eines pro Zeile), Artikelzahl. Die Artikel bauen wie ein Lehrgang aufeinander auf. |
| **Zeitreise** | Zeitraum, Ort oder Region (z. B. „die 1920er Jahre“ in „Berlin“), Schwerpunkte, Artikelzahl |
| **Geburtstags- oder Jubiläumsbuch** | Datum, Anlass, für wen (Name), besonderer Fokus, Region, Artikelzahl. Die KI sucht den Jahres- und Kalendertag-Artikel, Ereignisse, Kultur und Erfindungen des Jahres und Persönlichkeiten, die am selben Tag geboren sind. |

Ein Assistent führt in fünf Schritten durch den Ablauf:

1. **Vorlage:** Wähle eine der Vorlagen aus der Tabelle oben.
2. **Angaben:** Fülle die Felder der Vorlage aus. Pflichtfelder sind mit * markiert. WikiNachEpub merkt sich deine Eingaben je Vorlage.
3. **Optionen:**
   - **Wikipedia-Sprachversion**, aus der die KI die Artikel wählen soll (vorbelegt mit der Sprache der Oberfläche; eine selbst eingetragene Sprache wie `fr` merkt sich WikiNachEpub).
   - **Vorwort von der KI schreiben lassen:** Die KI schreibt eine kurze Einleitung.
   - **Formatdefinition in den Prompt einbetten** (empfohlen): Der Prompt enthält dann eine kompakte Beschreibung des Projektformats samt Beispiel. Ohne Haken steht nur ein Link darauf im Prompt. Das genügt nur KIs, die Webseiten lesen können.
4. **Prompt:** Der Prompt erscheint in der Sprache der Oberfläche (Deutsch oder Englisch). Du kannst ihn hier noch verfeinern. **Kopieren** legt ihn in die Zwischenablage. **Neu erzeugen** baut ihn aus deinen Angaben neu auf; eigene Änderungen gehen dabei verloren.
5. **Antwort importieren:** Füge die Antwort der KI ein, gern komplett mit Begleittext. WikiNachEpub sucht das JSON heraus (auch aus einem Codeblock) und lädt es wie **Öffnen** (Kapitel 12): Ist dein Buch nicht leer, fragt WikiNachEpub nach, und der Import lässt sich mit **Rückgängig** zurücknehmen. Alternativ speicherst du die Antwort als `.json`-Datei und öffnest sie im Buch-Inhalt.

**Was der Prompt von der KI verlangt:** nur existierende Artikel mit exaktem Titel, keine Begriffsklärungs-, Kategorie- oder Portalseiten, keine Dubletten, ausführliche Artikel statt Stubs, eine sinnvolle Kapitelreihenfolge und genau einen JSON-Block. KIs mit Websuche sollen jeden Artikel kurz öffnen und prüfen. Titel, die die KI nicht prüfen konnte, trägt sie in `extensions` → `x-ai` → `unverified` ein; WikiNachEpub zeigt sie nach dem Import als Warnung im Protokoll.

**Bitte beachten:**
- **Ergebnis prüfen.** KIs irren sich. Artikel, die es nicht gibt, meldet das Protokoll nach dem Laden als Fehler. Prüfe die Auswahl und ein von der KI geschriebenes Vorwort vor dem Export.
- **Datenschutz.** Alles, was du im Assistenten eingibst (z. B. ein Name beim Jubiläumsbuch), wird Teil des Prompts und geht an den KI-Anbieter, bei dem du ihn einfügst. Es gelten dessen Bedingungen.
- Eine direkte Anbindung an KI-Dienste per API-Schlüssel ist für eine spätere Version geplant.

## 14. Haftungsausschluss

WikiNachEpub wird unentgeltlich und **„wie besehen“ („as is“)** zur Verfügung gestellt, ohne jede ausdrückliche oder stillschweigende Gewährleistung. Das gilt insbesondere für Fehlerfreiheit, Vollständigkeit, Verfügbarkeit, die Eignung für einen bestimmten Zweck sowie für die Richtigkeit, Vollständigkeit und Aktualität der von Wikipedia abgerufenen Inhalte.

- **Nutzung auf eigenes Risiko.** Die Nutzung der Software und der damit erzeugten Dateien erfolgt auf eigene Verantwortung. Sichere wichtige Daten vor der Nutzung.
- **Keine Haftung.** Soweit gesetzlich zulässig, ist jede Haftung der Urheber und Mitwirkenden für Schäden jeglicher Art ausgeschlossen, die aus der Nutzung oder Nichtnutzbarkeit der Software entstehen. Das umfasst insbesondere Datenverlust, fehlerhafte oder unvollständige E-Books, Schäden an Geräten oder Programmen, entgangenen Gewinn und Folgeschäden.
- **Unberührt bleibt** die Haftung, die gesetzlich nicht ausgeschlossen werden kann. Dazu gehören Vorsatz und grobe Fahrlässigkeit, die Verletzung von Leben, Körper oder Gesundheit sowie eine zwingende Haftung nach dem Produkthaftungsgesetz.
- **Inhalte und Rechte Dritter.** Die Inhalte stammen von Wikipedia und Wikimedia Commons und unterliegen deren Lizenzen (Texte: CC BY-SA 4.0; Bilder: jeweilige Lizenz der Datei). Für die Einhaltung dieser Lizenzen ist verantwortlich, wer erzeugte E-Books nutzt oder weitergibt. Das gilt besonders für die Namensnennung, wenn die Option „Privat“ gewählt wurde. Ebenso gelten die Nutzungsbedingungen der Wikimedia Foundation.
- **Kein Zusammenhang mit Wikipedia.** WikiNachEpub ist ein unabhängiges Projekt und steht in keiner Verbindung zur Wikimedia Foundation. „Wikipedia“ ist eine Marke der Wikimedia Foundation.
- Maßgeblich ist der Lizenztext in [LICENSE](https://github.com/cgdd-code/WikiNachEpub/blob/main/LICENSE). Dieser Haftungsausschluss erläutert und ergänzt ihn. Sollte eine Bestimmung unwirksam sein, bleiben die übrigen wirksam.
