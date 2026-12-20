// Unit-Tests für die DOM-freien Module (läuft mit macOS `jsc` nach jsc_shim.js + App-Skript).
// Gibt am Ende eine Test-EPUB als Base64 zwischen Markern aus, die anschließend
// von tests/validate_epub.py strukturell geprüft wird.
'use strict';
(function () {
  const { Util, WikiUrl, crc32, ZipPackager, EpubBuilder, EpubCss, Attribution, READER_PRESETS, BOOK_TEXTS, Planner } = W2E;
  let passed = 0;
  let failed = 0;
  function eq(actual, expected, name) {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a === e) { passed++; } else { failed++; print(`FAIL ${name}\n  erwartet: ${e}\n  erhalten: ${a}`); }
  }
  function ok(cond, name) { eq(!!cond, true, name); }

  // --- Util
  eq(Util.normalizeTitle('satz_des_Pythagoras'), 'Satz des Pythagoras', 'normalizeTitle underscores+case');
  eq(Util.normalizeTitle('  Berlin%20Mitte '), 'Berlin Mitte', 'normalizeTitle percent');
  eq(Util.normalizeTitle('ä'), 'Ä', 'normalizeTitle umlaut');
  eq(Util.articleKey('en', 'berlin'), 'en:Berlin', 'articleKey');
  eq(Util.escapeXml('a<b>&"\'\u0001'), 'a&lt;b&gt;&amp;&quot;&apos;', 'escapeXml + control chars');
  eq(Util.cleanXmlText('x\uD800y'), 'xy', 'lone surrogate removed');
  eq(Util.cleanXmlText('😀'), '😀', 'surrogate pair kept');
  eq(Util.utf8Length('aä€😀'), 1 + 2 + 3 + 4, 'utf8Length');
  eq(Util.utf8('aä€😀').length, 10, 'utf8 encode length');
  eq(Util.encodeTitle('Satz des Pythagoras (Mathematik)'), 'Satz_des_Pythagoras_(Mathematik)', 'encodeTitle');
  eq(Util.slugify('Planeten & Monde: Übersicht'), 'Planeten-Monde-Ubersicht', 'slugify');
  eq(Util.isValidLang('zh-yue'), true, 'lang zh-yue');
  eq(Util.isValidLang('DE'), false, 'lang uppercase invalid');
  eq(Util.stripHtml('<span class="mw-page-title-main">Satz &amp; Co</span>'), 'Satz & Co', 'stripHtml');
  eq(Util.stripHtml('<p><style data-mw-deduplicate="TemplateStyles:r1">.mw-parser-output .citation q{quotes:"\\""}\n@media screen{.a>b{color:red}}</style><cite class="citation">Atari Inc. (1981). <a href="#">"Asteroids Deluxe"</a>.</cite></p>'),
    'Atari Inc. (1981). "Asteroids Deluxe".', 'stripHtml: TemplateStyles ohne CSS-Text');
  eq(Util.stripHtml('A<!-- <b>x</b> -->B<STYLE>p{}</STYLE>C<style>q{}</style>D'), 'ABCD', 'stripHtml: Kommentar und mehrere style-Elemente');
  eq(Util.stripHtml('&lt;style&gt; (HTML)'), '<style> (HTML)', 'stripHtml: maskiertes Tag bleibt Text');
  eq(Util.chunkTitles(Array.from({ length: 120 }, (_, i) => 'T' + i)).map((c) => c.length), [50, 50, 20], 'chunkTitles count');
  ok(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(Util.uuid()), 'uuid v4');

  // --- I18n: beide Sprachen mit identischen Schlüsseln und Platzhaltern
  const { UI_TEXTS, I18n } = W2E;
  const keysDe = Object.keys(UI_TEXTS.de).sort();
  const keysEn = Object.keys(UI_TEXTS.en).sort();
  eq(keysDe.filter((k) => !UI_TEXTS.en[k]), [], 'i18n: keine fehlenden EN-Schlüssel');
  eq(keysEn.filter((k) => !UI_TEXTS.de[k]), [], 'i18n: keine fehlenden DE-Schlüssel');
  const ph = (v) => (typeof v === 'string' ? (v.match(/\{\w+\}/g) || []).sort().join(',') : 'fn');
  eq(keysDe.filter((k) => typeof UI_TEXTS.de[k] === 'string' && typeof UI_TEXTS.en[k] === 'string' && ph(UI_TEXTS.de[k]) !== ph(UI_TEXTS.en[k])), [], 'i18n: gleiche Platzhalter (Text-Einträge)');
  for (const id of Object.keys(READER_PRESETS)) ok(UI_TEXTS.en[`preset.${id}.label`] && UI_TEXTS.de[`preset.${id}.desc`], `i18n: preset ${id}`);
  for (let l = 0; l <= 5; l++) ok(UI_TEXTS.en[`quality.${l}.name`] && UI_TEXTS.de[`quality.${l}.name`], `i18n: quality ${l}`);
  I18n.setLang('en', false);
  eq(W2E.t('log.categoryFound', { n: 3, label: 'X', lang: 'en', cats: 1 }), '3 articles found in “X” (en) – 1 category(ies) searched.', 'i18n: en interpolation');
  eq(W2E.t('book.count', { n: 1 }), '(1 chapter)', 'i18n: en plural fn');
  eq(Util.formatBytes(1536), '1.5 KB', 'i18n: en number format');
  I18n.setLang('de', false);
  eq(W2E.t('book.count', { n: 2 }), '(2 Kapitel)', 'i18n: de fn');
  eq(W2E.t('unbekannter.schluessel'), 'unbekannter.schluessel', 'i18n: fallback key');
  eq([W2E.t('book.wideTables', { n: 1 }), W2E.t('book.wideTables', { n: 3 })], ['breite Tabelle', '3 breite Tabellen'], 'i18n: Singular/Plural breite Tabelle (de)');

  // --- Zufallsauswahl (Store.randomSelect)
  const st = new W2E.Store();
  const cand = Array.from({ length: 400 }, (_, i) => ({ key: 'de:A' + i, lang: 'de', title: 'A' + i, selected: true, disambiguation: i % 50 === 0 }));
  st.setCandidates({ type: 'category', lang: 'de', label: 'X' }, cand);
  let rs = st.randomSelect(100);
  eq(rs.picked, 100, 'random: 100 gewählt');
  eq(cand.filter((c) => c.selected).length, 100, 'random: genau 100 selektiert');
  ok(!cand.some((c) => c.selected && c.disambiguation), 'random: keine Begriffsklärungen');
  const first = cand.filter((c) => c.selected).map((c) => c.key).join();
  rs = st.randomSelect(100);
  ok(cand.filter((c) => c.selected).map((c) => c.key).join() !== first && rs.from === 392, 'random: erneutes Würfeln aus allen Gefilterten');
  st.setCandidateFilter('A1');
  st.randomSelect(5);
  eq(cand.filter((c) => c.selected && c.title.includes('A1')).length, 5, 'random: wirkt auf Gefilterte');

  // --- Sortierung und nachgeladene Längen (1.5)
  const st3 = new W2E.Store();
  const c3 = [{ key: 'de:Beta', lang: 'de', title: 'Beta', selected: true }, { key: 'de:Alpha', lang: 'de', title: 'Alpha', selected: true, length: 500 }, { key: 'de:Gamma', lang: 'de', title: 'Gamma', selected: true, length: 9000 }];
  st3.setCandidates({ type: 'category', lang: 'de', label: 'X' }, c3);
  st3.setCandidateSort('title');
  eq(st3.filteredCandidates().map((c) => c.title), ['Alpha', 'Beta', 'Gamma'], 'sort: Titel');
  st3.setCandidateLengths(new Map([['Beta', 3000]]));
  st3.setCandidateSort('length');
  eq(st3.filteredCandidates().map((c) => c.title), ['Gamma', 'Beta', 'Alpha'], 'sort: Länge (nachgeladen)');
  eq(c3.map((c) => c.title), ['Beta', 'Alpha', 'Gamma'], 'sort: Originalreihenfolge bleibt');
  st3.setCandidates({ type: 'category', lang: 'de', label: 'Y' }, []);
  eq(st3.candidates.sort, 'length', 'sort: bleibt bei neuer Quelle');
  // --- Bildschätzung aus Bildmaßen
  const est = W2E.SizeEstimator.estimateRef({ kind: 'image', fileW: 4000, fileH: 3000, isSvg: false }, 3);
  ok(est > 40000 && est < 160000, 'estimateRef: 900 px JPEG plausibel (' + Math.round(est) + ')');
  ok(W2E.SizeEstimator.estimateRef({ kind: 'image', fileW: 4000, fileH: 3000 }, 1) < est, 'estimateRef: Stufe 1 kleiner');

  // --- Cover-Design (DOM-frei)
  const { CoverDesign } = W2E;
  ok(CoverDesign.FONTS.filter((f) => f.family).length >= 4, 'cover: mind. 4 eingebettete Schriften');
  ok(CoverDesign.LAYOUTS.some((l) => l.images >= 3), 'cover: Collage-Layouts');
  const pool = Array.from({ length: 6 }, (_, i) => ({ id: 'r' + i }));
  const picked = CoverDesign.pickRefs(pool[2], pool);
  eq([picked.length, picked[0].id, new Set(picked.map((r) => r.id)).size], [4, 'r2', 4], 'cover: pickRefs');
  const d0 = { layout: 'classic', font: 'playfair', palette: 'night' };
  let differs = true;
  for (let i = 0; i < 30; i++) { const d = CoverDesign.roll(d0); if (d.layout === d0.layout && d.font === d0.font) differs = false; }
  ok(differs, 'cover: Würfeln ändert Layout oder Schrift');
  ok(Array.from({ length: 40 }, () => CoverDesign.roll(d0).titlePos).every((p) => CoverDesign.POSITIONS.includes(p)), 'cover: Würfeln setzt Titelposition');
  eq([CoverDesign.DEFAULT.titlePos, CoverDesign.DEFAULT.titleScale, CoverDesign.DEFAULT.subtitle], ['auto', 1, ''], 'cover: Standard Textoptionen');
  const st2 = new W2E.Store();
  st2.setCover({ articleKey: 'de:X', ref: pool[0] });
  eq([st2.cover.design.layout, st2.cover.refs.length], ['classic', 1], 'cover: setCover normalisiert');
  st2.updateCoverDesign({ layout: 'grid' });
  eq(st2.cover.design.layout, 'grid', 'cover: updateCoverDesign');
  for (const id of ['layout', 'font', 'palette']) {
    const list = id === 'layout' ? CoverDesign.LAYOUTS : id === 'font' ? CoverDesign.FONTS : CoverDesign.PALETTES;
    ok(list.every((x) => UI_TEXTS.de[`cover.${id}.${x.id}`] && UI_TEXTS.en[`cover.${id}.${x.id}`]), `cover: Übersetzungen ${id}`);
  }

  // --- Grafik-Cover (2.6): Farben, Zeichenplan, Würfel, Texte, Modi
  {
    const CD = CoverDesign;
    eq([CD.contrast('#ffffff', '#000000').toFixed(1), CD.contrast('#777777', '#ffffff').toFixed(2), CD.contrast('#123456', '#123456')], ['21.0', '4.48', 1], 'grafik: WCAG-Kontrast');
    eq([CD.hslToHex(0, 1, 0.5), CD.hslToHex(120, 1, 0.25), CD.rgbToHex(CD.hexToRgb('#a1b2c3'))], ['#ff0000', '#008000', '#a1b2c3'], 'grafik: Farbumrechnung');
    const hsl = CD.rgbToHsl(CD.hexToRgb('#3366cc'));
    eq(CD.hslToHex(...hsl), '#3366cc', 'grafik: HSL-Round-Trip');
    ok(CD.HARMONIES.every((h) => CD.harmony(350, h).every((x) => x >= 0 && x < 360)), 'grafik: Harmonien liefern Farbtöne 0–359');
    eq(CD.harmony(10, 'complementary'), [10, 190], 'grafik: Komplementärfarbe');
    eq(CD.textColor(['#101010']).color, '#ffffff', 'grafik: helle Schrift auf dunklem Grund');
    for (const [list, prefix] of [[CD.TYPO_LAYOUTS, 'typo'], [CD.BACKGROUNDS, 'bg'], [CD.GRADIENT_DIRS, 'dir'], [CD.PATTERNS, 'pattern'], [CD.SHAPES, 'shape'], [CD.TEXT_PLACES, 'place']]) {
      ok(list.every((id) => UI_TEXTS.de[`cover.${prefix}.${id}`] && UI_TEXTS.en[`cover.${prefix}.${id}`]), `grafik: Übersetzungen ${prefix}`);
    }
    const g0 = CD.normalizeGraphic({ typo: 'quatsch', color1: 'rot', shape: 'rings', titleScale: 9 });
    eq([g0.typo, g0.color1, g0.shape, g0.titleScale], ['centered', CD.GRAPHIC_DEFAULT.color1, 'rings', 1], 'grafik: normalizeGraphic');
    // Würfel: Kontrast an der Textfläche immer ≥ 4,5, alle Werte im Katalog
    let rollsOk = true;
    let rollsValid = true;
    const probe = { title: 'Ein ziemlich langer Buchtitel', creator: 'Wikipedia', date: '2026', free: 'Reihe' };
    for (let i = 0; i < 300; i++) {
      const g = CD.rollGraphic(i % 2 ? null : g0);
      if (CD.graphicPlan(g, probe, 1600, 2400).rawContrast < 4.5) rollsOk = false;
      if (JSON.stringify(CD.normalizeGraphic(g)) !== JSON.stringify(g)) rollsValid = false;
    }
    ok(rollsOk, 'grafik: Würfeln hält Textkontrast ≥ 4,5');
    ok(rollsValid, 'grafik: Würfeln liefert nur Katalogwerte');
    // Zeichenplan: Textboxen in der Leinwand, innerhalb bzw. außerhalb der Form
    const inBox = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5 && b.w > 0 && b.h > 0;
    let planOk = true;
    let planMsg = '';
    for (const typo of CD.TYPO_LAYOUTS) {
      for (const shape of CD.SHAPES) {
        for (const textPlace of CD.TEXT_PLACES) {
          for (const textPos of CD.TEXT_POSITIONS) {
            for (const bg of CD.BACKGROUNDS) {
              const p = CD.graphicPlan({ typo, shape, textPlace, textPos, bg }, probe, 1600, 2400);
              const good = inBox(p.textBox, 1600, 2400) && p.textBoxes.length === 4 && p.textBoxes.every((b) => inBox(b, 1600, 2400));
              if (!good && planOk) { planOk = false; planMsg = [typo, shape, textPlace, textPos, bg].join('/'); }
            }
          }
        }
      }
    }
    ok(planOk, 'grafik: Textboxen liegen in der Leinwand ' + planMsg);
    const pin = CD.graphicPlan({ shape: 'circle', textPlace: 'inside', textPos: 'middle' }, probe, 1600, 2400);
    const circ = pin.shapes.find((x) => x.type === 'circle');
    const corners = [[pin.textBox.x, pin.textBox.y], [pin.textBox.x + pin.textBox.w, pin.textBox.y + pin.textBox.h]];
    ok(pin.onShape && corners.every(([x, y]) => Math.hypot(x - circ.x, y - circ.y) <= circ.r), 'grafik: Text innerhalb des Kreises');
    for (const textPos of CD.TEXT_POSITIONS) {
      const pout = CD.graphicPlan({ shape: 'circle', textPlace: 'outside', textPos }, probe, 1600, 2400);
      const tb = pout.textBox;
      const clear = pout.shapes.filter((x) => x.type === 'circle').every((c) => c.y + c.r <= tb.y + 1 || c.y - c.r >= tb.y + tb.h - 1);
      ok(!pout.onShape && clear, `grafik: Text außerhalb der Form (${textPos})`);
    }
    ok(CD.graphicPlan({ typo: 'initial' }, probe, 1600, 2400).shapes.some((x) => x.type === 'letter' && x.char === 'E'), 'grafik: Initiale aus dem Titel');
    eq(CD.graphicPlan({}, probe, 1600, 2400, false).textBoxes, [], 'grafik: ohne Titel-Overlay keine Texte');
    const lowC = CD.graphicPlan({ bg: 'linear', color1: '#000000', color2: '#ffffff', shape: 'none' }, probe, 1600, 2400);
    ok(lowC.panel && lowC.contrast >= 4.5, 'grafik: Hinterlegung bei schwachem Kontrast');
    // Covertexte: Vorbelegung aus Metadaten, Überschreibung ohne Metadatenänderung
    const md = { title: 'Zwergplaneten', creator: 'Wikipedia-Mitwirkende', date: '2026-12-16' };
    eq(CD.coverTexts(null, md), { title: 'Zwergplaneten', creator: 'Wikipedia-Mitwirkende', date: '2026', free: '' }, 'grafik: Texte aus Metadaten');
    const sg = new W2E.Store();
    sg.setMeta('title', 'Zwergplaneten', true);
    sg.setCoverMode('graphic');
    eq([sg.cover && sg.cover.mode, CD.ready(sg.cover), CD.imageRefs(sg.cover)], ['graphic', true, []], 'grafik: Moduswahl erzeugt Grafik-Cover');
    sg.setCoverText('title', 'Kleine Welten'); sg.setCoverText('free', 'Band 1');
    eq([CD.coverTexts(sg.cover, sg.metadata).title, CD.coverTexts(sg.cover, sg.metadata).free, sg.metadata.title], ['Kleine Welten', 'Band 1', 'Zwergplaneten'], 'grafik: Covertext überschreibt nur das Cover');
    sg.setCoverText('title', null);
    eq(CD.coverTexts(sg.cover, sg.metadata).title, 'Zwergplaneten', 'grafik: Covertext zurücksetzen');
    sg.updateCoverGraphic({ shape: 'band', color1: '#ABCDEF', typo: 'falsch' });
    eq([sg.cover.graphic.shape, sg.cover.graphic.color1, sg.cover.graphic.typo], ['band', '#abcdef', 'centered'], 'grafik: updateCoverGraphic prüft Werte');
    // Moduswechsel behält Daten
    const art = { id: 'file:commons/A.jpg', fileName: 'A.jpg', name: 'A.jpg', repo: 'commons', urls: [] };
    sg.setCover({ ...sg.cover, mode: 'article', articleKey: 'de:X', ref: art, pool: [art] });
    sg.setCoverMode('upload');
    eq([sg.cover.mode, CD.ready(sg.cover), sg.cover.graphic.shape, sg.cover.ref.id], ['upload', false, 'band', art.id], 'modi: Upload ohne Bilder unvollständig, Daten bleiben');
    const up = CD.uploadRef('foto.jpg', 'data:image/jpeg;base64,/9j/AAAA');
    sg.setCoverUploads([up]);
    eq([CD.ready(sg.cover), CD.imageRefs(sg.cover)[0].id, up.isUpload, CD.uploadRef('x', up.data).id === up.id], [true, up.id, true, true], 'modi: eigene Bilder');
    ok(CD.key(sg.cover, true) !== CD.key({ ...sg.cover, mode: 'graphic' }, true), 'modi: Cache-Schlüssel je Modus');
    sg.setCoverMode('article');
    eq(CD.imageRefs(sg.cover).map((r) => r.id), [art.id], 'modi: zurück zu Artikelbildern');
    eq([CD.isUploadData(up.data), CD.isUploadData('data:image/svg+xml;base64,AAAA'), CD.isUploadData('javascript:1')], [true, false, false], 'modi: Data-URL-Prüfung');
    // Entfernen des Artikels: Grafik-Cover bleibt, Artikelbild-Cover entfällt
    const sr = new W2E.Store();
    const kx = sr.ensureArticle('de', 'X').key;
    sr.addToBook([kx]);
    sr.setCover({ mode: 'graphic', articleKey: kx, ref: art, pool: [art] });
    sr.removeKeysFromBook([kx]);
    eq([sr.cover && sr.cover.mode, sr.cover && sr.cover.ref], ['graphic', null], 'modi: Artikel entfernt → Grafik-Cover bleibt');
  }

  // --- Projektformat (1.6)
  {
    const { ProjectFormat: PF, ProjectError: PE, History: H } = W2E;
    const s1 = new W2E.Store();
    const k1 = s1.ensureArticle('de', 'Satz des Pythagoras').key;
    const k2 = s1.ensureArticle('en', 'Ulm').key;
    s1.articles.get(k2).revid = 4711;
    s1.addToBook([k1, k2]);
    s1.addSource({ type: 'category', lang: 'de', label: 'Zwergplanet', depth: 1 });
    s1.setOption('preset', 'apple'); s1.setOption('imageLevel', 1); s1.setOption('linkMode', 'smart');
    s1.setMeta('title', 'Mein Buch', true); s1.setMeta('languages', 'de, en', false);
    const pool = [{ id: 'file:commons/A.jpg', fileName: 'A.jpg', name: 'A.jpg', repo: 'commons', urls: [] }, { id: 'file:commons/B.png', fileName: 'B.png', name: 'B.png', repo: 'commons', urls: [] }];
    s1.setCover({ articleKey: k2, ref: pool[1], pool, refs: [pool[1], pool[0]], design: { layout: 'grid', font: 'lobster', titlePos: 'top', subtitle: 'X' } });
    const text = PF.stringify(PF.fromStore(s1));
    const obj = JSON.parse(text);
    eq([obj.format, obj.formatVersion, obj.articles.length, obj.articles[1].revid, obj.metadata.fields.languages], ['wikinachepub-project', '2.4', 2, 4711, ['de', 'en']], 'format: Grundstruktur');
    ok(!('introduction' in obj), 'format: ohne Einleitung kein Feld introduction');
    eq(obj.cover.images.map((i) => i.file), ['B.png', 'A.jpg'], 'format: Cover-Bilder als Dateinamen');
    const r1 = PF.parse(text);
    eq(r1.warnings, [], 'format: keine Warnungen beim Round-Trip');
    const s2 = new W2E.Store();
    s2.applyProject(r1.project);
    eq(s2.book, [k1, k2], 'format: Buch wiederhergestellt');
    eq([s2.options.preset, s2.options.imageLevel, s2.options.linkMode], ['apple', 1, 'smart'], 'format: Optionen');
    eq([s2.metadata.title, [...s2.metaDirty]], ['Mein Buch', ['title']], 'format: Metadaten + manuelle Felder');
    eq([r1.project.cover.design.layout, r1.project.cover.design.titlePos, r1.project.cover.design.subtitle, r1.project.cover.articleKey], ['grid', 'top', 'X', k2], 'format: Cover-Design');
    // Zukünftige Minor-Version mit unbekannten Feldern → Warnung, Round-Trip erhält alles
    obj.formatVersion = '2.7'; obj['x-future'] = { a: 1 }; obj.options.futureOption = 'yes'; obj.articles[0].note = 'merken';
    obj.extensions = { 'org.example.tool': { rating: 5 } }; obj.cover.design.effect = 'sepia';
    const r2 = PF.parse(JSON.stringify(obj));
    ok(r2.warnings.length === 1 && /2\.7/.test(r2.warnings[0]), 'format: Warnung bei neuerer Minor-Version');
    const s3 = new W2E.Store(); s3.applyProject(r2.project);
    s3.cover = s1.cover;
    const back = JSON.parse(PF.stringify(PF.fromStore(s3)));
    eq([back.formatVersion, back['x-future'], back.options.futureOption, back.articles[0].note, back.extensions['org.example.tool'].rating, back.cover.design.effect],
      ['2.4', { a: 1 }, 'yes', 'merken', 5, 'sepia'], 'format: unbekannte Felder bleiben erhalten');
    // Format 2.3: Grafik- und Upload-Cover
    {
      const CD = W2E.CoverDesign;
      const sg = new W2E.Store();
      sg.addToBook([sg.ensureArticle('de', 'Pluto').key]);
      sg.setCover({ mode: 'graphic', graphic: { typo: 'swiss', bg: 'pattern', pattern: 'waves', shape: 'arcs', color1: '#102030' }, texts: { creator: 'Erika', free: 'Band 2' } });
      const og = JSON.parse(PF.stringify(PF.fromStore(sg)));
      eq([og.cover.mode, og.cover.article, og.cover.images, og.cover.graphic.typo, og.cover.graphic.color1, og.cover.texts], ['graphic', null, [], 'swiss', '#102030', { creator: 'Erika', free: 'Band 2' }], 'format 2.3: Grafik-Cover gespeichert');
      og.cover.graphic.glow = 'soft';
      const rg = PF.parse(JSON.stringify(og));
      eq([rg.warnings, rg.project.cover.mode, rg.project.cover.graphic.pattern, rg.project.cover.texts.free, rg.project.cover.articleKey], [[], 'graphic', 'waves', 'Band 2', null], 'format 2.3: Grafik-Cover gelesen');
      const sg2 = new W2E.Store(); sg2.applyProject(rg.project); sg2.setCover({ mode: 'graphic', graphic: rg.project.cover.graphic });
      eq(JSON.parse(PF.stringify(PF.fromStore(sg2))).cover.graphic.glow, 'soft', 'format 2.3: unbekannte Grafik-Felder bleiben erhalten');
      const bad = PF.parse(JSON.stringify({ ...og, cover: { ...og.cover, graphic: { color1: 'blau', shape: 'stern' }, uploads: [{ name: 'x', data: 'data:text/html;base64,AAAA' }] } }));
      eq([bad.project.cover.graphic.color1, bad.project.cover.graphic.shape, bad.project.cover.uploads.length, bad.warnings.length],
        [CD.GRAPHIC_DEFAULT.color1, CD.GRAPHIC_DEFAULT.shape, 0, 1], 'format 2.3: ungültige Farbe/Form/Data-URL → Standard + Warnung');
      // Upload-Cover: eingebettet in die Datei, nicht in die automatische Sicherung
      const data = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
      sg.setCoverUploads([CD.uploadRef('foto.jpg', data)]);
      const ou = JSON.parse(PF.stringify(PF.fromStore(sg)));
      eq([ou.cover.mode, ou.cover.uploads], ['upload', [{ name: 'foto.jpg', data }]], 'format 2.3: eigene Bilder eingebettet');
      const ru = PF.parse(JSON.stringify(ou));
      eq([ru.warnings, ru.project.cover.uploads[0].data === data], [[], true], 'format 2.3: eigene Bilder gelesen');
      const oa = JSON.parse(PF.stringify(PF.fromStore(sg, { embedUploads: false })));
      eq([oa.cover.mode, 'uploads' in oa.cover], ['upload', false], 'format 2.3: automatische Sicherung ohne eigene Bilder');
      // Ältere Dateien ohne mode bleiben Artikelbild-Cover; Artikel-Cover ohne Artikel wird verworfen
      eq(PF.parse('{"format":"wikinachepub-project","formatVersion":"2.2","articles":[{"lang":"de","title":"A"}],"cover":{"article":{"lang":"de","title":"A"},"images":[{"file":"A.jpg"}]}}').project.cover.mode, 'article', 'format 2.3: Cover ohne mode = Artikelbilder');
      eq(PF.parse('{"format":"wikinachepub-project","formatVersion":"2.3","articles":[{"lang":"de","title":"A"}],"cover":{"mode":"article","images":[]}}').project.cover, null, 'format 2.3: Artikel-Cover ohne Artikel verworfen');
    }
    // Einleitung und Tabellenoption (Format 1.1)
    s1.setIntro('text', 'Hallo **Welt**'); s1.setIntro('author', 'A. Autorin'); s1.setOption('tables', 'readable');
    const o5 = JSON.parse(PF.stringify(PF.fromStore(s1)));
    eq([o5.introduction, o5.options.tables, Object.keys(o5).indexOf('introduction') === Object.keys(o5).indexOf('metadata') + 1],
      [{ title: '', text: 'Hallo **Welt**', author: 'A. Autorin' }, 'readable', true], 'format: introduction + tables geschrieben');
    o5.introduction.mood = 'heiter';
    const r5 = PF.parse(JSON.stringify(o5));
    const s5 = new W2E.Store(); s5.applyProject(r5.project);
    eq([r5.warnings, s5.intro.text, s5.intro.author, s5.options.tables, JSON.parse(PF.stringify(PF.fromStore(s5))).introduction.mood],
      [[], 'Hallo **Welt**', 'A. Autorin', 'readable', 'heiter'], 'format: Einleitung Round-Trip inkl. unbekannter Felder');
    const r6 = PF.parse('{"format":"wikinachepub-project","formatVersion":"1.1","articles":[{"lang":"de","title":"A"}],"options":{"tables":"zauber"},"introduction":{"text":5}}');
    eq([r6.project.options.tables, r6.project.intro.text, r6.warnings.length], ['preset', '', 2], 'format: ungültige Tabellenoption/Einleitung → Standard + Warnungen');
    // Dateien des Vorgängers „wiki2epub“ (Format 1.x, frühere Kennung) bleiben ohne Warnung lesbar
    const legacy = PF.parse('{"format":"wiki2epub-project","formatVersion":"1.1","articles":[{"lang":"de","title":"Pluto"}],"options":{"tables":"readable"},"introduction":{"text":"Alt","author":"A"}}');
    const sl = new W2E.Store(); sl.applyProject(legacy.project);
    const relSaved = JSON.parse(PF.stringify(PF.fromStore(sl)));
    eq([legacy.warnings, sl.book, sl.options.tables, sl.intro.text, relSaved.format, relSaved.formatVersion],
      [[], ['de:Pluto'], 'readable', 'Alt', 'wikinachepub-project', '2.4'], 'format: frühere Kennung wiki2epub-project lesbar, neu gespeichert als 2.4');
    eq([PF.FILE_SUFFIX, W2E.APP.name, W2E.Colophon.ICON_HREF], ['.wikinachepub.json', 'WikiNachEpub', 'images/wikinachepub-icon.png'], 'name: Endung, App-Name, Icon-Pfad');
    // Fehler und Fallbacks
    const code = (txt) => { try { PF.parse(txt); return 'ok'; } catch (e) { return e instanceof PE ? e.code : 'other'; } };
    eq([code('{kaputt'), code('{"format":"anderes"}'), code('{"format":"wikinachepub-project","formatVersion":"3.0"}'), code('{"format":"wikinachepub-project","formatVersion":"x"}')],
      ['json', 'format', 'newer', 'version'], 'format: Fehlercodes');
    const r3 = PF.parse('{"format":"wikinachepub-project","formatVersion":"1","articles":[{"lang":"de","title":"A"},{"lang":"??","title":"B"},{"title":""}],"options":{"preset":"unbekannt","imageLevel":9,"keepUi":true}}');
    eq([r3.project.articles.length, r3.project.options.preset, r3.project.options.imageLevel, r3.project.options.keepUi, r3.warnings.length], [1, 'generic', 3, true, 4], 'format: ungültige Werte → Standard + Warnungen');

    // Beispiele aus docs/PROJECT_FORMAT.md müssen vom echten Parser ohne Warnungen gelesen werden
    for (const [i, ex] of DOC_EXAMPLES.entries()) {
      const r = PF.parse(JSON.stringify(ex));
      eq([r.warnings, r.project.articles.length > 0], [[], true], `format-doku: Beispiel ${i + 1} ohne Warnungen`);
    }

    // --- Rückgängig / Wiederholen
    const s4 = new W2E.Store();
    const ks = ['A', 'B', 'C', 'D'].map((x) => s4.ensureArticle('de', x).key);
    const hist = new H(s4);
    s4.addToBook(ks); hist.commit();
    s4.removeFromBook(ks[1]); s4.removeFromBook(ks[2]); hist.commit();
    eq(hist.peekUndo(), W2E.t('hist.removed', { n: 2 }), 'history: Beschreibung');
    hist.undo();
    eq(s4.book, ks, 'history: Rückgängig stellt entfernte Artikel wieder her');
    hist.redo();
    eq(s4.book, [ks[0], ks[3]], 'history: Wiederholen');
    s4.setOption('imageLevel', 5);
    hist.undo();
    eq([s4.options.imageLevel, s4.book.length], [3, 2], 'history: ausstehende Änderung wird zuerst rückgängig gemacht');
    hist.undo(); hist.undo();
    eq([s4.book.length, hist.canUndo], [0, false], 'history: bis zum Anfang');
    s4.addToBook([ks[0]]); hist.commit();
    eq(hist.canRedo, false, 'history: neue Änderung verwirft Wiederholen');
    s4.setIntro('text', 'Vorwort'); hist.commit();
    eq(hist.peekUndo(), W2E.t('hist.intro'), 'history: Einleitung beschrieben');
    hist.undo();
    eq(s4.intro.text, '', 'history: Einleitung rückgängig');

    // --- Buch-Reihenfolge: Positionseingabe und Gruppen (2.2)
    {
      const sb = new W2E.Store();
      const K = Array.from({ length: 12 }, (_, i) => sb.ensureArticle('de', 'Titel ' + String.fromCharCode(76 - i)).key); // L, K, J, … A
      sb.addToBook(K);
      const pos = (k) => sb.book.indexOf(k);
      sb.moveKeysTo([K[0]], 4);
      eq(pos(K[0]), 4, 'reihenfolge: einzelner Eintrag an Position 5');
      sb.moveKeysTo([K[0]], 99);
      eq(pos(K[0]), 11, 'reihenfolge: Zielposition wird begrenzt');
      sb.book = [...K];
      eq(sb.moveKeysTo([K[7], K[2]], 0), true, 'reihenfolge: Block verschoben');
      eq(sb.book.slice(0, 3), [K[2], K[7], K[0]], 'reihenfolge: Block behält relative Reihenfolge');
      sb.book = [...K];
      eq(sb.moveKeysTo([K[0]], 0), false, 'reihenfolge: keine Änderung → false');
      // Gruppe sortieren: Plätze 3, 7, 12 → alphabetisch als Block ab Platz 3
      sb.book = [...K];
      const sel = [K[2], K[6], K[11]]; // „Titel J“, „Titel F“, „Titel A“
      sb.sortKeysAsBlock(sel);
      eq(sb.book.slice(2, 5), [K[11], K[6], K[2]], 'gruppe: A–Z als Block ab erster Position');
      eq(sb.book.length, 12, 'gruppe: nichts verloren');
      eq([sb.book[0], sb.book[1], sb.book[5]], [K[0], K[1], K[3]], 'gruppe: übrige Reihenfolge bleibt');
      sb.book = [...K];
      sb.moveKeysBy([K[3], K[4]], -2);
      eq(sb.book.slice(0, 4), [K[0], K[3], K[4], K[1]], 'gruppe: um Plätze verschieben');
      sb.moveKeysBy([K[3], K[4]], -5);
      eq(sb.book.slice(0, 2), [K[3], K[4]], 'gruppe: nach oben begrenzt');
      sb.removeKeysFromBook([K[3], K[4]]);
      eq(sb.book.length, 10, 'gruppe: mehrere entfernen');
      const hb = new H(sb);
      sb.sortKeysAsBlock([K[0], K[1]]); hb.commit();
      eq(hb.peekUndo(), W2E.t('hist.order'), 'gruppe: Reihenfolge-Änderung in der Historie');
    }

    // --- Eigene Texte (2.2)
    {
      const st = new W2E.Store();
      const a = st.ensureArticle('de', 'Alpha').key;
      const b = st.ensureArticle('de', 'Beta').key;
      st.addToBook([a, b]);
      const ht = new H(st);
      const tk = st.addText({ title: 'Zwischenspiel', text: 'Hallo *Welt*', author: 'Erika' }, 1);
      ht.commit();
      eq([st.book, W2E.Store.isTextKey(tk), st.bookArticles().length, st.bookEntries().map((e) => e.kind)],
        [[a, tk, b], true, 2, ['article', 'text', 'article']], 'texte: an Position eingefügt');
      eq(st.primaryLang(), 'de', 'texte: Sprache aus Artikeln');
      st.moveKeysTo([tk], 2); ht.commit();
      eq(st.book, [a, b, tk], 'texte: frei verschiebbar');
      st.updateText(tk, 'text', 'Neu'); ht.commit();
      eq(ht.peekUndo(), W2E.t('hist.text'), 'texte: Änderung beschrieben');
      ht.undo();
      eq(st.texts.get(tk).text, 'Hallo *Welt*', 'texte: Rückgängig');
      st.sortBook();
      eq(st.book, [a, b, tk], 'texte: A–Z sortiert Texte nach Titel mit');
      // Projektformat
      const leer = st.addText({ text: '' });
      const pj = JSON.parse(PF.stringify(PF.fromStore(st)));
      eq([pj.formatVersion, pj.articles.length, pj.texts.map((x) => [x.title, x.position, x.author])],
        ['2.4', 2, [['Zwischenspiel', 2, 'Erika'], ['', 3, undefined]]], 'texte: im Projekt mit Position');
      pj.texts[0].mood = 'heiter';
      const rp = PF.parse(JSON.stringify(pj));
      eq(rp.warnings.length, 1, 'texte: leerer Text → Warnung');
      const st2 = new W2E.Store(); st2.applyProject(rp.project);
      eq([st2.book.length, W2E.Store.isTextKey(st2.book[2]), st2.texts.get(st2.book[2]).text], [3, true, 'Hallo *Welt*'], 'texte: geladen an Position');
      eq(JSON.parse(PF.stringify(PF.fromStore(st2))).texts[0].mood, 'heiter', 'texte: unbekannte Felder bleiben erhalten');
      const rq = PF.parse('{"format":"wikinachepub-project","formatVersion":"2.1","articles":[{"lang":"de","title":"A"},{"lang":"de","title":"B"}],"texts":[{"title":"Ende","text":"x","position":50},{"text":"y","position":0},{"text":"z","position":-1},"kaputt"]}');
      const sq = new W2E.Store(); sq.applyProject(rq.project);
      eq([sq.book.map((k) => (W2E.Store.isTextKey(k) ? sq.texts.get(k).text : k)), rq.warnings.length], [['y', 'de:A', 'de:B', 'x'], 2], 'texte: Positionen begrenzt, ungültige übersprungen');
      eq(W2E.Planner.chapterEntries(st).map((e) => e.key), [a, b, tk], 'texte: leere Texte sind keine Kapitel');
      const hm = W2E.Planner.bookHrefMap(st2);
      eq([hm.get(a), hm.get(b)], ['chapter_001.xhtml', 'chapter_002.xhtml'], 'texte: Kapitelnamen über Gesamtreihenfolge');
      st.removeFromBook(tk);
      eq([st.texts.has(tk), st.book.includes(tk)], [false, false], 'texte: entfernen löscht den Text');
      st.clearBook();
      eq(st.texts.size, 0, 'texte: Leeren entfernt auch Texte');
    }

    // --- Option „Weblinks-Abschnitt entfernen“ (2.2)
    {
      const sw = new W2E.Store();
      sw.ensureArticle('de', 'A'); sw.addToBook(['de:A']);
      sw.setOption('scope', 'sources'); sw.setOption('dropWeblinks', true);
      const rw = PF.parse(PF.stringify(PF.fromStore(sw)));
      eq([rw.warnings, rw.project.options.dropWeblinks], [[], true], 'weblinks: Option im Projekt');
      const rx = PF.parse('{"format":"wikinachepub-project","formatVersion":"2.1","articles":[{"lang":"de","title":"A"}],"options":{"dropWeblinks":"ja"}}');
      eq([rx.project.options.dropWeblinks, rx.warnings.length], [false, 1], 'weblinks: ungültiger Wert → Standard');
      const cs = new W2E.ContentSanitizer();
      eq([cs.isWeblinkSection('Weblinks'), cs.isWeblinkSection('External links:'), cs.isWeblinkSection('Literatur und Weblinks'), cs.isWeblinkSection('Einzelnachweise')],
        [true, true, false, false], 'weblinks: nur reine Weblinks-Abschnitte');
    }
  }

  // --- KI-Zusammenstellung (AiAssist, 2.3)
  {
    const { AiAssist: AI, ProjectFormat: PF, ProjectError: PE } = W2E;
    eq(AI.render('a {{X}} b', { X: ' 1 ' }), 'a 1 b', 'ai: render Wert');
    eq(AI.render('a{{#X}} [{{X}}]{{/X}}{{^X}} leer{{/X}}', { X: '' }), 'a leer', 'ai: render leerer Block');
    eq(AI.render('a{{#X}} [{{X}}]{{/X}}{{^X}} leer{{/X}}', { X: 'v' }), 'a [v]', 'ai: render gesetzter Block');
    eq(AI.render('{{#A}}A{{#B}}B{{/B}}{{/A}}', { A: '1', B: '' }), 'A', 'ai: render verschachtelt');
    eq(AI.render('{{#F}}ja{{/F}}', { F: true }) + AI.render('{{#F}}ja{{/F}}', { F: false }), 'ja', 'ai: render Flags');
    eq(AI.render('{{UNBEKANNT}}x', {}), 'x', 'ai: render unbekannter Platzhalter');

    // Eingabeprüfung
    eq(AI.validate('topic', { THEMA: '', ARTIKELZAHL: '20', NIVEAU: 'lay' }).map((e) => e.error), ['required'], 'ai: Pflichtfeld');
    eq(AI.validate('topic', { THEMA: 'X', ARTIKELZAHL: '2', NIVEAU: 'lay' }).map((e) => e.error), ['number'], 'ai: Zahl zu klein');
    eq(AI.validate('topic', { THEMA: 'X', ARTIKELZAHL: '20', NIVEAU: 'foo' }).map((e) => e.error), ['option'], 'ai: Auswahl ungültig');
    eq(AI.validate('anniversary', { DATUM: '2023-02-30', ANLASS: 'birthday', ARTIKELZAHL: '25' }).map((e) => e.error), ['date'], 'ai: Datum ungültig');
    eq(AI.validate('anniversary', { DATUM: '1974-03-12', ANLASS: 'birthday', ARTIKELZAHL: '25' }), [], 'ai: Datum gültig');

    // Prompts aller Vorlagen in beiden Sprachen, mit und ohne Formatdefinition
    const sample = {
      travel: { REISEZIEL: 'Lissabon', ARTIKELZAHL: '30', INTERESSE: 'Azulejos', REISEART: 'city', GLIEDERUNG: 'places' },
      topic: { THEMA: 'Zwergplaneten', ARTIKELZAHL: '15', NIVEAU: 'beginner', ASPEKTE: '', AUSSCHLUSS: 'Biografien' },
      anniversary: { DATUM: '1974-03-12', ANLASS: 'wedding', NAME: 'Anna', FOKUS: 'Musik', REGION: '', ARTIKELZAHL: '25' },
      people: { PERSONENKREIS: 'Physikerinnen des 20. Jahrhunderts', ZEITRAUM: '', AUSWAHL: 'hidden', KONTEXT: 'no', ARTIKELZAHL: '20' },
      companion: { WERK: 'Der Name der Rose (Umberto Eco)', WERKART: 'novel', SCHWERPUNKT: 'places', ARTIKELZAHL: '15' },
      study: { FACH: 'Biologie: Genetik', STUFE: 'upper', LERNZIELE: 'Mendelsche Regeln\n\n  DNA-Replikation \nMutationen', ARTIKELZAHL: '20' },
      era: { ZEITRAUM: 'die 1920er Jahre', ORT: 'Berlin', SCHWERPUNKTE: 'Alltag, Kunst', ARTIKELZAHL: '25' },
    };
    eq(AI.TEMPLATES.map((x) => x.id), ['travel', 'topic', 'people', 'companion', 'study', 'era', 'anniversary'], 'ai: Vorlagen und Reihenfolge');
    const version = `${PF.MAJOR}.${PF.MINOR}`;
    for (const tpl of AI.TEMPLATES) {
      ok(sample[tpl.id], `ai: Testwerte für ${tpl.id}`);
      eq(AI.validate(tpl.id, sample[tpl.id]), [], `ai: Testwerte gültig ${tpl.id}`);
      for (const lang of ['de', 'en']) {
        ok(UI_TEXTS[lang][`ai.tpl.${tpl.id}.name`] && UI_TEXTS[lang][`ai.tpl.${tpl.id}.desc`], `ai: Name/Beschreibung ${tpl.id} ${lang}`);
        for (const v of tpl.vars) {
          ok(UI_TEXTS[lang][`ai.tpl.${tpl.id}.var.${v.id}`], `ai: Beschriftung ${tpl.id}.${v.id} ${lang}`);
          if (v.hint) ok(UI_TEXTS[lang][`ai.tpl.${tpl.id}.hint.${v.id}`], `ai: Hinweis ${tpl.id}.${v.id} ${lang}`);
          if (v.type === 'select') {
            for (const o of Object.keys(v.options)) {
              ok(UI_TEXTS[lang][`ai.tpl.${tpl.id}.opt.${v.id}.${o}`], `ai: Option ${tpl.id}.${v.id}.${o} ${lang}`);
              ok(typeof v.options[o][lang] === 'string', `ai: Prompt-Formulierung ${tpl.id}.${v.id}.${o} ${lang}`);
            }
          }
        }
        for (const embedFormat of [true, false]) {
          const name = `${tpl.id}/${lang}/${embedFormat ? 'embed' : 'link'}`;
          const p = AI.buildPrompt({ templateId: tpl.id, lang, values: sample[tpl.id], embedFormat, wikiLang: lang, withIntro: embedFormat });
          ok(!/\{\{|\}\}/.test(p.text), `ai: keine offenen Platzhalter ${name}`);
          ok(p.text.includes(p.user) && p.text.includes(p.system.slice(0, 80)), `ai: text enthält system und user ${name}`);
          ok(p.text.includes(`"formatVersion": "${version}"`), `ai: Formatversion ${name}`);
          ok(p.text.includes(`${lang}.wikipedia.org`), `ai: Wikipedia-Domain ${name}`);
          eq(p.text.includes(AI.SPEC_URL), !embedFormat, `ai: Link nur ohne Einbettung ${name}`);
          eq(p.text.includes('```json'), embedFormat, `ai: Beispiel nur mit Einbettung ${name}`);
          eq(p.text.includes('"introduction"') || p.text.includes('`introduction`: `{'), embedFormat, `ai: Vorwort nur auf Wunsch ${name}`);
          ok(!/\n{3,}/.test(p.text), `ai: keine Leerzeilen-Ketten ${name}`);
        }
      }
    }
    const pt = AI.buildPrompt({ templateId: 'travel', lang: 'de', values: sample.travel, wikiLang: 'pt' }).text;
    ok(pt.includes('Reiseführer für Lissabon') && pt.includes('Azulejos') && pt.includes('Städtereise') && pt.includes('nach Orten bzw. Stadtteilen'), 'ai: Reiseführer-Werte im Prompt');
    ok(pt.includes('pt.wikipedia.org') && pt.includes('"lang": "pt"'), 'ai: Wikipedia-Sprache im Prompt');
    const pa = AI.buildPrompt({ templateId: 'anniversary', lang: 'de', values: sample.anniversary }).text;
    ok(pa.includes('12. März 1974') && pa.includes('„1974“') && pa.includes('„12. März“') && pa.includes('für Anna') && !pa.includes('Region'), 'ai: Jubiläum de (Datum, Name, ohne Region)');
    const pe = AI.buildPrompt({ templateId: 'anniversary', lang: 'en', values: sample.anniversary, wikiLang: 'en' }).text;
    ok(pe.includes('12 March 1974') && pe.includes('“March 12”') && pe.includes('wedding anniversary'), 'ai: Jubiläum en');
    const pn = AI.buildPrompt({ templateId: 'topic', lang: 'en', values: { THEMA: 'Dwarf  planets\n', ARTIKELZAHL: '15', NIVEAU: 'lay' } }).text;
    ok(pn.includes('“Dwarf planets”') && !pn.includes('Pay particular attention'), 'ai: Leerraum normalisiert, optionaler Block entfällt');
    ok(pn.includes('en.wikipedia.org'), 'ai: Wikipedia-Sprache folgt ohne Angabe der Prompt-Sprache');

    // Neue Vorlagen (2.4)
    const pp = AI.buildPrompt({ templateId: 'people', lang: 'de', values: sample.people }).text;
    ok(pp.includes('Lebensbildern: Physikerinnen des 20. Jahrhunderts**. Wähle') && pp.includes('zu Unrecht vergessene') && !pp.includes('Kontextartikel'), 'ai: Persönlichkeiten ohne Zeitraum und Kontext');
    const ppk = AI.buildPrompt({ templateId: 'people', lang: 'en', values: { ...sample.people, KONTEXT: 'yes', ZEITRAUM: '1900–2000' } }).text;
    ok(ppk.includes('context articles') && ppk.includes('period: 1900–2000'), 'ai: Persönlichkeiten mit Kontext (en)');
    const pc = AI.buildPrompt({ templateId: 'companion', lang: 'de', values: sample.companion }).text;
    ok(pc.includes('„Der Name der Rose (Umberto Eco)“** (Roman)') && pc.includes('die realen Schauplätze'), 'ai: Begleitbuch');
    const ps = AI.buildPrompt({ templateId: 'study', lang: 'de', values: sample.study }).text;
    ok(ps.includes('je Punkt: Mendelsche Regeln; DNA-Replikation; Mutationen.') && ps.includes('Oberstufe'), 'ai: Lernbuch, Lernziele zeilenweise');
    ok(!AI.buildPrompt({ templateId: 'study', lang: 'en', values: { ...sample.study, LERNZIELE: ' \n ' } }).text.includes('learning objectives'), 'ai: Lernbuch ohne Lernziele');
    const pz = AI.buildPrompt({ templateId: 'era', lang: 'en', values: sample.era }).text;
    ok(pz.includes('journey through time: Berlin – die 1920er Jahre') && pz.includes('Give particular weight to: Alltag, Kunst.'), 'ai: Zeitreise (en)');
    eq(AI.validate('era', { ZEITRAUM: 'x', ORT: '', ARTIKELZAHL: '25' }).map((e) => e.var), ['ORT'], 'ai: Zeitreise Ort ist Pflicht');

    // Beispiel der Formatdefinition ist eine gültige Projektdatei ohne Warnungen
    for (const lang of ['de', 'en']) {
      const ex = PF.parse(JSON.stringify(AI.specExample(lang)));
      eq(ex.warnings, [], `ai: Formatbeispiel ohne Warnungen ${lang}`);
      eq(ex.project.articles.length, 3, `ai: Formatbeispiel Artikel ${lang}`);
      eq(ex.project.manual.includes('title'), true, `ai: Formatbeispiel manualFields ${lang}`);
    }

    // Antworten der KI auslesen
    const proj = '{ "format": "wikinachepub-project", "formatVersion": "2.1", "articles": [ { "lang": "de", "title": "Pluto" }, { "lang": "de", "title": "Eris (Zwergplanet)" }, ], "extensions": { "x-ai": { "unverified": ["Eris (Zwergplanet)", 3] } } }';
    const r1 = AI.parseResponse('Hier ist die Datei:\n\n```json\n' + proj + '\n```\nViel Spaß! {kein json}');
    eq(r1.project.articles.map((a) => a.title), ['Pluto', 'Eris (Zwergplanet)'], 'ai: Codeblock mit Begleittext und Komma vor ]');
    eq(AI.unverified(r1), ['Eris (Zwergplanet)'], 'ai: ungeprüfte Titel');
    const r2 = AI.parseResponse('﻿Vorab {Klammer} im Text. ' + proj.replace('"Pluto"', '"Pluto, {der} Zwerg"') + ' Ende.');
    eq(r2.project.articles[0].title, 'Pluto, {der} Zwerg', 'ai: JSON ohne Codeblock, Klammern in Zeichenketten');
    const r3 = AI.parseResponse('```\n' + proj + '\n```');
    eq(r3.project.articles.length, 2, 'ai: Codeblock ohne Sprachangabe');
    let err = null;
    try { AI.parseResponse('Leider kann ich das nicht.'); } catch (e) { err = e; }
    ok(err instanceof PE && err.code === 'json', 'ai: keine JSON-Antwort → ProjectError');
    err = null;
    try { AI.parseResponse('```json\n{ "foo": 1 }\n```'); } catch (e) { err = e; }
    ok(err instanceof PE && err.code === 'format', 'ai: falsches Format → ProjectError');
    eq(AI.dropTrailingCommas('{"a":"x,}","b":[1,2,],}'), '{"a":"x,}","b":[1,2]}', 'ai: Kommas nur außerhalb von Zeichenketten entfernt');
  }

  // --- WikiUrl
  eq(WikiUrl.parse('https://de.wikipedia.org/wiki/Satz_des_Pythagoras#Beweise', 'en'), { lang: 'de', title: 'Satz des Pythagoras' }, 'url de');
  eq(WikiUrl.parse('https://en.m.wikipedia.org/wiki/Ulm', 'de'), { lang: 'en', title: 'Ulm' }, 'url mobile');
  eq(WikiUrl.parse('https://fr.wikipedia.org/w/index.php?title=Paris&oldid=1', 'de'), { lang: 'fr', title: 'Paris' }, 'url index.php');
  eq(WikiUrl.parse('https://de.wikipedia.org/wiki/K%C3%B6ln', 'en'), { lang: 'de', title: 'Köln' }, 'url encoded');
  eq(WikiUrl.parse('en:Berlin', 'de'), { lang: 'en', title: 'Berlin' }, 'lang prefix');
  eq(WikiUrl.parse('Star Trek: Picard', 'de'), { lang: 'de', title: 'Star Trek: Picard' }, 'colon title');
  eq(WikiUrl.parse('Kategorie:Planet', 'de'), { lang: 'de', title: 'Kategorie:Planet' }, 'category no lang');
  eq(WikiUrl.categoryTitle('Planet'), 'Category:Planet', 'categoryTitle prefix');
  eq(WikiUrl.categoryTitle('Kategorie:Planet'), 'Kategorie:Planet', 'categoryTitle keep');
  eq(WikiUrl.stripCategoryPrefix('Category:Moons of Jupiter'), 'Moons of Jupiter', 'strip prefix');
  eq(WikiUrl.parse('https://example.org/wiki/X', 'de'), null, 'foreign host');

  // --- CRC32 / ZIP-Helfer
  eq(crc32(Util.utf8('123456789')).toString(16), 'cbf43926', 'crc32 check value');
  eq(ZipPackager.entryOverhead('mimetype'), 30 + 46 + 16, 'entry overhead');
  eq(Planner.chapterHref(6, 25), 'chapter_007.xhtml', 'chapter href');
  eq(Planner.chapterHref(6, 1200), 'chapter_0007.xhtml', 'chapter href wide');

  // --- Test-EPUB bauen
  const T = BOOK_TEXTS.de;
  const page = (lang, title, inner) => '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n'
    + `<html xmlns="http://www.w3.org/1999/xhtml" lang="${lang}" xml:lang="${lang}"><head><meta charset="utf-8"/><title>${Util.escapeXml(title)}</title>`
    + '<link rel="stylesheet" type="text/css" href="styles.css"/></head><body class="chapter">'
    + `<h1 class="chapter-title" id="chapter-title">${Util.escapeXml(title)}</h1>${inner}</body></html>`;
  const png1x1 = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 255, 255, 63, 0, 5, 254, 2, 254, 167, 53, 129, 132, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
  const chapters = [
    {
      id: 'chap001', href: 'chapter_001.xhtml', title: 'Satz des Pythagoras', lang: 'de', hasMathML: true,
      headings: [{ level: 2, id: 'Aussage', text: 'Aussage' }],
      xhtml: page('de', 'Satz des Pythagoras', '<h2 id="Aussage">Aussage</h2><p>Es gilt <math xmlns="http://www.w3.org/1998/Math/MathML"><msup><mi>a</mi><mn>2</mn></msup></math> &amp; mehr. <a href="chapter_002.xhtml">Ulm</a></p><div class="figure"><img class="figure-img" src="images/img_0001.png" alt="Pixel"/><div class="caption">Ein Pixel</div></div>'),
    },
    {
      id: 'chap002', href: 'chapter_002.xhtml', title: 'Ulm (Stadt) – „Test“ & <Sonderzeichen>', lang: 'en', hasMathML: false, headings: [],
      xhtml: page('en', 'Ulm', '<p>Ulm is a city. Unicode: 東京 😀</p><p><a href="chapter_001.xhtml">Pythagoras</a> <a href="https://en.wikipedia.org/wiki/Ulm">online</a></p>'),
    },
  ];
  // --- Einleitung (Mini-Markdown)
  {
    const { IntroText } = W2E;
    const r = IntroText.toXhtml('Erster <Absatz> & mehr\nzweite Zeile\n\n## Teil *eins*\n- a **fett**\n- b\n  weiter\n\n1. x\n2) y\n\n### Klein\n*kursiv* und 2*3*4 bleibt');
    eq(r.headings, [{ id: 'intro-sec-1', text: 'Teil eins' }], 'intro: h2-Überschriften für die Navigation');
    ok(r.html.includes('<p>Erster &lt;Absatz&gt; &amp; mehr<br/>\nzweite Zeile</p>'), 'intro: Absatz mit Zeilenumbruch, maskiert');
    ok(r.html.includes('<h2 id="intro-sec-1">Teil <em>eins</em></h2>'), 'intro: h2 mit kursiv');
    ok(r.html.includes('<ul>\n<li>a <strong>fett</strong></li>\n<li>b weiter</li>\n</ul>'), 'intro: Aufzählung mit Fortsetzungszeile');
    ok(r.html.includes('<ol>\n<li>x</li>\n<li>y</li>\n</ol>') && r.html.includes('<h3>Klein</h3>'), 'intro: Nummerierung + h3');
    ok(r.html.includes('<em>kursiv</em> und 2*3*4 bleibt'), 'intro: Sternchen zwischen Zahlen bleiben Text');
    ok(!IntroText.toXhtml('<script>alert(1)</script>').html.includes('<script'), 'intro: kein HTML durchgereicht');
    eq(IntroText.toXhtml('  \n\n ').html, '', 'intro: leerer Text');
    const pg = IntroText.page({ lang: 'de', title: 'Vorwort & mehr', text: 'Hallo' });
    ok(pg.xhtml.includes('<h1 class="chapter-title" id="chapter-title">Vorwort &amp; mehr</h1>') && pg.xhtml.includes('class="introduction"'), 'intro: Seite');
  }
  eq([Planner.effectivePreset({ preset: 'generic', tables: 'preset' }).tables, Planner.effectivePreset({ preset: 'generic', tables: 'readable' }).tables,
    Planner.effectivePreset({ preset: 'tolino', tables: 'keep' }).tables, Planner.effectivePreset({ preset: 'apple', tables: 'remove' }).tables,
    Planner.effectivePreset({ preset: 'apple', tables: 'remove' }).math, Planner.effectivePreset({ preset: '??' }).id],
  ['compact', 'linearize', 'keep', 'remove', 'mathml', 'generic'], 'planner: effectivePreset (Option Tabellen)');
  eq(READER_PRESETS.generic.tables, 'compact', 'planner: Preset bleibt unverändert');
  eq([Object.keys(READER_PRESETS).indexOf('xteink') === Object.keys(READER_PRESETS).indexOf('tolino') + 1, READER_PRESETS.xteink.level, READER_PRESETS.xteink.math,
    W2E.ContentSanitizer.wideTable(READER_PRESETS.xteink), W2E.ContentSanitizer.wideTable(READER_PRESETS.tolino),
    Planner.effectivePreset({ preset: 'xteink', tables: 'keep' }).wideTable],
  [true, 1, 'inline-text', 4, 5, 4], 'xteink: Preset nach Tolino, Stufe 1, Inline-Formeln als Text, breit ab 4 Spalten');
  {
    const cx = EpubCss.build(READER_PRESETS.xteink);
    ok(cx.includes('Profil: xteink') && !cx.includes('float: right') && /table[^{]*\{[^}]*font-size: 0\.9em/.test(cx), 'xteink css: kein Float, Tabellenschrift 0.9em');
    const SE = W2E.SizeEstimator;
    const mh = '<p><math><mi>a</mi></math> und <math display="block"><mi>b</mi></math> <math display=\'block\'><mi>c</mi></math></p><dl><dd><span class="mwe-math-element"><math><mi>d</mi></math></span></dd></dl>';
    eq([SE.countMath(mh, true), SE.countMath(mh)], [3, 2], 'xteink: Größenschätzung zählt nur abgesetzte Formeln');
    const PF = W2E.ProjectFormat;
    const st = new W2E.Store(); st.setOption('preset', 'xteink');
    const rp = PF.parse(PF.stringify(PF.fromStore(st)));
    eq([rp.warnings, rp.project.options.preset, `${PF.MAJOR}.${PF.MINOR}`], [[], 'xteink', '2.4'], 'format 2.2: Preset xteink im Projekt');
  }

  // --- Tabellen als Bild, Tabellenmodus je Artikel (2.7)
  {
    const PF = W2E.ProjectFormat;
    const TT = W2E.TableTools;
    eq([Planner.effectivePreset({ preset: 'generic', tables: 'image' }).tables, Planner.effectivePreset({ preset: 'tolino', tables: 'imageAll' }).tables],
      ['image', 'image-all'], 'tabellenbild: Optionen image/imageAll');
    const st = new W2E.Store();
    const a = st.ensureArticle('de', 'Liste der Türme').key;
    const b = st.ensureArticle('de', 'Ulm').key;
    st.addToBook([a, b]);
    st.setOption('tables', 'readable');
    const hist = new W2E.History(st);
    st.setTableMode(a, 'imageAll'); hist.commit();
    eq([st.tableMode(a), st.tableMode(b), Planner.articleOptions(st, st.articles.get(a)).tables, Planner.articleOptions(st, st.articles.get(b)).tables,
      Planner.context(st, st.articles.get(a), { resolveImage: () => null, hrefMap: new Map() }).preset.tables],
    ['imageAll', '', 'imageAll', 'readable', 'image-all'], 'tabellenmodus je Artikel: überschreibt die Buch-Option');
    eq(hist.peekUndo(), W2E.t('hist.options'), 'tabellenmodus je Artikel: in der Historie');
    hist.undo();
    eq(st.tableMode(a), '', 'tabellenmodus je Artikel: rückgängig');
    hist.redo();
    st.setTableMode(b, 'zauber');
    eq([st.tableMode(a), st.tableMode(b)], ['imageAll', ''], 'tabellenmodus je Artikel: wiederholt, ungültiger Wert = wie Buch');
    const obj = PF.fromStore(st);
    eq([obj.articles[0].tables, 'tables' in obj.articles[1], obj.options.tables], ['imageAll', false, 'readable'], 'format 2.4: articles[].tables geschrieben');
    const rp = PF.parse(PF.stringify(obj));
    const s2 = new W2E.Store(); s2.applyProject(rp.project);
    eq([rp.warnings, s2.tableMode(a), s2.tableMode(b)], [[], 'imageAll', ''], 'format 2.4: articles[].tables gelesen');
    const bad = PF.parse('{"format":"wikinachepub-project","formatVersion":"2.4","articles":[{"lang":"de","title":"A","tables":"bunt"}],"options":{"tables":"imageAll"}}');
    const s3 = new W2E.Store(); s3.applyProject(bad.project);
    eq([bad.warnings.length, s3.tableMode('de:A'), bad.project.options.tables, 'tables' in PF.fromStore(s3).articles[0]], [1, '', 'imageAll', false], 'format 2.4: ungültiger Artikel-Tabellenmodus → Warnung');
    const k = st.rekeyArticle(a, 'de', 'Liste hoher Türme');
    eq([st.tableMode(k), st.tableMode(a)], ['imageAll', ''], 'tabellenmodus je Artikel: folgt einer Weiterleitung');
    // Kachelung: 60 Zeilen à 10 Zeichen nach einer Kopfzeile; rowspan über Zeile 25/26 verhindert dort den Schnitt
    const cell = { first: true };
    const grid = Array.from({ length: 61 }, () => [cell, cell]);
    grid[26] = [{ first: false }, cell];
    eq(TT.chunks(grid, 1, () => 10), [[1, 27], [27, 52], [52, 61]], 'tabellenbild: Kacheln an rowspan-freien Grenzen');
    eq(TT.chunks(grid.slice(0, 5), 1, () => 1000), [[1, 4], [4, 5]], 'tabellenbild: Kacheln nach Textmenge');
    eq(TT.chunks([[cell]], 1, () => 1), [], 'tabellenbild: nur Kopfzeile → keine Datenkachel');
    eq([TT.scale(900, 720), TT.scale(400, 720), TT.scale(1800, 300)], [1.875, 1.5, 3], 'tabellenbild: Skalierung je Stufe');
    const SE = W2E.SizeEstimator;
    ok(SE.estimateRef({ kind: 'table', rows: 26, cols: 6, chars: 1500 }, 3) > SE.estimateRef({ kind: 'table', rows: 5, cols: 3, chars: 100 }, 3), 'tabellenbild: Größenschätzung wächst mit der Tabelle');
    eq(Planner.dryResolveImage({ kind: 'table' }).href, 'images/table_0000.png', 'tabellenbild: Platzhalter für die Größenberechnung');
  }

  const introPage = W2E.IntroText.page({ lang: 'de', title: T.introduction, text: '## Worum es geht\nEin *kurzer* Text.' });
  const ownPage = W2E.IntroText.page({ lang: 'de', title: 'Zwischenspiel', text: '## Rast\nEigener Text.', author: 'Max & Moritz', bodyClass: 'custom-text' });
  ok(ownPage.xhtml.includes('<p class="text-author">Max &amp; Moritz</p>') && ownPage.xhtml.includes('class="custom-text"'), 'eigener Text: Seite mit Autor');
  chapters.push({ id: 'chap003', href: 'chapter_003.xhtml', title: 'Zwischenspiel', lang: 'de', hasMathML: false, headings: ownPage.headings, xhtml: ownPage.xhtml });
  const attrTexts = Attribution.build({ lang: 'de', mode: 'end', texts: T, generatedAt: new Date(2026, 10, 20), articles: [], images: [], iconHref: '', customTexts: [{ title: 'Zwischenspiel', author: 'Max & Moritz' }] });
  ok(attrTexts.includes('id="sources-texts"') && attrTexts.includes('Zwischenspiel</span> – Max &amp; Moritz'), 'anhang: eigene Texte');
  const attrNoAuthor = Attribution.build({ lang: 'en', mode: 'end', texts: BOOK_TEXTS.en, generatedAt: new Date(2026, 10, 20), articles: [], images: [], iconHref: '', intro: { author: '' } });
  ok(attrNoAuthor.includes(BOOK_TEXTS.en.introAnon) && attrNoAuthor.includes('id="sources-intro"'), 'anhang: Einleitung ohne Autor');
  ok(!Attribution.build({ lang: 'en', mode: 'end', texts: BOOK_TEXTS.en, generatedAt: new Date(2026, 10, 20), articles: [], images: [], iconHref: '' }).includes('sources-intro'), 'anhang: ohne Einleitung kein Abschnitt');
  const appendixXhtml = Attribution.build({
    intro: { author: 'Erika Muster & Co' },
    lang: 'de', mode: 'full', texts: T, generatedAt: new Date(2026, 10, 20),
    articles: [{ title: 'Satz des Pythagoras', displayTitle: 'Satz des Pythagoras', lang: 'de', revid: 123, retrievedAt: new Date(2026, 10, 20) }],
    images: [{ name: 'Pixel.png', repo: 'commons', lang: 'de', info: { artist: 'Jane & John', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', descriptionUrl: 'https://commons.wikimedia.org/wiki/File:Pixel.png' }, usedIn: ['Satz des Pythagoras'] }],
    iconHref: W2E.Colophon.ICON_HREF,
  });
  ok(appendixXhtml.includes('Die Einleitung wurde von Erika Muster &amp; Co verfasst.'), 'anhang: Einleitung mit Autor');
  ok(appendixXhtml.includes(`WikiNachEpub ${W2E.APP.version}`) && appendixXhtml.includes(W2E.APP.repoUrl) && appendixXhtml.includes('app-icon'), 'colophon im Anhang');
  const colo = W2E.Colophon.page({ lang: 'en', texts: BOOK_TEXTS.en, generatedAt: new Date(2026, 10, 20), iconHref: '' });
  ok(colo.includes('Made with WikiNachEpub') && !colo.includes('<img') && colo.includes(W2E.APP.repoUrl), 'colophon-Seite ohne Icon');
  const book = {
    lang: 'de', rtl: false, texts: T,
    meta: { identifier: 'urn:uuid:' + Util.uuid(), title: 'Test & „Buch“', creator: T.creator, languages: ['de', 'en'], publisher: 'Wikipedia', description: 'Beschreibung <mit> Sonderzeichen', date: '2026-11-20', rights: T.rightsOpen + ' ' + T.rightsIntro('Erika Muster & Co'), introAuthor: 'Erika Muster & Co', textAuthors: ['Max & Moritz'], modified: '2026-11-20T12:00:00Z' },
    css: EpubCss.build(READER_PRESETS.generic),
    cover: { image: { id: 'cover-image', href: 'images/cover.png', mime: 'image/png', data: png1x1 } },
    intro: { id: 'introduction', href: 'introduction.xhtml', title: T.introduction, xhtml: introPage.xhtml, headings: introPage.headings },
    chapters,
    appendix: { id: 'attribution', href: 'attribution.xhtml', title: T.appendix, xhtml: appendixXhtml },
    images: [{ id: 'img0001', href: 'images/img_0001.png', mime: 'image/png', data: png1x1 }],
    appIcon: { id: 'app-icon', href: W2E.Colophon.ICON_HREF, mime: 'image/png', data: png1x1 },
  };
  ok(EpubCss.build(READER_PRESETS.apple).includes('float: right'), 'apple css floats infobox');
  ok(!EpubCss.build(READER_PRESETS.generic).includes('float: right'), 'generic css no float');
  const files = new EpubBuilder().build(book);
  eq(files[0].name, 'mimetype', 'mimetype first');
  eq(files[0].compress, false, 'mimetype stored');
  const opf = String.fromCharCode.apply(null, files.find((f) => f.name === 'OEBPS/content.opf').data.slice(0, 4000));
  ok(opf.includes('properties="nav"') && opf.includes('properties="cover-image"') && opf.includes('properties="mathml"'), 'opf properties');
  const opfFull = String.fromCharCode.apply(null, files.find((f) => f.name === 'OEBPS/content.opf').data);
  ok(opfFull.includes('<meta refines="#producer" property="role" scheme="marc:relators">bkp</meta>') && /<dc:contributor id="producer">WikiNachEpub [0-9.]+ \S+ https:\/\/github\.com\/cgdd-code\/WikiNachEpub<\/dc:contributor>/.test(opfFull) && opfFull.includes(`WikiNachEpub ${W2E.APP.version} `), 'opf: contributor bkp');
  ok(opfFull.includes(`content="WikiNachEpub ${W2E.APP.version} (${W2E.APP.repoUrl})"`) && opfFull.includes('id="app-icon"'), 'opf: generator + icon');
  ok(opfFull.indexOf('<dc:creator id="creator-intro">Erika Muster &amp; Co</dc:creator>') > 0
    && opfFull.indexOf('id="creator-intro"') < opfFull.indexOf('<dc:creator id="creator">')
    && opfFull.includes('<meta refines="#creator-intro" property="role" scheme="marc:relators">aui</meta>'), 'opf: Autor der Einleitung als erster creator (aui)');
  ok(/<itemref idref="nav"\/>\s*<itemref idref="introduction"\/>\s*<itemref idref="chap001"\/>/.test(opfFull) && opfFull.includes('type="preface"'), 'opf: Einleitung nach nav, vor Kapitel 1');
  const asText = (name) => { const d = files.find((f) => f.name === name).data; let x = ''; for (let i = 0; i < d.length; i++) x += String.fromCharCode(d[i]); return x; };
  const nav = asText('OEBPS/nav.xhtml');
  ok(nav.indexOf('href="introduction.xhtml"') > 0 && nav.indexOf('href="introduction.xhtml"') < nav.indexOf('href="chapter_001.xhtml"') && nav.includes('introduction.xhtml#intro-sec-1') && nav.includes('epub:type="preface"'), 'nav: Einleitung zuerst, mit Unterpunkt und Landmark');
  ok(/<itemref idref="chap002"\/>\s*<itemref idref="chap003"\/>/.test(opfFull) && opfFull.includes('<dc:contributor>Max &amp; Moritz</dc:contributor>'), 'opf: eigener Text als Kapitel + contributor');
  ok(nav.indexOf('href="chapter_003.xhtml"') > nav.indexOf('href="chapter_002.xhtml"') && nav.includes('chapter_003.xhtml#intro-sec-1'), 'nav: eigener Text mit Unterpunkt');
  const ncx = asText('OEBPS/toc.ncx');
  ok(ncx.includes('<content src="introduction.xhtml"/>') && (ncx.match(/<docAuthor>/g) || []).length === 2, 'ncx: Einleitung + zwei docAuthor');

  const zip = new ZipPackager();
  for (const f of files) zip.add(f.name, f.data, { compress: f.compress });
  zip.generate({ date: new Date(2026, 10, 20, 12, 0, 0) }).then((out) => {
    const all = Util.concatBytes(out.chunks);
    eq(all.length, out.size, 'zip size matches');
    eq([all[0], all[1], all[2], all[3]], [0x50, 0x4b, 0x03, 0x04], 'zip signature');
    eq(String.fromCharCode.apply(null, all.slice(30, 38)), 'mimetype', 'mimetype at offset 30');
    eq(String.fromCharCode.apply(null, all.slice(38, 58)), 'application/epub+zip', 'mimetype content');
    // Base64 für den Python-Validator
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let b64 = '';
    for (let i = 0; i < all.length; i += 3) {
      const n = (all[i] << 16) | ((all[i + 1] || 0) << 8) | (all[i + 2] || 0);
      b64 += chars[(n >> 18) & 63] + chars[(n >> 12) & 63] + (i + 1 < all.length ? chars[(n >> 6) & 63] : '=') + (i + 2 < all.length ? chars[n & 63] : '=');
    }
    print('EPUB-BASE64-BEGIN');
    print(b64);
    print('EPUB-BASE64-END');
    print(`RESULT passed=${passed} failed=${failed}`);
  }).catch((e) => { print('ERROR ' + e + '\n' + e.stack); print(`RESULT passed=${passed} failed=${failed + 1}`); });
})();
