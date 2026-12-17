// End-to-End-Integrationstest im echten Browser (Headless-Firefox) gegen die
// Live-Wikipedia. Wird von tests/browser/run_browser_tests.py in eine Kopie von
// WikiNachEpub.html injiziert. Ausgabe über console.log (→ stdout).
(async function () {
  const out = (s) => console.log('W2E|' + s);
  const result = { checks: [], exports: [] };
  const check = (name, cond, detail) => {
    result.checks.push({ name, ok: !!cond, detail: detail || '' });
    out(`CHECK ${cond ? 'OK  ' : 'FAIL'} ${name}${detail ? ' – ' + detail : ''}`);
  };
  const toB64 = async (blob) => {
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  };
  try {
    const W = window.W2E;
    const app = window.w2eApp;
    check('UI gestartet', !!(app && window.w2eUi));
    const { store, api, loader, exporter, estimator, sanitizer, processor, logger } = app;

    // --- UI-Durchlauf (echte Klicks/Eingaben)
    const $ = (id) => document.getElementById(id);
    const waitFor = async (fn, ms = 90000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 200)); }
      return false;
    };
    const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));

    // --- Sprache der Oberfläche & Hilfe
    const rawKeys = () => Array.from(document.querySelectorAll('[data-i18n]')).filter((el) => el.textContent === el.dataset.i18n).map((el) => el.dataset.i18n);
    document.querySelector('[data-ui-lang="de"]').click();
    check('I18n DE: Texte gesetzt', $('btnLoadCategory').textContent.includes('Kategorie laden') && document.documentElement.lang === 'de');
    document.querySelector('[data-ui-lang="en"]').click();
    check('I18n EN: Texte umgeschaltet', $('btnLoadCategory').textContent.includes('Load category') && document.documentElement.lang === 'en');
    check('I18n EN: keine Rohschlüssel', rawKeys().length === 0, rawKeys().join(', '));
    check('I18n EN: Preset-Liste übersetzt', $('presetSelect').options[0].textContent.startsWith('Generic'));
    check('I18n EN: Platzhalter übersetzt', $('candFilter').placeholder === 'Filter list …');
    check('I18n EN: Wahl gespeichert', (() => { try { return localStorage.getItem('w2e.uiLang') === 'en'; } catch (e) { return true; } })());
    $('btnHelp').click();
    check('Hilfe: Dialog offen (EN)', $('helpDialog').open && !!$('helpContent').querySelector('#help-sec-3') && $('helpContent').textContent.includes('Adding articles'));
    check('Hilfe: Inhaltsverzeichnis', $('helpNav').querySelectorAll('a').length > 15, String($('helpNav').querySelectorAll('a').length));
    check('Hilfe: Tabellen/Listen gerendert', $('helpContent').querySelectorAll('table').length >= 5 && $('helpContent').querySelectorAll('ul li').length > 20);
    $('btnHelpOtherLang').click();
    check('Hilfe: Sprachwechsel im Dialog', $('helpContent').textContent.includes('Artikel hinzufügen'));
    $('helpDialog').close();
    document.querySelector('.help-btn[data-help="sec-5"]').click();
    const target = $('helpContent').querySelector('#help-sec-5');
    check('Hilfe: Kontext-Sprung', $('helpDialog').open && target && Math.abs($('helpContent').scrollTop - (target.offsetTop - $('helpContent').offsetTop - 8)) < 5 && $('helpContent').lang === 'en');
    $('helpDialog').close();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'F1', bubbles: true }));
    check('Hilfe: F1', $('helpDialog').open);
    $('helpDialog').close();

    document.querySelector('.tabs [data-tab="articles"]').click();
    check('Fußzeile: Projekt-Link', $('repoLink').href === W.APP.repoUrl && $('footerVersion').textContent.includes(W.APP.version));
    $('btnVibecode').click();
    check('Fußzeile: Vibecode-Hinweis öffnet Hilfe', $('helpDialog').open && /Vibecode|vibecode/.test($('helpContent').textContent));
    $('helpDialog').close();
    $('btnDisclaimer').click();
    const disc = $('helpContent').querySelector('#help-sec-14');
    check('Fußzeile: Haftungsausschluss öffnet Hilfe-Kapitel 14', $('helpDialog').open && disc && /as is|wie besehen/.test($('helpContent').textContent) && (() => { const hc = $('helpContent'); return Math.abs(hc.scrollTop - (disc.offsetTop - hc.offsetTop - 8)) < 5 || hc.scrollTop >= hc.scrollHeight - hc.clientHeight - 2; })());
    $('helpDialog').close();

    // --- 2.3: KI-Zusammenstellung (Assistent: Vorlage → Angaben → Optionen → Prompt → Import)
    {
      $('btnAi').click();
      check('2.3 KI: Dialog offen, Schritt 1', $('aiDialog').open && !document.querySelector('[data-ai-step="1"]').hidden && document.querySelectorAll('#aiTemplates input[name="aiTpl"]').length === W.AiAssist.TEMPLATES.length);
      check('2.4 KI: sieben Vorlagen', document.querySelectorAll('#aiTemplates input[name="aiTpl"]').length === 7);
      document.querySelector('#aiTemplates input[value="topic"]').click();
      $('btnAiNext').click();
      check('2.3 KI: Schritt 2 mit Feldern', !document.querySelector('[data-ai-step="2"]').hidden && !!$('aiVar-THEMA') && $('aiVar-ARTIKELZAHL').value === '20');
      $('aiVar-THEMA').value = '';
      fire($('aiVar-THEMA'), 'input');
      $('btnAiNext').click();
      check('2.3 KI: Pflichtfeld wird geprüft', !document.querySelector('[data-ai-step="2"]').hidden && !$('aiError').hidden && $('aiError').textContent.includes('Topic'), $('aiError').textContent);
      $('aiVar-THEMA').value = 'Dwarf planets';
      fire($('aiVar-THEMA'), 'input');
      $('btnAiNext').click();
      check('2.3 KI: Schritt 3, Einbettung vorbelegt', !document.querySelector('[data-ai-step="3"]').hidden && $('aiEmbed').checked && $('aiError').hidden);
      check('2.4 KI: Wikipedia-Sprache folgt der Oberfläche (EN)', $('aiWikiLang').value === 'en', $('aiWikiLang').value);
      document.querySelector('[data-ui-lang="de"]').click();
      check('2.4 KI: Wikipedia-Sprache folgt dem Sprachwechsel (DE)', $('aiWikiLang').value === 'de', $('aiWikiLang').value);
      $('aiWikiLang').value = 'fr';
      fire($('aiWikiLang'), 'input');
      document.querySelector('[data-ui-lang="en"]').click();
      check('2.4 KI: selbst gewählte Wikipedia-Sprache bleibt', $('aiWikiLang').value === 'fr', $('aiWikiLang').value);
      $('aiWikiLang').value = '';
      fire($('aiWikiLang'), 'input');
      $('btnAiNext').click();
      const prompt = $('aiPrompt').value;
      check('2.3 KI: Prompt erzeugt (EN, Thema, Format eingebettet)', prompt.includes('“Dwarf planets”') && prompt.includes('en.wikipedia.org') && prompt.includes('Format definition') && prompt.includes(`"formatVersion": "${W.ProjectFormat.MAJOR}.${W.ProjectFormat.MINOR}"`), prompt.slice(0, 120));
      check('2.3 KI: Zeichenzahl angezeigt', /\d/.test($('aiPromptInfo').textContent), $('aiPromptInfo').textContent);
      $('aiPrompt').value = prompt + '\nExtra.';
      $('btnAiBack').click();
      $('btnAiNext').click();
      check('2.3 KI: eigene Änderung bleibt beim Zurück/Weiter erhalten', $('aiPrompt').value.endsWith('Extra.'));
      $('btnAiNext').click();
      check('2.3 KI: Schritt 5 mit Import-Button', !document.querySelector('[data-ai-step="5"]').hidden && !$('btnAiImport').hidden && $('btnAiNext').hidden);
      $('aiResponse').value = 'Sure, nothing here.';
      $('btnAiImport').click();
      check('2.3 KI: Antwort ohne JSON wird gemeldet', $('aiDialog').open && !$('aiError').hidden, $('aiError').textContent);
      $('aiResponse').value = 'Here is your file:\n```json\n{ "format": "wikinachepub-project", "formatVersion": "2.1", "title": "Dwarfs",'
        + ' "metadata": { "fields": { "title": "Dwarfs", "languages": ["en"] }, "manualFields": ["title"] },'
        + ' "articles": [ { "lang": "en", "title": "Dwarf planet" }, { "lang": "en", "title": "Pluto" }, ],'
        + ' "extensions": { "x-ai": { "template": "topic", "notes": "x", "unverified": ["Pluto"] } } }\n```\nEnjoy!';
      $('btnAiImport').click();
      check('2.3 KI: Antwort importiert', await waitFor(() => store.book.length === 2 && !$('aiDialog').open, 5000), store.book.join(', '));
      check('2.3 KI: Titel übernommen', await waitFor(() => $('metaTitle').value === 'Dwarfs', 3000), $('metaTitle').value);
      check('2.3 KI: ungeprüfte Titel im Protokoll', logger.entries.some((e) => e.level === 'warn' && e.message.includes('Pluto') && /could not check/.test(e.message)));
      check('2.3 KI: Eingaben gemerkt', (() => { try { return JSON.parse(localStorage.getItem('w2e.ai.last')).values.topic.THEMA === 'Dwarf planets'; } catch (e) { return false; } })());
      $('btnUndo').click();
      check('2.3 KI: Import mit Rückgängig zurückgenommen', await waitFor(() => store.book.length === 0, 3000), String(store.book.length));
    }
    check('UI: Tab-Wechsel', !document.querySelector('[data-panel="articles"]').hidden && document.querySelector('[data-panel="category"]').hidden);
    $('articlesInput').value = 'https://en.wikipedia.org/wiki/Ceres_(dwarf_planet)\nde:Pluto\nde:Gibtesnichtxyz123';
    $('btnAddArticles').click();
    check('UI: Artikel per URL/Titel hinzugefügt', await waitFor(() => store.book.length === 2), store.book.join(', '));
    check('UI: Artikel im Hintergrund geladen', await waitFor(() => store.bookArticles().every((a) => a.status === 'ready')));
    check('UI: Buchliste gerendert', document.querySelectorAll('#bookList li[data-key]').length === 2);
    check('UI: Fehlender Artikel gemeldet', logger.entries.some((e) => e.level === 'error' && e.message.includes('Gibtesnichtxyz123')));
    check('I18n EN: Meldungen englisch', logger.entries.some((e) => e.message.includes('added to the book')) && logger.entries.some((e) => e.message.startsWith('Article not found')));
    check('I18n EN: Buchliste englisch', $('bookCount').textContent.includes('chapters'));
    document.querySelector('.tabs [data-tab="category"]').click();
    $('catInput').value = 'https://de.wikipedia.org/wiki/Kategorie:Zwergplanet';
    $('btnLoadCategory').click();
    check('UI: Kategorie-Kandidaten', await waitFor(() => document.querySelectorAll('#candList input[type=checkbox]').length >= 3));
    check('UI: Sprache aus URL übernommen', $('langSelect').value === 'de');
    $('candFilter').value = 'Eris';
    fire($('candFilter'), 'input');
    check('UI: Filter', await waitFor(() => document.querySelectorAll('#candList input[type=checkbox]').length === 1, 3000));
    $('btnCandNone').click();
    $('candFilter').value = '';
    fire($('candFilter'), 'input');
    await waitFor(() => document.querySelectorAll('#candList input[type=checkbox]').length >= 3, 3000);
    const selCount = store.candidates.items.filter((i) => i.selected).length;
    check('UI: Abwählen wirkt nur auf Gefiltertes', selCount === store.candidates.items.length - 1, `${selCount}/${store.candidates.items.length}`);
    const before = store.book.length;
    $('btnCandAdd').click();
    check('UI: Kandidaten zum Buch hinzugefügt', await waitFor(() => store.book.length > before, 5000), `${before} → ${store.book.length}`);
    check('UI: Metadaten-Titel automatisch', await waitFor(() => $('metaTitle').value === 'Zwergplanet', 3000), $('metaTitle').value);
    check('UI: Sprachen automatisch', /de/.test($('metaLanguages').value) && /en/.test($('metaLanguages').value), $('metaLanguages').value);
    const firstKey = store.book[0];
    document.querySelector('#bookList li[data-key] button[data-act="down"]').click();
    check('UI: Reihenfolge ändern', store.book[1] === firstKey);
    // 2.2: Positionsnummer eingeben
    {
      const k0 = store.book[0];
      const posInp = document.querySelector(`#bookList li[data-key="${CSS.escape(k0)}"] input.pos`);
      posInp.value = '3';
      posInp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      check('2.2: Positionsnummer verschiebt Eintrag', store.book[2] === k0, store.book.join(' | '));
      // Mehrfachauswahl: letzten und ersten Eintrag wählen, als Block A–Z sortieren
      const keys = [...store.book];
      const cbOf = (k) => document.querySelector(`#bookList li[data-key="${CSS.escape(k)}"] input.sel`);
      cbOf(keys[keys.length - 1]).click();
      cbOf(keys[0]).click();
      check('2.2: Auswahlleiste zeigt Anzahl', !$('bookSelActions').hidden && /2/.test($('bookSelCount').textContent), $('bookSelCount').textContent);
      $('btnSelSort').click();
      const want = [keys[0], keys[keys.length - 1]].sort((a, b) => store.compareEntries(a, b));
      check('2.2: Auswahl als Block sortiert', store.book[0] === want[0] && store.book[1] === want[1] && store.book.length === keys.length, store.book.join(' | '));
      check('2.2: Auswahl bleibt nach Verschieben erhalten', document.querySelectorAll('#bookList li.selected').length === 2);
      $('btnSelClear').click();
      check('2.2: Auswahl aufgehoben', !document.querySelectorAll('#bookList li.selected').length && $('bookSelActions').hidden);
    }
    $('qualityRange').value = '1';
    fire($('qualityRange'), 'input');
    check('UI: Qualitätsstufe', store.options.imageLevel === 1 && $('qualityName').textContent.startsWith('1'));
    $('presetSelect').value = 'apple';
    fire($('presetSelect'), 'change');
    check('UI: Preset setzt empfohlene Qualität', store.options.preset === 'apple' && store.options.imageLevel === 4);
    check('UI: Größe permanent im Header', await waitFor(() => $('headerSizeValue').textContent !== '0 KB', 20000), $('headerSizeValue').textContent);
    await waitFor(() => store.bookArticles().every((a) => a.status === 'ready'));
    $('coverArticle').value = store.book[0];
    fire($('coverArticle'), 'change');
    check('UI: Cover-Raster', await waitFor(() => document.querySelectorAll('#coverGrid button').length > 0, 30000));
    document.querySelector('#coverGrid button').click();
    check('UI: Cover-Vorschau', await waitFor(() => !!$('coverPreview').querySelector('img'), 30000));
    // --- 1.5: Einklappen, Exportleiste, Vorschläge, Sortierung, Größenspanne
    const advBtn = document.querySelector('[aria-controls="optAdvancedBody"]');
    check('1.5: Weitere Optionen eingeklappt', $('optAdvancedBody').hidden && advBtn.getAttribute('aria-expanded') === 'false' && $('optAdvancedSummary').textContent.length > 10, $('optAdvancedSummary').textContent);
    advBtn.click();
    check('1.5: Aufklappen', !$('optAdvancedBody').hidden && (() => { try { return localStorage.getItem('w2e.open.opt-advanced') === '1'; } catch (e) { return true; } })());
    advBtn.click();
    check('1.5: Metadaten eingeklappt mit Zusammenfassung', $('metaBody').hidden && $('metaSummary').textContent.includes('Zwergplanet'), $('metaSummary').textContent);
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
    check('1.5: Exportleiste sichtbar', !$('exportBar').hidden && $('exportBarSize').textContent !== '0 KB', $('exportBarSize').textContent);
    document.querySelector('.export-card').scrollIntoView();
    check('1.5: Exportleiste weicht Export-Karte', await waitFor(() => $('exportBar').hidden, 3000));
    window.scrollTo(0, 0);
    check('1.5: Größe als Spanne oder exakt', /–|^\d/.test($('sizeValue').textContent.replace('≈ ', '')), $('sizeValue').textContent);
    const sug = await api.suggest('de', 'Pythag', 0);
    check('1.5: Titelvorschläge (opensearch)', sug.some((x) => x.startsWith('Pythagoras') || x.startsWith('Pythagor')), sug.slice(0, 3).join(', '));
    document.querySelector('.tabs [data-tab="articles"]').click();
    $('articlesInput').value = '';
    $('articleSearch').value = 'Satz des Pythagoras';
    $('articleSearch').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    check('1.5: Vorschlag übernommen', $('articlesInput').value.trim() === 'Satz des Pythagoras' && $('articleSearch').value === '');
    // 2.0.1: eigene Vorschlagsliste statt <datalist> – zweimal hintereinander (Firefox-Überlagerung)
    const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    const typeIn = (el, text) => { el.focus(); el.value = text; el.dispatchEvent(new Event('input', { bubbles: true })); };
    const sList = $('articleSuggest');
    check('2.0.1: kein <datalist>/list-Attribut mehr', !document.querySelector('datalist') && !$('articleSearch').hasAttribute('list'));
    for (const [round, q] of [[1, 'Pythag'], [2, 'Eukli']]) {
      $('articlesInput').value = '';
      typeIn($('articleSearch'), q);
      const opened = await waitFor(() => !sList.hidden && sList.children.length > 0, 15000);
      check(`2.0.1: Vorschlagsliste geöffnet (Runde ${round})`, opened && $('articleSearch').getAttribute('aria-expanded') === 'true');
      key($('articleSearch'), 'ArrowDown');
      const first = sList.children[0] && sList.children[0].dataset.title;
      check(`2.0.1: Pfeil markiert ersten Vorschlag (Runde ${round})`, sList.children[0] && sList.children[0].getAttribute('aria-selected') === 'true'
        && $('articleSearch').getAttribute('aria-activedescendant') === sList.children[0].id);
      key($('articleSearch'), 'Enter');
      check(`2.0.1: Vorschlag per Enter übernommen, Feld leer, Liste zu (Runde ${round})`,
        $('articlesInput').value.trim() === W.Util.normalizeTitle(first) && $('articleSearch').value === '' && sList.hidden
        && $('articleSearch').getAttribute('aria-expanded') === 'false', first);
    }
    typeIn($('articleSearch'), 'Pythag');
    await waitFor(() => !sList.hidden, 15000);
    key($('articleSearch'), 'Escape');
    check('2.0.1: Escape schließt die Liste', sList.hidden);
    // Mausklick auf einen Vorschlag
    $('articlesInput').value = '';
    typeIn($('articleSearch'), 'Pythag');
    await waitFor(() => !sList.hidden && sList.children.length > 1, 15000);
    const clicked = sList.children[1].dataset.title;
    sList.children[1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    $('articleSearch').dispatchEvent(new FocusEvent('blur')); // Fokusverlust vor dem Klick darf die Übernahme nicht verhindern
    sList.children[1].click();
    check('2.0.1: Vorschlag per Mausklick übernommen', $('articlesInput').value.trim() === W.Util.normalizeTitle(clicked) && $('articleSearch').value === '' && sList.hidden, clicked);
    sList.hidden = false; $('articleSearch').dispatchEvent(new FocusEvent('blur')); // headless: blur() ohne Fensterfokus feuert nicht
    check('2.0.1: Verlassen des Feldes schließt die Liste', await waitFor(() => sList.hidden, 2000));
    $('articleSearch').value = '';
    document.querySelector('.tabs [data-tab="category"]').click();
    const loadsBefore = store.candidates.items.length;
    typeIn($('catInput'), 'Zwergpl');
    if (await waitFor(() => !$('catSuggest').hidden && $('catSuggest').children.length > 0, 15000)) {
      key($('catInput'), 'ArrowDown');
      const t = $('catSuggest').children[0].dataset.title;
      key($('catInput'), 'Enter');
      check('2.0.1: Enter auf Kategorie-Vorschlag übernimmt nur, lädt nicht', $('catInput').value === t && store.candidates.items.length === loadsBefore, t);
    } else check('2.0.1: Kategorie-Vorschläge erscheinen', false);
    $('catInput').value = '';
    $('articlesInput').value = '';
    document.querySelector('.tabs [data-tab="category"]').click();
    $('catInput').value = 'https://de.wikipedia.org/wiki/Kategorie:Zwergplanet';
    $('btnLoadCategory').click();
    check('1.5: Längen nachgeladen', await waitFor(() => store.candidates.items.length > 3 && store.candidates.items.every((i) => i.length > 0), 30000));
    $('candSort').value = 'length';
    fire($('candSort'), 'change');
    const lens = store.filteredCandidates().map((i) => i.length);
    check('1.5: Sortierung nach Länge', lens.every((l, i) => i === 0 || lens[i - 1] >= l) && document.querySelectorAll('#candList .len').length > 0);
    $('candSort').value = 'source';
    fire($('candSort'), 'change');
    store.clearCandidates();

    // Cover-Editor
    check('Cover: Schriften geladen', (await W.CoverFonts.ensure()) && ['700 20px "W2E Playfair Display"', '600 20px "W2E Oswald"', '400 20px "W2E Lobster"', '400 20px "W2E Special Elite"'].every((f) => document.fonts.check(f)));
    check('Cover: Editor aktiv', !$('coverLayout').disabled && !$('btnCoverDice').disabled && $('coverFont').options.length === 5);
    const before2 = JSON.stringify(store.cover.design);
    $('btnCoverDice').click();
    check('Cover: gewürfelt', JSON.stringify(store.cover.design) !== before2 && logger.entries.some((e) => e.message.startsWith('Cover rolled')), JSON.stringify(store.cover.design));
    $('coverLayout').value = 'grid';
    fire($('coverLayout'), 'change');
    check('Cover: Layout per Auswahl', store.cover.design.layout === 'grid' && store.cover.refs.length >= 2);
    let composeErrors = [];
    for (const l of W.CoverDesign.LAYOUTS) {
      for (const f of W.CoverDesign.FONTS) {
        try {
          const r = await app.composer.compose(store.cover.refs, { title: 'Ein ziemlich langer Buchtitel über Zwergplaneten', subtitle: 'Wikipedia', overlay: true, design: { layout: l.id, font: f.id, palette: 'paper' }, width: 200, height: 300 });
          if (!r.bytes) composeErrors.push(l.id + '/' + f.id);
        } catch (e) { composeErrors.push(l.id + '/' + f.id + ': ' + e.message); }
      }
    }
    check('Cover: alle Layouts × Schriften', composeErrors.length === 0, composeErrors.join('; '));
    composeErrors = [];
    for (const l of W.CoverDesign.LAYOUTS) {
      for (const p of W.CoverDesign.POSITIONS) {
        try {
          await app.composer.compose(store.cover.refs, { title: 'Titel', subtitle: 'Eigener Untertitel', overlay: true, design: { layout: l.id, font: 'oswald', palette: 'night', titlePos: p, titleScale: 1.4 }, width: 200, height: 300 });
        } catch (e) { composeErrors.push(l.id + '/' + p + ': ' + e.message); }
      }
    }
    check('1.5: Cover alle Layouts × Titelpositionen', composeErrors.length === 0, composeErrors.join('; '));
    $('coverTitlePos').value = 'top';
    fire($('coverTitlePos'), 'change');
    $('coverSubtitle').value = 'Meine Sammlung';
    fire($('coverSubtitle'), 'input');
    check('1.5: Cover-Textoptionen', await waitFor(() => store.cover.design.titlePos === 'top' && store.cover.design.subtitle === 'Meine Sammlung', 3000));
    $('btnCoverDice').click();
    check('1.5: Würfeln behält Untertitel', store.cover.design.subtitle === 'Meine Sammlung');
    check('Cover: Vorschau nach Würfeln', await waitFor(() => !!$('coverPreview').querySelector('img') && !$('coverPreview').classList.contains('busy'), 30000));

    // --- 2.6: Cover-Modi (Grafik-Cover, eigene Bilder)
    {
      const CD = W.CoverDesign;
      const artRef = store.cover.refs[0].id;
      const artDesign = JSON.stringify(store.cover.design);
      const radio = (v) => document.querySelector(`input[name=coverMode][value=${v}]`);
      radio('graphic').click();
      check('2.6: Grafik-Modus', store.cover.mode === 'graphic' && !$('coverPaneGraphic').hidden && $('coverPaneArticle').hidden && $('coverPaneImage').hidden && !$('coverGTypo').disabled);
      check('2.6: Covertexte aus Metadaten', $('coverTextTitle').value === store.metadata.title && $('coverTextDate').value === String(store.metadata.date).slice(0, 4), $('coverTextTitle').value);
      const texts = { title: 'Ein ziemlich langer Buchtitel über Zwergplaneten', creator: 'Wikipedia-Mitwirkende', date: '2026', free: 'Band 1' };
      let gErrors = [];
      for (const typo of CD.TYPO_LAYOUTS) {
        for (const bg of CD.BACKGROUNDS) {
          for (const font of CD.FONTS) {
            try {
              const r = await app.composer.composeGraphic({ typo, bg, font: font.id, pattern: CD.PATTERNS[CD.BACKGROUNDS.indexOf(bg) % CD.PATTERNS.length] }, texts, { width: 200, height: 300 });
              if (!r.bytes) gErrors.push(`${typo}/${bg}/${font.id}`);
            } catch (e) { gErrors.push(`${typo}/${bg}/${font.id}: ${e.message}`); }
          }
        }
      }
      for (const shape of CD.SHAPES) {
        for (const textPlace of CD.TEXT_PLACES) {
          for (const textPos of CD.TEXT_POSITIONS) {
            try { await app.composer.composeGraphic({ shape, textPlace, textPos, bg: 'pattern', pattern: 'waves' }, texts, { width: 200, height: 300 }); } catch (e) { gErrors.push(`${shape}/${textPlace}/${textPos}: ${e.message}`); }
          }
        }
      }
      check('2.6: Grafik-Cover alle Gestaltungen × Hintergründe × Formen', gErrors.length === 0, gErrors.join('; '));
      $('coverGBg').value = 'radial';
      fire($('coverGBg'), 'change');
      check('2.6: Hintergrundart blendet Optionen um', store.cover.graphic.bg === 'radial' && !$('coverGDirWrap').hidden && $('coverGPatternWrap').hidden && !$('coverGColor2Wrap').hidden);
      $('coverGColor1').value = '#336699';
      fire($('coverGColor1'), 'input');
      check('2.6: Farbwahl', await waitFor(() => store.cover.graphic.color1 === '#336699', 3000));
      const mdTitle = store.metadata.title;
      $('coverTextTitle').value = 'Nur auf dem Cover';
      fire($('coverTextTitle'), 'input');
      check('2.6: Covertext überschreiben, Metadaten unverändert', await waitFor(() => store.cover.texts.title === 'Nur auf dem Cover', 3000) && store.metadata.title === mdTitle
        && !document.querySelector('[data-cover-reset=title]').hidden);
      document.querySelector('[data-cover-reset=title]').click();
      check('2.6: Covertext zurücksetzen', !('title' in store.cover.texts) && $('coverTextTitle').value === mdTitle && document.querySelector('[data-cover-reset=title]').hidden);
      $('coverTextFree').value = 'Band 1';
      fire($('coverTextFree'), 'input');
      await waitFor(() => store.cover.texts.free === 'Band 1', 3000);
      const gBefore = JSON.stringify(store.cover.graphic);
      $('btnCoverDice').click();
      check('2.6: Grafik würfeln behält Texte', JSON.stringify(store.cover.graphic) !== gBefore && store.cover.texts.free === 'Band 1' && logger.entries.some((e) => e.message.startsWith('Graphic cover rolled')));
      check('2.6: Grafik-Vorschau', await waitFor(() => !!$('coverPreview').querySelector('img') && !$('coverPreview').classList.contains('busy'), 30000));
      // Eigene Bilder
      radio('upload').click();
      check('2.6: Upload-Modus ohne Bilder unvollständig', store.cover.mode === 'upload' && !CD.ready(store.cover) && $('coverPreview').textContent === W.t('cover.incomplete.upload') && !$('coverPaneUpload').hidden);
      const mkFile = async (name, color, w, h) => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const cx = cv.getContext('2d'); cx.fillStyle = color; cx.fillRect(0, 0, w, h); cx.fillStyle = '#fff'; cx.fillRect(w / 4, h / 4, w / 2, h / 2);
        const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
        return new File([blob], name, { type: 'image/png' });
      };
      const dt = new DataTransfer();
      dt.items.add(await mkFile('rot.png', '#c0392b', 2400, 1600));
      dt.items.add(await mkFile('blau.png', '#2c3e50', 300, 500));
      $('coverFile').files = dt.files;
      fire($('coverFile'), 'change');
      check('2.6: Eigene Bilder eingelesen', await waitFor(() => store.cover.uploads.length === 2, 15000)
        && store.cover.uploads.every((u) => u.data.startsWith('data:image/jpeg;base64,')) && CD.ready(store.cover));
      const big = await new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.src = store.cover.uploads[0].data; });
      check('2.6: Eigene Bilder verkleinert (max. 1600 px)', big.naturalWidth === 1600 && big.naturalHeight === 1067, `${big.naturalWidth}×${big.naturalHeight}`);
      check('2.6: Miniaturen der eigenen Bilder', await waitFor(() => $('coverUploadGrid').querySelectorAll('button[data-idx]').length === 2, 3000));
      $('coverUploadGrid').querySelectorAll('button[data-idx]')[1].click();
      check('2.6: Klick macht Bild zum Hauptbild', store.cover.uploads[0].name === 'blau.png');
      check('2.6: Upload-Vorschau', await waitFor(() => !!$('coverPreview').querySelector('img') && !$('coverPreview').classList.contains('busy'), 30000));
      const ur = await exporter.renderCover();
      check('2.6: Upload-Cover für den Export', ur && ur.bytes > 1000 && ur.width === 1600 && ur.mime === 'image/jpeg');
      const pt = JSON.parse(W.ProjectFormat.stringify(W.ProjectFormat.fromStore(store)));
      const pa = JSON.parse(W.ProjectFormat.stringify(W.ProjectFormat.fromStore(store, { embedUploads: false })));
      check('2.6: Projektdatei bettet eigene Bilder ein, Sicherung nicht', pt.cover.uploads.length === 2 && !pa.cover.uploads && pt.cover.texts.free === 'Band 1');
      // Zurück zu den Artikelbildern: nichts ist verloren
      radio('article').click();
      check('2.6: Zurück zu Artikelbildern', store.cover.mode === 'article' && store.cover.refs[0].id === artRef && JSON.stringify(store.cover.design) === artDesign
        && store.cover.uploads.length === 2 && !$('coverPaneArticle').hidden);
      check('2.6: Vorschau Artikelbilder', await waitFor(() => !!$('coverPreview').querySelector('img') && !$('coverPreview').classList.contains('busy'), 30000));
    }

    // --- 1.6: Rückgängig/Wiederholen, Projekt speichern/laden, Autosave, Vorschau
    const hist = app.history;
    hist.commit();
    const bookBefore = [...store.book];
    document.querySelector('#bookList li[data-key] button[data-act="remove"]').click();
    document.querySelector('#bookList li[data-key] button[data-act="remove"]').click();
    check('1.6: Rückgängig-Button aktiv', await waitFor(() => !$('btnUndo').disabled, 3000), $('btnUndo').title);
    $('btnUndo').click();
    check('1.6: Rückgängig stellt Artikel wieder her', JSON.stringify(store.book) === JSON.stringify(bookBefore), store.book.length + ' Artikel');
    $('btnRedo').click();
    check('1.6: Wiederholen', store.book.length === bookBefore.length - 2);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
    check('1.6: Strg+Z', JSON.stringify(store.book) === JSON.stringify(bookBefore));
    check('1.6: Autosave', await waitFor(() => { try { const a = JSON.parse(localStorage.getItem('w2e.autosave') || '{}'); return Array.isArray(a.articles) && a.articles.length === bookBefore.length; } catch (e) { return true; } }, 4000));
    const projText = W.ProjectFormat.stringify(W.ProjectFormat.fromStore(store));
    const coverBefore = { file: store.cover.refs[0].fileName, design: JSON.stringify(store.cover.design) };
    store.clearBook();
    hist.commit();
    check('1.6: Buch geleert', store.book.length === 0 && store.cover === null);
    await window.w2eUi.openProjectText(projText);
    check('1.6: Projekt geladen', JSON.stringify(store.book) === JSON.stringify(bookBefore));
    check('1.6: Cover aus Projekt', store.cover && store.cover.refs[0].fileName === coverBefore.file && JSON.stringify(store.cover.design) === coverBefore.design, store.cover ? store.cover.refs[0].fileName : 'kein Cover');
    $('btnUndo').click();
    check('1.6: Laden lässt sich rückgängig machen', store.book.length === 0);
    $('btnRedo').click();
    check('1.6: … und wiederholen', store.book.length === bookBefore.length && !!store.cover);
    document.querySelector('#bookList li[data-key] button[data-act="preview"]').click();
    const pr = () => $('previewHost').shadowRoot;
    check('1.6: Vorschau zeigt Kapitel', await waitFor(() => $('previewDialog').open && pr().querySelector('h1.chapter-title') && pr().querySelectorAll('p').length > 3, 20000));
    check('1.6: Vorschau mit Bildern und Preset-CSS', pr().querySelectorAll('img[src^="https://"]').length > 0 && (pr().adoptedStyleSheets ? pr().adoptedStyleSheets.length === 1 : true));
    $('btnPreviewNext').click();
    check('1.6: Vorschau blättern', await waitFor(() => $('previewCounter').textContent.startsWith('Chapter 2') || $('previewCounter').textContent.startsWith('Kapitel 2'), 20000), $('previewCounter').textContent);
    $('previewDialog').close();

    // Zufallsauswahl bei großer Liste
    const fake = Array.from({ length: 300 }, (_, i) => ({ key: 'de:Fake' + i, lang: 'de', title: 'Fake ' + i, selected: true }));
    store.setCandidates({ type: 'category', lang: 'de', label: 'Fake' }, fake);
    check('Zufall: Warnung mit Button', !$('candWarning').hidden && !$('candRandomBox').hidden && $('candWarningText').textContent.includes('300'));
    $('candRandomN').value = '120';
    $('btnCandRandom').click();
    check('Zufall: 120 ausgewählt', fake.filter((f) => f.selected).length === 120 && $('btnCandAddLabel').textContent.includes('120'), $('btnCandAddLabel').textContent);
    store.clearCandidates();
    check('Zufall: Box bei kleiner Liste verborgen', $('candWarning').hidden);

    check('UI: Größenberechnung läuft', await waitFor(() => estimator.last && estimator.last.chaptersExact === store.book.length, 30000));
    document.querySelector('[data-ui-lang="de"]').click();
    check('I18n: Umschalten bei vollem Buch', $('bookCount').textContent.includes('Kapitel') && rawKeys().length === 0 && /Kapitel berechnet/.test($('sizeBreakdown').textContent));

    // Nachfrage beim Export ohne Cover (Export selbst per Stub, kein echter Build)
    {
      const origBuild = exporter.build;
      let builds = 0;
      exporter.build = async () => { builds++; const e = new Error('stub'); e.name = 'AbortError'; throw e; };
      try { localStorage.removeItem('w2e.askMissingCover'); } catch (e) { /* ignorieren */ }
      window.w2eUi.setAskMissingCover(true);
      store.setCover(null);
      const dlg = $('appDialog');
      $('btnExport').click();
      check('Kein Cover: Nachfrage erscheint', await waitFor(() => dlg.open, 3000) && $('dialogTitle').textContent === 'Kein Cover gewählt' && !$('dialogCheckWrap').hidden);
      $('dialogCancel').click();
      await waitFor(() => !dlg.open, 3000);
      check('Kein Cover: Abbrechen exportiert nicht', builds === 0 && window.w2eUi.askMissingCover());
      $('btnExport').click();
      await waitFor(() => dlg.open, 3000);
      $('dialogCheck').checked = true;
      $('dialogOk').click();
      check('Kein Cover: „Ohne Cover erstellen“ exportiert', await waitFor(() => builds === 1 && !app.tasks.isRunning('export'), 5000), `builds=${builds}`);
      check('Kein Cover: „Nicht mehr nachfragen“ gespeichert', !window.w2eUi.askMissingCover() && !$('coverAskMissing').checked);
      $('btnExport').click();
      check('Kein Cover: keine Nachfrage mehr', await waitFor(() => builds === 2 && !app.tasks.isRunning('export'), 5000) && !dlg.open);
      $('coverAskMissing').checked = true;
      fire($('coverAskMissing'), 'change');
      check('Kein Cover: Nachfrage wieder einschaltbar', window.w2eUi.askMissingCover());
      $('btnExport').click();
      check('Kein Cover: Checkbox im Dialog zurückgesetzt', await waitFor(() => dlg.open, 3000) && !$('dialogCheck').checked);
      $('dialogCancel').click();
      await waitFor(() => !dlg.open, 3000);
      exporter.build = origBuild;
    }

    store.clearBook();
    store.setCover(null);
    store.sources = [];
    store.metaDirty.clear();
    for (const [k, v] of Object.entries(W.DEFAULT_OPTIONS)) store.setOption(k, v);
    logger.clear();

    window.w2eUi.runLoad = async () => {}; // Hintergrund-Laden der UI für die Service-Tests deaktivieren (Test lädt selbst)

    // --- Unit-Checks des Sanitizers mit synthetischem HTML
    const synthetic = `<div class="mw-parser-output">
      <div class="hatnote">Dieser Artikel behandelt …</div>
      <p>Text <sup id="cite_ref-1" class="reference"><a href="#cite_note-1">[1]</a></sup> mit <a href="/wiki/Ulm" title="Ulm">Ulm</a>,
      <a href="/w/index.php?title=Xyz&amp;action=edit&amp;redlink=1" class="new">Rotlink</a> und <a href="https://example.org">extern</a>.</p>
      <span>Inline <div>Block in Inline</div></span>
      <ul><li>a</li>Text in Liste<p>p in ul</p></ul>
      <table class="wikitable"><tr><td>1</td></tr>Text in Tabelle</table>
      <figure typeof="mw:File/Thumb"><a href="/wiki/Datei:X.jpg" class="mw-file-description"><img src="//upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/250px-X.jpg" width="250" height="180" data-file-width="4000" data-file-height="3000" class="mw-file-element"></a><figcaption>Bild X</figcaption></figure>
      <span typeof="mw:File"><img src="//upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Flag.svg/20px-Flag.svg.png" width="20" height="13"></span>
      <div class="navbox">Navi</div>
      <div class="mw-heading mw-heading2"><h2 id="Einzelnachweise">Einzelnachweise</h2><span class="mw-editsection">[Bearbeiten]</span></div>
      <ol class="references"><li id="cite_note-1"><span class="mw-cite-backlink"><a href="#cite_ref-1">↑</a></span> Quelle</li></ol>
      <div class="mw-heading mw-heading2"><h2 id="Geschichte_ä">Geschichte ä</h2></div><p>Ende <math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><msup><mi>a</mi><mn>2</mn></msup></math></p>
    </div>`;
    const ctxBase = (over) => ({
      lang: 'de', displayTitle: 'Synthetik',
      options: { ...W.DEFAULT_OPTIONS, ...over.options },
      preset: W.Planner.effectivePreset({ ...W.DEFAULT_OPTIONS, ...over.options, preset: over.preset || 'generic' }),
      resolveImage: W.Planner.dryResolveImage,
      resolveArticleHref: (l, t) => (l === 'de' && t === 'Ulm' ? 'chapter_002.xhtml' : null),
    });
    let r = sanitizer.process(synthetic, ctxBase({ options: {} }));
    const parseX = (x) => new DOMParser().parseFromString(x, 'application/xhtml+xml');
    let d = parseX(r.xhtml);
    check('XHTML wohlgeformt (Artikel/none)', !d.getElementsByTagName('parsererror').length);
    check('Hatnote/Navbox entfernt', !r.xhtml.includes('Dieser Artikel behandelt') && !r.xhtml.includes('Navi'));
    check('Einzelnachweise entfernt', !r.xhtml.includes('Quelle') && !r.xhtml.includes('cite_ref'));
    check('Links entfernt (none)', !/<a /.test(r.xhtml));
    check('Icon entfernt, Bild behalten', r.refs.filter((x) => x.kind === 'image').length === 1 && !r.xhtml.includes('Flag'));
    check('Bildquelle = 1920px-Thumbnail', r.refs[0].urls[0].includes('/1920px-X.jpg'), r.refs[0].urls[0]);
    check('Formel als PNG-Referenz (generic)', r.refs.some((x) => x.kind === 'math'));
    check('ID transliteriert', r.xhtml.includes('id="Geschichte_a"'));
    check('Block in Inline repariert', !/<span[^>]*>Inline <div/.test(r.xhtml));

    r = sanitizer.process(synthetic, ctxBase({ options: { scope: 'sources', linkMode: 'smart', keepUi: true }, preset: 'apple' }));
    d = parseX(r.xhtml);
    check('XHTML wohlgeformt (Quellen/smart/apple)', !d.getElementsByTagName('parsererror').length);
    check('Fußnoten-Sprungmarken erhalten', r.xhtml.includes('href="#cite_note-1"') && r.xhtml.includes('id="cite_note-1"') && r.xhtml.includes('href="#cite_ref-1"'));
    check('Smart Link umgeschrieben', r.xhtml.includes('href="chapter_002.xhtml"'));
    check('Externer Link entfernt (smart)', !r.xhtml.includes('example.org'));
    check('Navbox behalten (keepUi)', r.xhtml.includes('Navi'));
    check('MathML erhalten (apple)', r.hasMathML && r.xhtml.includes('<math'));

    // 2.2: Option „Weblinks-Abschnitt entfernen“ (nur reine Weblinks-Abschnitte, nur mit Quellen)
    const withLinks = synthetic.replace(/<\/div>\s*$/, `
      <div class="mw-heading mw-heading2"><h2 id="Literatur_und_Weblinks">Literatur und Weblinks</h2></div><ul><li>Buch und Link</li></ul>
      <div class="mw-heading mw-heading2"><h2 id="Weblinks">Weblinks</h2></div><ul><li><a href="https://example.org/x">Webseite X</a></li></ul>
    </div>`);
    r = sanitizer.process(withLinks, ctxBase({ options: { scope: 'sources', dropWeblinks: true } }));
    check('2.2: Weblinks entfernt, Quellen und Mischabschnitt bleiben', !r.xhtml.includes('Webseite X') && !r.xhtml.includes('id="Weblinks"') && r.xhtml.includes('Buch und Link')
      && r.xhtml.includes('id="cite_note-1"') && !parseX(r.xhtml).getElementsByTagName('parsererror').length);
    r = sanitizer.process(withLinks, ctxBase({ options: { scope: 'sources', dropWeblinks: false } }));
    check('2.2: ohne Option bleiben Weblinks', r.xhtml.includes('Webseite X'));

    r = sanitizer.process(synthetic, ctxBase({ options: { linkMode: 'online', imageLevel: 0 } }));
    check('Online-Link absolut', r.xhtml.includes('href="https://de.wikipedia.org/wiki/Ulm"'));
    check('Rotlink entfernt (online)', !r.xhtml.includes('redlink'));
    check('Stufe 0: keine Bilder', !r.xhtml.includes('<img') && r.refs.length === 0);
    check('Stufe 0: Formel als Text', r.xhtml.includes('math-text'));

    // 2.5: Preset Xteink – Inline-Formeln als Text (Gerät setzt Bilder nur als Block), abgesetzte als PNG
    const mathMix = synthetic.replace('<p>Ende <math', '<p>Es gilt <math xmlns="http://www.w3.org/1998/Math/MathML"><msub><mi>x</mi><mn>1</mn></msub><mo>+</mo><msup><mi>y</mi><mn>2</mn></msup></math> im Satz.</p><p>Ende <math');
    r = sanitizer.process(mathMix, ctxBase({ preset: 'xteink', options: { preset: 'xteink' } }));
    d = parseX(r.xhtml);
    const inlineP = Array.from(d.getElementsByTagName('p')).find((p) => p.textContent.includes('Es gilt'));
    check('2.5 Xteink: Inline-Formel als Text mit sub/sup, kein Bild im Absatz', inlineP && !inlineP.getElementsByTagName('img').length
      && inlineP.getElementsByTagName('sub').length === 1 && inlineP.getElementsByTagName('sup').length === 1, inlineP ? inlineP.innerHTML.slice(0, 200) : 'kein Absatz');
    check('2.5 Xteink: abgesetzte Formel als PNG-Referenz', r.refs.filter((x) => x.kind === 'math').length === 1 && r.xhtml.includes('class="math-img"'));
    check('2.5 Xteink: gewollter Text zählt nicht als Formel-Ersatz', r.stats.mathText === 1 && r.stats.mathFallback === 0, `${r.stats.mathText}/${r.stats.mathFallback}`);
    check('2.5 Xteink: XHTML wohlgeformt', !d.getElementsByTagName('parsererror').length);
    r = sanitizer.process(mathMix.replace('<p>Ende <math', '<dl><dd><math xmlns="http://www.w3.org/1998/Math/MathML"><mfrac><mi>a</mi><mi>b</mi></mfrac></math>.</dd></dl><p>Ende <math'), ctxBase({ preset: 'xteink', options: { preset: 'xteink' } }));
    check('2.5 Xteink: allein stehende Formel (eingerückt) als Bild', r.refs.filter((x) => x.kind === 'math').length === 2 && r.stats.mathText === 1, `${r.refs.filter((x) => x.kind === 'math').length}/${r.stats.mathText}`);
    r = sanitizer.process(mathMix, ctxBase({ options: {} }));
    check('2.5 generic: Inline-Formel bleibt Bild', r.refs.filter((x) => x.kind === 'math').length === 2 && r.stats.mathText === 0);

    // --- 1.7: Sidebar-Navigation, Tabellenmodi
    const tabular = `<div class="mw-parser-output">
      <table class="sidebar sidebar-collapse nomobile hlist" role="navigation"><tbody><tr><td class="sidebar-pretitle">Part of a series on the</td></tr>
        <tr><td class="sidebar-content"><div class="sidebar-list mw-collapsible mw-collapsed"><ul><li>Torah</li><li>Nevi'im</li></ul></div></td></tr></tbody></table>
      <p>Einleitungstext des Artikels.</p>
      <table class="wikitable sortable"><tbody>
        <tr><th>Name</th><th>Image</th><th>Location</th><th>Date</th><th>Writing</th><th>Significance</th></tr>
        <tr><td><a href="/wiki/Weni">Weni</a></td><td></td><td>Cairo</td><td>c. 2280 BC</td><td>Hieroglyphs</td><td>Earliest campaigns</td></tr>
        <tr><td colspan="6">Second millennium BC</td></tr>
        <tr><td>Merneptah Stele</td><td></td><td>Cairo</td><td>1209 BC</td><td>Hieroglyphs</td><td>Israel</td></tr>
      </tbody></table>
      <table class="wikitable"><caption>Konkordanz</caption><tbody>
        <tr><th rowspan="2">Inscription</th><th colspan="2">COS</th><th colspan="2">ANET</th></tr>
        <tr><th>Ref.</th><th>Title</th><th>Ref.</th><th>Title</th></tr>
        <tr><td rowspan="2"><b>Great Hymn</b></td><td>1.25</td><td>Hymn A</td><td>365</td><td>Amon-Re</td></tr>
        <tr><td>1.27</td><td>Hymn B</td><td>369</td><td>Aton</td></tr>
      </tbody></table>
      <table class="wikitable"><tbody><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></tbody></table>
    </div>`;
    const tx = (over) => sanitizer.process(tabular, ctxBase(over));
    r = tx({ options: {} });
    check('1.7: Sidebar „Teil einer Serie“ entfernt', !r.xhtml.includes('Part of a series') && !r.xhtml.includes('Torah') && r.stats.boxesRemoved === 1, String(r.stats.boxesRemoved));
    check('1.7: generic behält breite Tabellen, Statistik zählt sie', r.stats.wideTables === 2 && (r.xhtml.match(/<table/g) || []).length === 3, String(r.stats.wideTables));
    check('1.7: Sidebar mit keepUi behalten', tx({ options: { keepUi: true } }).xhtml.includes('Torah'));
    r = tx({ options: { tables: 'readable' } });
    d = parseX(r.xhtml);
    check('1.7: Lesefreundlich: XHTML wohlgeformt', !d.getElementsByTagName('parsererror').length);
    check('1.7: Lesefreundlich: beide breiten Tabellen linearisiert, schmale bleibt', r.stats.tablesLinearized === 2 && r.stats.wideTables === 0 && (r.xhtml.match(/<table/g) || []).length === 1, `${r.stats.tablesLinearized}/${r.stats.wideTables}`);
    check('1.7: Datensatz-Titel aus erster Spalte', /<div class="tl-title">Weni<\/div>/.test(r.xhtml) && r.xhtml.includes('<b>Significance: </b>Earliest campaigns'), r.xhtml.slice(0, 400));
    check('1.7: Zwischenüberschrift über ganze Breite', r.xhtml.includes('<p class="tl-group">Second millennium BC</p>'));
    check('1.7: zweizeiliger Kopf kombiniert', r.xhtml.includes('<b>COS – Ref.: </b>1.25') && r.xhtml.includes('<b>ANET – Title: </b>Aton'));
    check('1.7: rowspan wiederholt', (r.xhtml.match(/Great Hymn/g) || []).length === 2 && r.xhtml.includes('<p class="tl-caption">Konkordanz</p>'));
    check('1.7: Lesefreundlich ändert Tolino nicht', tx({ preset: 'tolino', options: { preset: 'tolino' } }).stats.tablesLinearized === 2);
    const tab4 = `<div class="mw-parser-output"><p>Vorher.</p><table class="wikitable"><tbody><tr><th>Name</th><th>Ort</th><th>Jahr</th><th>Höhe</th></tr>
      <tr><td>Turm A</td><td>Ulm</td><td>1890</td><td>161 m</td></tr><tr><td>Turm B</td><td>Köln</td><td>1880</td><td>157 m</td></tr></tbody></table></div>`;
    r = sanitizer.process(tab4, ctxBase({ preset: 'xteink', options: { preset: 'xteink' } }));
    check('2.5 Xteink: Tabelle mit 4 Spalten wird zu Datensätzen', r.stats.tablesLinearized === 1 && !r.xhtml.includes('<table') && r.xhtml.includes('<b>Ort: </b>Ulm'), String(r.stats.tablesLinearized));
    r = sanitizer.process(tab4, ctxBase({ preset: 'tolino', options: { preset: 'tolino' } }));
    check('2.5 Tolino: Tabelle mit 4 Spalten bleibt', r.stats.tablesLinearized === 0 && r.xhtml.includes('<table'));
    r = tx({ options: { tables: 'remove' } });
    check('1.7: Entfernen ersetzt Datentabellen durch Hinweis', !r.xhtml.includes('<table') && r.stats.tablesRemoved === 3 && r.xhtml.includes('[Tabelle ausgelassen: Konkordanz]'), String(r.stats.tablesRemoved));
    check('1.7: Entfernen hält Fließtext', r.xhtml.includes('Einleitungstext des Artikels.'));
    // --- 2.7: Tabellen als Bild
    r = tx({ options: { tables: 'image' } });
    d = parseX(r.xhtml);
    const tRefs = (x) => x.refs.filter((y) => y.kind === 'table');
    check('2.7: Als Bild (breite): XHTML wohlgeformt', !d.getElementsByTagName('parsererror').length);
    check('2.7: Als Bild (breite): zwei breite Tabellen als Bild, schmale bleibt', r.stats.tablesImaged === 2 && tRefs(r).length === 2 && (r.xhtml.match(/<table/g) || []).length === 1
      && (r.xhtml.match(/<img [^>]*class="table-img"/g) || []).length === 2 && r.stats.wideTables === 0, `${r.stats.tablesImaged}/${tRefs(r).length}`);
    check('2.7: Beschriftung bleibt Text über dem Bild', r.xhtml.includes('<p class="table-img-cap">Konkordanz</p>'));
    check('2.7: Alt-Text mit Größe und Spalten', tRefs(r)[0].alt.startsWith('Tabelle, 3 Zeilen, 6 Spalten. Spalten: Name, Image, Location') && r.xhtml.includes('alt="Konkordanz. Tabelle, 2 Zeilen, 5 Spalten. Spalten: Inscription, COS – Ref., COS – Title'), tRefs(r)[0].alt);
    check('2.7: Tabellen-HTML bereinigt (Whitelist, Kopfzeile)', /^<table xmlns="http:\/\/www\.w3\.org\/1999\/xhtml" class="wikitable">/.test(tRefs(r)[0].html) && tRefs(r)[0].html.includes('<th>Significance</th>') && !tRefs(r)[0].html.includes('sortable'), tRefs(r)[0].html.slice(0, 200));
    r = tx({ options: { tables: 'imageAll' } });
    check('2.7: Als Bild (alle): auch die schmale Tabelle', r.stats.tablesImaged === 3 && !r.xhtml.includes('<table'), String(r.stats.tablesImaged));
    r = tx({ options: { tables: 'imageAll', imageLevel: 0 } });
    check('2.7: Bildstufe 0: breite Tabellen als Datensätze, schmale bleibt', r.stats.tablesImaged === 0 && r.stats.tablesLinearized === 2 && !tRefs(r).length && (r.xhtml.match(/<table/g) || []).length === 1);
    r = sanitizer.process(tabular, { ...ctxBase({ options: { tables: 'image' } }), resolveImage: (ref) => (ref.kind === 'table' ? null : W.Planner.dryResolveImage(ref)) });
    check('2.7: Rendern fehlgeschlagen → Datensätze', r.stats.tableFallback === 2 && r.stats.tablesLinearized === 2 && !tRefs(r).length && r.xhtml.includes('class="tl-row"'), `${r.stats.tableFallback}/${r.stats.tablesLinearized}`);
    const longRows = Array.from({ length: 60 }, (_, i) => `<tr><td>Turm ${i + 1}</td><td>Ort</td><td>${1800 + i}</td><td>${100 + i} m</td><td>Stahl</td></tr>`).join('');
    r = sanitizer.process(`<div class="mw-parser-output"><table class="wikitable"><tbody><tr><th>Name</th><th>Ort</th><th>Jahr</th><th>Höhe</th><th>Material</th></tr>${longRows}</tbody></table></div>`, ctxBase({ options: { tables: 'image' } }));
    check('2.7: lange Tabelle in Kacheln mit wiederholter Kopfzeile', tRefs(r).length === 3 && tRefs(r).every((x) => x.html.includes('<th>Name</th>')) && tRefs(r)[2].alt.endsWith('(Teil 3 von 3)')
      && tRefs(r)[1].html.includes('Turm 26') && !tRefs(r)[1].html.includes('Turm 25<'), tRefs(r).map((x) => x.rows).join(','));

    // --- Live-API
    const resolved = await api.resolveTitles('de', ['Satz_des_Pythagoras', 'Pythagoreischer Lehrsatz', 'Gibtesnichtxyz123'].map(W.Util.normalizeTitle));
    const rp = resolved.get('Pythagoreischer Lehrsatz');
    check('Weiterleitung aufgelöst', rp && rp.title === 'Satz des Pythagoras', JSON.stringify(rp));
    check('Fehlender Artikel erkannt', resolved.get('Gibtesnichtxyz123').missing);
    const cat = await api.crawlCategory('de', 'Kategorie:Zwergplanet', 0, {});
    check('Kategorie gelesen', cat.pages.length >= 3, `${cat.pages.length} Artikel`);
    let catErr = null;
    try { await api.crawlCategory('de', 'Kategorie:Gibtesnichtxyz123', 0, {}); } catch (e) { catErr = e; }
    check('Fehlende Kategorie gemeldet', catErr && catErr.code === 'nocategory');
    const links = await api.getLinkedArticles('de', 'Zwergplanet', {});
    check('Basisartikel-Links gelesen', links.links.length > 10, `${links.links.length} Links`);

    // --- Buch zusammenstellen (gemischt de/en)
    const add = (lang, title) => store.ensureArticle(lang, title).key;
    const keys = [add('de', 'Satz des Pythagoras'), add('en', 'Ulm'), add('de', 'Ceres (Zwergplanet)'), add('de', 'Pluto'), add('en', 'Pythagorean theorem')];
    store.addSource({ type: 'manual', lang: 'de', label: '' });
    store.addToBook(keys);
    await loader.loadMany(keys, {});
    check('Alle Artikel geladen', store.bookArticles().every((a) => a.status === 'ready'), store.bookArticles().map((a) => a.key + ':' + a.status).join(', '));
    // 1.7: removeEmpty in einem Durchlauf → byte-gleiche Ausgabe wie das alte Verfahren (4 Durchläufe)
    {
      const proto = Object.getPrototypeOf(sanitizer);
      const fast = proto.removeEmpty;
      const legacy = function (root) {
        const sel = 'p,div,span,center,figure,figcaption,dd,dl,ul,ol,li,small,b,i,em,strong,sup,sub,blockquote,section';
        for (let pass = 0; pass < 4; pass++) {
          let changed = false;
          for (const el of Array.from(root.querySelectorAll(sel)).reverse()) {
            if (!el.isConnected) continue;
            if (el.querySelector('img,math,hr,table')) continue;
            if (el.textContent.replace(/[\s\u00a0\u200b]/g, '') !== '') continue;
            el.remove();
            changed = true;
          }
          if (!changed) break;
        }
      };
      const timeEmpty = (fn) => {
        let ms = 0;
        const outs = [];
        for (const a of store.bookArticles()) {
          const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><body>${a.html}</body></html>`, 'text/html');
          const t0 = performance.now(); fn.call(sanitizer, doc.body); ms += performance.now() - t0;
          outs.push(doc.body.innerHTML.length);
        }
        return { ms, outs };
      };
      const same = [];
      for (const a of store.bookArticles()) {
        const ctx = W.Planner.context(store, a, { resolveImage: W.Planner.dryResolveImage, hrefMap: new Map() });
        proto.removeEmpty = legacy; const x1 = sanitizer.process(a.html, ctx).xhtml;
        proto.removeEmpty = fast; const x2 = sanitizer.process(a.html, ctx).xhtml;
        same.push(x1 === x2);
      }
      proto.removeEmpty = fast;
      check('1.7: removeEmpty byte-gleich zum alten Verfahren', same.every(Boolean), same.join(','));
      const tl = timeEmpty(legacy); const tf = timeEmpty(fast);
      check('1.7: removeEmpty gleiche Wirkung auf Roh-HTML', tl.outs.join() === tf.outs.join());
      out('PERF removeEmpty ' + JSON.stringify({ legacyMs: Math.round(tl.ms), fastMs: Math.round(tf.ms) }));
    }

    await estimator.run();
    const est0 = estimator.compute();
    check('Schätzung > 0', est0.total > 0, W.Util.formatBytes(est0.total));

    // Cover aus dem Ulm-Artikel
    const ulm = store.articles.get('en:Ulm');
    const coverRefs = sanitizer.listImages(ulm.html, 'en');
    check('Cover-Bilder gefunden', coverRefs.length > 2, String(coverRefs.length));
    store.setCover({ articleKey: 'en:Ulm', ref: coverRefs[0], pool: coverRefs });
    store.updateCoverDesign({ layout: 'mosaic', font: 'oswald', palette: 'ocean' });

    const configs = [
      { name: 'generic-l3-full', options: { preset: 'generic', imageLevel: 3, scope: 'article', linkMode: 'none', attribution: 'full', keepUi: false } },
      { name: 'apple-l1-sources-smart', options: { preset: 'apple', imageLevel: 1, scope: 'sources', linkMode: 'smart', attribution: 'end', keepUi: false } },
      { name: 'tolino-l0-online-private-ui', options: { preset: 'tolino', imageLevel: 0, scope: 'article', linkMode: 'online', attribution: 'private', keepUi: true } },
      { name: 'kindle-l5-sources', options: { preset: 'kindle', imageLevel: 5, scope: 'sources', linkMode: 'smart', attribution: 'full', keepUi: false } },
      { name: 'xteink-l1-smart', options: { preset: 'xteink', imageLevel: 1, scope: 'article', linkMode: 'smart', attribution: 'full', keepUi: false } },
    ];
    for (const cfg of configs) {
      for (const [k, v] of Object.entries(cfg.options)) store.setOption(k, v);
      if (cfg.name.startsWith('apple')) store.setCover({ mode: 'graphic', graphic: W.CoverDesign.rollGraphic(null), texts: { free: 'Band 1' } });
      if (cfg.name.startsWith('tolino')) store.setCover(null);
      if (cfg.name.startsWith('kindle')) {
        const cv = document.createElement('canvas'); cv.width = 800; cv.height = 600;
        const cx = cv.getContext('2d'); cx.fillStyle = '#2a9d8f'; cx.fillRect(0, 0, 800, 600);
        store.setCover({ mode: 'upload', uploads: [W.CoverDesign.uploadRef('eigen.jpg', cv.toDataURL('image/jpeg', 0.9))], design: { layout: 'frame' } });
      }
      if (cfg.name.startsWith('xteink')) {
        // 2.5: Formelbilder nur als eigener Block (abgesetzte Formel), nie mitten im Absatz
        let inlineImgs = 0, displayImgs = 0, mathText = 0;
        for (const a of store.bookArticles()) {
          const ctx = W.Planner.context(store, a, { resolveImage: W.Planner.dryResolveImage, hrefMap: new Map() });
          const xr = sanitizer.process(a.html, ctx);
          mathText += xr.stats.mathText;
          for (const img of parseX(xr.xhtml).querySelectorAll('img.math-img')) {
            if (img.parentNode.classList.contains('math-display')) displayImgs++; else inlineImgs++;
          }
        }
        check('2.5 Xteink: echte Artikel ohne Formelbild im Fließtext', inlineImgs === 0 && mathText > 0 && displayImgs > 69, `inline ${inlineImgs}, abgesetzt ${displayImgs}, Text ${mathText}`);
      }
      await estimator.run();
      const before = estimator.compute();
      const t0 = performance.now();
      if (cfg.name.startsWith('generic')) {
        await exporter.prepare({ signal: undefined, progress: () => {} });
      }
      const exact = estimator.compute();
      const res = await exporter.build({ signal: undefined, progress: () => {} });
      const ms = Math.round(performance.now() - t0);
      const entry = { name: cfg.name, size: res.size, chapters: res.chapters, images: res.images, estimate: Math.round(before.total), estimateExact: before.exact, prepared: Math.round(exact.total), preparedExact: exact.exact, ms };
      result.exports.push(entry);
      check(`Größe ${cfg.name}: tatsächlich in der Schätzspanne`, res.size >= before.low * 0.98 && res.size <= before.high * 1.02, `${(before.low / 1e6).toFixed(2)}–${(before.high / 1e6).toFixed(2)} MB, tatsächlich ${(res.size / 1e6).toFixed(2)} MB`);
      {
        const buf = new Uint8Array(await res.blob.arrayBuffer());
        const text = new TextDecoder('latin1').decode(buf);
        const hasIcon = text.includes('OEBPS/images/wikinachepub-icon.png');
        check(`Colophon ${cfg.name}: Icon ${cfg.options.imageLevel > 0 ? 'vorhanden' : 'entfällt (Stufe 0)'}`, hasIcon === (cfg.options.imageLevel > 0));
        check(`Colophon ${cfg.name}: ${cfg.options.attribution === 'private' ? 'Schlussseite' : 'im Anhang'}`, text.includes(cfg.options.attribution === 'private' ? 'OEBPS/colophon.xhtml' : 'OEBPS/attribution.xhtml'));
        const wantCover = !cfg.name.startsWith('tolino');
        check(`Cover ${cfg.name}: ${wantCover ? 'vorhanden' : 'entfällt'}`, text.includes('OEBPS/images/cover.jpg') === wantCover);
      }
      out('EXPORT ' + JSON.stringify(entry));
      const b64 = await toB64(res.blob);
      out(`EPUB-BEGIN ${cfg.name}`);
      for (let i = 0; i < b64.length; i += 60000) out('EPUB-DATA ' + b64.slice(i, i + 60000));
      out(`EPUB-END ${cfg.name}`);
    }
    // --- 1.7: Inscriptions-Artikel (Sidebar + breite Tabellen), Hinweis-Badge, Einleitung mit Autor
    {
      store.setCover(null);
      for (const k of [...store.book]) store.removeFromBook(k);
      const ik = store.ensureArticle('en', 'List of inscriptions in biblical archaeology').key;
      store.addToBook([ik]);
      await loader.loadMany([ik], {});
      const ia = store.articles.get(ik);
      check('1.7: Inscriptions geladen', ia.status === 'ready');
      for (const [k, v] of Object.entries({ preset: 'generic', imageLevel: 1, scope: 'article', linkMode: 'none', attribution: 'full', keepUi: false, tables: 'preset' })) store.setOption(k, v);
      await estimator.run();
      const st = estimator.chapterStats(ik);
      check('1.7: Inscriptions: breite Tabellen erkannt, Sidebar entfernt', st && st.wideTables >= 4 && st.boxesRemoved >= 1, JSON.stringify(st));
      check('1.7: Hinweis-Badge in der Buchliste', await waitFor(() => !!document.querySelector(`#bookList li[data-key="${CSS.escape(ik)}"] .hints .badge-btn`), 5000));
      $('tablesSelect').value = 'readable';
      $('tablesSelect').dispatchEvent(new Event('change'));
      check('1.7: Option Tabellen über UI gesetzt', store.options.tables === 'readable' && $('optAdvancedSummary').textContent.length > 0);
      await estimator.run();
      const st2 = estimator.chapterStats(ik);
      check('1.7: Inscriptions lesefreundlich: keine breite Tabelle mehr', st2 && st2.wideTables === 0 && st2.tablesLinearized >= 4, JSON.stringify(st2));
      check('1.7: Badge verschwindet', await waitFor(() => !document.querySelector(`#bookList li[data-key="${CSS.escape(ik)}"] .hints .badge-btn`), 5000));
      const ctx = W.Planner.context(store, ia, { resolveImage: W.Planner.dryResolveImage, hrefMap: new Map() });
      const xi = sanitizer.process(ia.html, ctx).xhtml;
      check('1.7: Inscriptions-XHTML wohlgeformt, ohne Sidebar', !parseX(xi).getElementsByTagName('parsererror').length && !xi.includes('Part of a series') && xi.includes('class="tl-row"'));
      // 2.0: Einleitung als erster Eintrag im Buch-Inhalt, Bearbeiten im Dialog
      const introLi = () => document.querySelector('#bookList li.intro-item');
      check('2.0: Einleitungszeile vor dem ersten Kapitel', introLi() && introLi() === $('bookList').firstElementChild && !introLi().dataset.key && !introLi().draggable);
      check('2.0: ohne Einleitung „+ Einleitung hinzufügen“', !!introLi().querySelector('button[data-act="intro-edit"].intro-add'));
      introLi().querySelector('button[data-act="intro-edit"]').click();
      check('2.0: Bearbeiten-Dialog geöffnet', $('introDialog').open && document.activeElement === $('introText'));
      const typeInto = (id, v) => { const el = $(id); el.value = v; el.dispatchEvent(new Event('input')); };
      typeInto('introText', '## Zu diesem Buch\nEine **kurze** Einführung in *biblische* Inschriften.\n\n- Steine\n- Tafeln');
      typeInto('introAuthor', 'Erika Muster');
      $('btnIntroDone').click();
      check('2.0: Dialog geschlossen', !$('introDialog').open);
      check('1.7: Einleitung im Zustand', store.hasIntro() && store.intro.author === 'Erika Muster');
      check('2.0: Zeile zeigt Titel, Wortzahl und Autor', /Einleitung|Introduction/.test(introLi().querySelector('.title').textContent) && introLi().querySelector('.intro-info').textContent.includes('Erika Muster')
        && !!introLi().querySelector('button[data-act="intro-preview"]'), introLi().textContent);
      introLi().querySelector('button[data-act="intro-preview"]').click();
      check('2.0: Vorschau der Einleitung', await waitFor(() => $('previewDialog').open && /Zu diesem Buch/.test(($('previewHost').shadowRoot.textContent || '')), 5000)
        && $('btnPreviewPrev').disabled && !$('btnPreviewNext').disabled, $('previewCounter').textContent);
      $('btnPreviewNext').click();
      check('2.0: Vorschau blättert von der Einleitung zu Kapitel 1', await waitFor(() => /inscriptions/i.test($('previewTitle').textContent) && /tl-row|Weni/.test($('previewHost').shadowRoot.innerHTML), 20000), $('previewTitle').textContent);
      $('btnPreviewClose').click();
      // 2.2: eigener Text, an Position 1 verschoben
      const nBefore = store.book.length;
      $('btnAddText').click();
      check('2.2: eigener Text – Dialog geöffnet', $('introDialog').open && /eigenen Text|custom text/i.test($('introDialogTitle').textContent), $('introDialogTitle').textContent);
      typeInto('introTitle', 'Reisenotizen');
      typeInto('introText', '## Unterwegs\nEin *eigener* Abschnitt.');
      typeInto('introAuthor', 'Max Muster');
      $('btnIntroDone').click();
      const tKey = store.book[store.book.length - 1];
      check('2.2: eigener Text am Ende eingefügt', store.book.length === nBefore + 1 && W.Store.isTextKey(tKey) && store.texts.get(tKey).title === 'Reisenotizen' && store.intro.author === 'Erika Muster');
      const tLi = () => document.querySelector(`#bookList li[data-key="${CSS.escape(tKey)}"]`);
      check('2.2: Textzeile mit Titel und Autor', tLi() && tLi().classList.contains('text-item') && tLi().textContent.includes('Reisenotizen') && tLi().textContent.includes('Max Muster'));
      const tp = tLi().querySelector('input.pos');
      tp.value = '1';
      tp.dispatchEvent(new Event('change', { bubbles: true }));
      check('2.2: eigener Text auf Position 1', store.book[0] === tKey, store.book.join(' | '));
      $('btnAddText').click();
      $('btnIntroDone').click();
      check('2.2: leer geschlossener neuer Text wird verworfen', store.book.length === nBefore + 1 && store.texts.size === 1);
      // Speichern über den Weg der Oberfläche (Platform.saveFile abgefangen)
      const origSave = W.Platform.saveFile;
      let saved = null;
      W.Platform.saveFile = async (blob, filename) => { saved = { text: await blob.text(), filename }; return { saved: true }; };
      try { await window.w2eUi.saveProject(); } finally { W.Platform.saveFile = origSave; }
      const snap = saved ? JSON.parse(saved.text) : {};
      check('2.0: gespeicherte Projektdatei enthält die Einleitung', saved && saved.filename.endsWith('.wikinachepub.json') && snap.format === 'wikinachepub-project' && snap.formatVersion === `${W.ProjectFormat.MAJOR}.${W.ProjectFormat.MINOR}`
        && snap.introduction && snap.introduction.author === 'Erika Muster' && snap.introduction.text.includes('Zu diesem Buch') && snap.options.tables === 'readable', saved && saved.filename);
      await estimator.run();
      const heuristic = estimator.compute();
      await exporter.prepare({ signal: undefined, progress: () => {} });
      const before = estimator.compute();
      const t0 = performance.now();
      const res = await exporter.build({ signal: undefined, progress: () => {} });
      const entry = { name: 'inscriptions-readable-intro', size: res.size, chapters: res.chapters, images: res.images, estimate: Math.round(heuristic.total), prepared: Math.round(before.total), preparedExact: before.exact, ms: Math.round(performance.now() - t0) };
      result.exports.push(entry);
      out(`INFO Schätzung vor „Exakte Größe berechnen“: ${(heuristic.low / 1e6).toFixed(2)}–${(heuristic.high / 1e6).toFixed(2)} MB, tatsächlich ${(res.size / 1e6).toFixed(2)} MB`);
      check('1.7: Größe Inscriptions nach Vorbereitung exakt (±2 %)', before.exact && Math.abs(res.size - before.total) <= before.total * 0.02, `${(before.total / 1e6).toFixed(3)} MB berechnet, tatsächlich ${(res.size / 1e6).toFixed(3)} MB`);
      const text = new TextDecoder('latin1').decode(new Uint8Array(await res.blob.arrayBuffer()));
      check('1.7: introduction.xhtml im Paket', text.includes('OEBPS/introduction.xhtml'));
      check('2.2: gespeichertes Projekt enthält eigenen Text an Position 0', snap.texts && snap.texts.length === 1 && snap.texts[0].position === 0 && snap.texts[0].author === 'Max Muster');
      check('2.2: eigener Text als erstes Kapitel exportiert', res.chapters === store.book.filter((k) => W.Store.isTextKey(k) || store.articles.get(k).status === 'ready').length, `${res.chapters} Kapitel`);
      // Laufzeitanteil der Kapitel-Pipeline beim Export (Entscheidung über Cache-Wiederverwendung)
      let pipeMs = 0;
      for (const a of store.bookArticles()) { const p0 = performance.now(); sanitizer.process(a.html, W.Planner.context(store, a, { resolveImage: W.Planner.dryResolveImage, hrefMap: new Map() })); pipeMs += performance.now() - p0; }
      out('PERF pipeline ' + JSON.stringify({ pipelineMs: Math.round(pipeMs), exportMs: entry.ms }));
      out('EXPORT ' + JSON.stringify(entry));
      const b64 = await toB64(res.blob);
      out(`EPUB-BEGIN ${entry.name}`);
      for (let i = 0; i < b64.length; i += 60000) out('EPUB-DATA ' + b64.slice(i, i + 60000));
      out(`EPUB-END ${entry.name}`);
    }
    // --- 2.7: Tabellen als Bild nur für ein Kapitel (über die Vorschau), Rendern, Export
    {
      const ik = store.book.find((k) => !W.Store.isTextKey(k) && /inscriptions/i.test(k));
      check('2.7: Inscriptions noch im Buch', !!ik);
      window.w2eUi.openPreview(ik);
      check('2.7: Vorschau zeigt Auswahl „Tabellen in diesem Kapitel“', await waitFor(() => !$('previewTools').hidden && $('previewTables').options.length === 6, 5000) && $('previewTables').value === '');
      $('previewTables').value = 'image';
      $('previewTables').dispatchEvent(new Event('change'));
      check('2.7: Tabellenmodus nur für dieses Kapitel gesetzt', store.tableMode(ik) === 'image' && store.options.tables === 'readable');
      const imgsIn = () => Array.from($('previewHost').shadowRoot.querySelectorAll('img.table-img'));
      check('2.7: Vorschau zeigt gerenderte Tabellenbilder', await waitFor(() => imgsIn().length >= 4 && imgsIn().every((im) => im.src.startsWith('blob:') && im.complete && im.naturalWidth > 0), 60000), String(imgsIn().length));
      $('btnPreviewClose').click();
      check('2.7: Badge „Tabellen: …“ in der Buchliste', await waitFor(() => /Tabellen: breite als Bild|tables: wide as images/.test(document.querySelector(`#bookList li[data-key="${CSS.escape(ik)}"] .hints`).textContent), 5000));
      await estimator.run();
      const st3 = estimator.chapterStats(ik);
      check('2.7: Statistik: breite Tabellen als Bild', st3 && st3.tablesImaged >= 4 && st3.wideTables === 0 && st3.tablesLinearized === 0, JSON.stringify(st3));
      const ixh = sanitizer.process(store.articles.get(ik).html, W.Planner.context(store, store.articles.get(ik), { resolveImage: W.Planner.dryResolveImage, hrefMap: new Map() })).xhtml;
      check('2.7: Kapitel bindet die Tabellenbilder ein', (ixh.match(/<img [^>]*class="table-img"/g) || []).length >= st3.tablesImaged && !parseX(ixh).getElementsByTagName('parsererror').length, String((ixh.match(/<img [^>]*class="table-img"/g) || []).length));
      const tref = estimator.cache.get(ik).refs.find((x) => x.kind === 'table' && x.images.length);
      const rr = tref ? await processor.render(tref, store.options.imageLevel) : null;
      check('2.7: Tabellenbild mit Zellbildern gerendert', rr && rr.bytes > 2000 && /^image\/(png|jpeg)$/.test(rr.mime) && /^width:\d+(\.\d)?em$/.test(rr.style) && !processor.tableUnsupported, rr ? `${rr.width}x${rr.height} ${rr.bytes} B` : 'kein Bild');
      await exporter.prepare({ signal: undefined, progress: () => {} });
      const before = estimator.compute();
      const t0 = performance.now();
      const res = await exporter.build({ signal: undefined, progress: () => {} });
      const entry = { name: 'inscriptions-table-images', size: res.size, chapters: res.chapters, images: res.images, prepared: Math.round(before.total), preparedExact: before.exact, ms: Math.round(performance.now() - t0) };
      result.exports.push(entry);
      check('2.7: Größe mit Tabellenbildern nach Vorbereitung exakt (±2 %)', before.exact && Math.abs(res.size - before.total) <= before.total * 0.02, `${(before.total / 1e6).toFixed(3)} MB berechnet, tatsächlich ${(res.size / 1e6).toFixed(3)} MB`);
      const text = new TextDecoder('latin1').decode(new Uint8Array(await res.blob.arrayBuffer()));
      check('2.7: Tabellenbilder im Paket', /OEBPS\/images\/table_0001\.(png|jpg)/.test(text));
      const saved = JSON.parse(W.ProjectFormat.stringify(W.ProjectFormat.fromStore(store)));
      check('2.7: Projektdatei enthält den Tabellenmodus des Kapitels', saved.articles.some((x) => /inscriptions/i.test(x.title) && x.tables === 'image'));
      out('EXPORT ' + JSON.stringify(entry));
      const b64 = await toB64(res.blob);
      out(`EPUB-BEGIN ${entry.name}`);
      for (let i = 0; i < b64.length; i += 60000) out('EPUB-DATA ' + b64.slice(i, i + 60000));
      out(`EPUB-END ${entry.name}`);
      store.setTableMode(ik, '');
    }
    check('Formel-Rendering verfügbar', !processor.mathUnsupported);
    const errs = logger.entries.filter((e) => e.level === 'error').map((e) => e.message);
    check('Keine Fehler im Protokoll', errs.length === 0, errs.slice(0, 5).join(' | '));
    const warns = logger.entries.filter((e) => e.level === 'warn').map((e) => e.message + (e.detail ? ' (' + e.detail + ')' : ''));
    out('WARNINGS ' + JSON.stringify(warns.slice(0, 40)));
  } catch (e) {
    check('Ausnahme', false, (e && e.stack) || String(e));
  }
  out('SUMMARY ' + JSON.stringify({ checks: result.checks.length, failed: result.checks.filter((c) => !c.ok).length, exports: result.exports }));
  out('DONE');
})();
