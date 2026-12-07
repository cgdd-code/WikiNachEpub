// Szenario für die Screenshots der Landing Page (site/images), ausgeführt von
// tools/make_screenshot.py --scenario tools/landing_scenario.js --out-dir site/images.
// Beispiel „Städtereise Rom“: eigenes Vorwort + einzelne Artikel + Auswahl aus einer Kategorie.
// Jede Aufnahme wird über window.__w2eShot.shot angefordert und per .ack bestätigt.
(async function () {
  const LANG = '__LANG__';
  const T = {
    de: {
      introTitle: 'Vorwort',
      introText: '## Unsere Romreise\nDieses kleine Buch begleitet uns durch **Rom**: vom Kolosseum über das Pantheon bis zu den schönsten Brunnen der Stadt.\n\nZum Lesen im Zug, im Café oder abends im Hotel – ganz ohne Netz.',
      introAuthor: 'Anna und Ben',
      articles: 'Kolosseum\nPantheon (Rom)',
      category: 'Kategorie:Brunnen in Rom',
      pick: ['Trevi-Brunnen', 'Vierströmebrunnen', 'Fontana della Barcaccia', 'Schildkrötenbrunnen (Rom)', 'Tritonenbrunnen (Rom)'],
      bookTitle: 'Rom',
      subtitle: 'Unser Reisebegleiter',
      cover: /Kolosseum$/,
      preview: /Trevi-Brunnen$/,
      preset: 'tolino',
    },
    en: {
      introTitle: 'Foreword',
      introText: '## Our trip to Rome\nThis little book takes us through **Rome**: from the Colosseum and the Pantheon to the most beautiful fountains in the city.\n\nFor reading on the train, in a café or back at the hotel – no connection needed.',
      introAuthor: 'Anna and Ben',
      articles: 'Colosseum\nPantheon, Rome',
      category: 'Category:Fountains in Rome',
      pick: ['Fontana della Barcaccia', 'Fontana del Tritone, Rome', 'Fontana del Moro', 'Fountain of the Naiads', 'Trevi Fountain'],
      bookTitle: 'Rome',
      subtitle: 'Our travel companion',
      cover: /Colosseum$/,
      preview: /Trevi Fountain$/,
      preset: 'kindle',
    },
  }[LANG];

  const state = { done: false, shot: null, ack: null };
  window.__w2eShot = state;
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  const type = (id, v) => { $(id).value = v; fire($(id), 'input'); fire($(id), 'change'); };
  const waitFor = async (fn, ms = 90000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(250); }
    throw new Error('Zeitüberschreitung: ' + fn.toString().slice(0, 120));
  };
  // Aufnahme anfordern und warten, bis make_screenshot.py sie gespeichert hat
  const shot = async (name, selector) => {
    if (document.activeElement) document.activeElement.blur();
    await sleep(600);
    state.shot = { name, selector: selector || null };
    await waitFor(() => state.ack === name, 60000);
  };
  const idOfCard = (el, id) => { el.closest('.card').id = id; return '#' + id; };

  try {
    await waitFor(() => window.w2eApp && window.w2eUi, 10000);
    const { store } = window.w2eApp;
    // Schwebende Exportleiste verdeckt sonst Teile der Ausschnitte
    const hide = document.createElement('style');
    hide.textContent = '#exportBar { display: none !important; }';
    document.head.appendChild(hide);
    document.querySelector(`[data-ui-lang="${LANG}"]`).click();
    $('langSelect').value = LANG;
    fire($('langSelect'), 'change');

    // 1. Vorwort schreiben
    document.querySelector('#bookList li.intro-item button[data-act="intro-edit"]').click();
    await waitFor(() => $('introDialog').open, 5000);
    type('introTitle', T.introTitle);
    type('introText', T.introText);
    type('introAuthor', T.introAuthor);
    await shot('intro', '#introDialog');
    $('btnIntroDone').click();
    await waitFor(() => !$('introDialog').open, 5000);

    // 2. Einzelne Artikel
    document.querySelector('.tabs [data-tab="articles"]').click();
    $('articlesInput').value = T.articles;
    fire($('articlesInput'), 'input');
    await shot('articles', idOfCard($('articlesInput'), 'shotImport'));
    $('btnAddArticles').click();
    await waitFor(() => store.book.length >= 2, 30000);

    // 3. Kategorie laden und einige Artikel auswählen
    document.querySelector('.tabs [data-tab="category"]').click();
    $('catInput').value = T.category;
    fire($('catInput'), 'input');
    $('btnLoadCategory').click();
    await waitFor(() => document.querySelectorAll('#candList input[type=checkbox]').length >= 10 && !$('btnCandAdd').disabled);
    $('btnCandNone').click();
    await sleep(300);
    for (const li of document.querySelectorAll('#candList li')) {
      const title = li.querySelector('.title');
      const cb = li.querySelector('input[type=checkbox]');
      if (title && cb && T.pick.includes(title.textContent) && !cb.checked) cb.click();
    }
    await waitFor(() => !$('btnCandAdd').disabled, 5000);
    // Erste ausgewählte Zeile sichtbar machen
    const firstChecked = document.querySelector('#candList input:checked');
    if (firstChecked) {
      $('candList').scrollTop += firstChecked.closest('li').getBoundingClientRect().top - $('candList').getBoundingClientRect().top;
    }
    await shot('category', '#candidatesCard');
    $('btnCandAdd').click();
    await waitFor(() => store.book.length >= 2 + T.pick.length, 10000);
    await waitFor(() => store.bookArticles().every((a) => a.status === 'ready'), 180000);

    // Buchtitel (Metadaten) für Cover und Buchliste
    type('metaTitle', T.bookTitle);
    await sleep(500);
    $('bookList').scrollTop = 0;
    await shot('book', '#bookCard');

    // 4. Cover gestalten
    const coverKey = store.book.find((k) => T.cover.test(k)) || store.book[0];
    $('coverArticle').value = coverKey;
    fire($('coverArticle'), 'change');
    await waitFor(() => document.querySelectorAll('#coverGrid button[data-idx]').length > 0, 30000);
    document.querySelector('#coverGrid button[data-idx]').click();
    await waitFor(() => !$('coverLayout').disabled, 5000);
    for (const [id, v] of [['coverLayout', 'mosaic'], ['coverFont', 'playfair'], ['coverPalette', 'wine']]) {
      if ([...$(id).options].some((o) => o.value === v)) { $(id).value = v; fire($(id), 'change'); }
    }
    type('coverSubtitle', T.subtitle);
    await sleep(1500);
    await waitFor(() => !!$('coverPreview').querySelector('img') && !$('coverPreview').classList.contains('busy'), 60000);
    await shot('cover', '#coverCard');

    // 5. Lesegerät wählen, Größe, Export
    $('presetSelect').value = T.preset;
    fire($('presetSelect'), 'change');
    await waitFor(() => $('headerSizeValue').textContent !== '0 KB', 30000);
    await sleep(5000);
    await shot('options', idOfCard($('presetSelect'), 'shotOptions'));
    await shot('export', '.export-card');

    // Vorschau eines Kapitels
    const prevKey = store.book.find((k) => T.preview.test(k)) || store.book[2];
    window.w2eUi.openPreview(prevKey);
    await waitFor(() => $('previewDialog').open, 5000);
    await sleep(4000);
    await shot('preview', '#previewDialog');
    $('btnPreviewClose').click();
    await waitFor(() => !$('previewDialog').open, 5000);

    // Gesamtansicht
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    if (!$('logPanel').hidden) $('logPanel').hidden = true;
    window.scrollTo(0, 0);
    await sleep(800);
    await shot('hero', null);
    state.info = `${store.book.length} Kapitel, Größe ${$('headerSizeValue').textContent}`;
  } catch (e) {
    state.error = String(e && e.message || e);
  }
  state.done = true;
})();
