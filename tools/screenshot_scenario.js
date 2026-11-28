// Szenario für den README-Screenshot (tools/make_screenshot.py).
// Bedient die Oberfläche wie ein Nutzer und setzt danach window.__w2eShot.
(async function () {
  const state = { done: false };
  window.__w2eShot = state;
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  const waitFor = async (fn, ms = 90000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(250); }
    throw new Error('Zeitüberschreitung: ' + fn.toString().slice(0, 120));
  };
  try {
    await waitFor(() => window.w2eApp && window.w2eUi, 10000);
    const { store } = window.w2eApp;
    document.querySelector('[data-ui-lang="__LANG__"]').click();

    // Kategorie laden und alle Treffer übernehmen
    document.querySelector('.tabs [data-tab="category"]').click();
    $('catInput').value = 'https://de.wikipedia.org/wiki/Kategorie:Zwergplanet';
    $('btnLoadCategory').click();
    await waitFor(() => document.querySelectorAll('#candList input[type=checkbox]').length >= 3 && !$('btnCandAdd').disabled);
    $('btnCandAdd').click();
    await waitFor(() => store.book.length >= 3, 5000);
    await waitFor(() => store.bookArticles().every((a) => a.status === 'ready'), 120000);

    // Einleitung über den Eintrag im Buch-Inhalt und den Bearbeiten-Dialog
    document.querySelector('#bookList li.intro-item button[data-act="intro-edit"]').click();
    await waitFor(() => $('introDialog').open, 5000);
    const type = (id, v) => { $(id).value = v; fire($(id), 'input'); };
    type('introTitle', '__LANG__' === 'de' ? 'Vorwort' : 'Foreword');
    type('introText', '__LANG__' === 'de'
      ? '## Zwergplaneten\nDieses Buch stellt die Zwergplaneten des Sonnensystems vor – von **Ceres** bis **Pluto**.'
      : '## Dwarf planets\nThis book introduces the dwarf planets of the solar system – from **Ceres** to **Pluto**.');
    $('btnIntroDone').click();
    await waitFor(() => !$('introDialog').open && !!document.querySelector('#bookList li.intro-item .intro-info'), 5000);

    // Cover: Pluto, Collage mit Playfair-Schrift
    const coverKey = store.book.find((k) => /Pluto$/.test(k)) || store.book[0];
    $('coverArticle').value = coverKey;
    fire($('coverArticle'), 'change');
    await waitFor(() => document.querySelectorAll('#coverGrid button[data-idx]').length > 0, 30000);
    document.querySelector('#coverGrid button[data-idx]').click();
    await waitFor(() => !$('coverLayout').disabled, 5000);
    for (const [id, v] of [['coverLayout', 'mosaic'], ['coverFont', 'playfair'], ['coverPalette', 'night']]) {
      if ([...$(id).options].some((o) => o.value === v)) { $(id).value = v; fire($(id), 'change'); }
    }
    await sleep(1500);
    await waitFor(() => !!$('coverPreview').querySelector('img') && !$('coverPreview').classList.contains('busy'), 60000);

    // Größenschätzung abwarten, Log/Dialoge schließen, nach oben scrollen
    await waitFor(() => $('headerSizeValue').textContent !== '0 KB', 30000);
    await sleep(4000);
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    if (!$('logPanel').hidden) $('logPanel').hidden = true;
    if (document.activeElement) document.activeElement.blur();
    window.scrollTo(0, 0);
    await sleep(800);
    state.info = `${store.book.length} Kapitel, Größe ${$('headerSizeValue').textContent}`;
  } catch (e) {
    state.error = String(e && e.message || e);
  }
  state.done = true;
})();
