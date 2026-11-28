// Smoke-Test der Desktop-App (nur aktiv mit Umgebungsvariable W2E_SMOKE_TEST).
(async () => {
  const lines = [];
  let ok = true;
  const check = (name, cond, detail) => {
    lines.push(`${cond ? 'OK  ' : 'FAIL'} ${name}${detail ? ' – ' + detail : ''}`);
    if (!cond) ok = false;
  };
  const T = window.__TAURI__;
  try {
    const t0 = Date.now();
    while (!window.w2eApp && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 100));
    const app = window.w2eApp;
    const W = window.W2E;
    check('App gestartet (Inline-Skript trotz CSP ausgeführt)', !!app && !!window.w2eUi);
    // Layout-Diagnose: Leerraum oberhalb der Kopfzeile erkennen
    await new Promise((r) => setTimeout(r, 300));
    const hdr = document.querySelector('.app-header').getBoundingClientRect();
    lines.push(`INFO Layout: innerHeight=${innerHeight} scrollY=${scrollY} scrollHeight=${document.documentElement.scrollHeight} header.top=${Math.round(hdr.top)} main.top=${Math.round(document.querySelector('main').getBoundingClientRect().top)}`);
    for (const el of document.body.children) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.height > 0 || cs.display !== 'none') lines.push(`INFO   <${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''}> top=${Math.round(r.top + scrollY)} h=${Math.round(r.height)} display=${cs.display} position=${cs.position}`);
    }
    check('Kein Leerraum über der Kopfzeile', Math.round(hdr.top) === 0 && Math.round(document.querySelector('.app-header').offsetTop) === 0, `header.offsetTop=${document.querySelector('.app-header').offsetTop}`);
    check('Tauri-APIs dialog/fs/path/opener verfügbar', !!(T && T.dialog && T.fs && T.path && T.opener && T.opener.openUrl), Object.keys(T || {}).join(','));
    check('Projekt-Link in der Fußzeile', document.getElementById('repoLink').href.startsWith(W.APP.repoUrl));
    check('Plattform erkennt Tauri', W.Platform.isTauri());
    check('Version', W.APP.version.length > 0, W.APP.version);
    const res = await app.api.resolveTitles('de', ['Ulm']);
    check('Wikipedia-API erreichbar (CORS/CSP connect-src)', res.get('Ulm') && !res.get('Ulm').missing);
    app.store.setOption('imageLevel', 1);
    const a = app.store.ensureArticle('de', 'Ulm');
    app.store.addToBook([a.key]);
    await app.loader.load(a.key);
    check('Artikel geladen', app.store.articles.get(a.key).status === 'ready');
    const refs = app.sanitizer.listImages(app.store.articles.get(a.key).html, 'de');
    const img = await app.processor.render(refs[0], 1);
    check('Bild geladen und per Canvas skaliert', img && img.bytes > 0, img ? `${img.width}×${img.height}, ${img.bytes} B` : '');
    check('Cover-Schriften geladen', (await W.CoverFonts.ensure()) && document.fonts.check('700 20px "W2E Playfair Display"') && document.fonts.check('400 20px "W2E Lobster"'));
    app.store.setCover({ articleKey: a.key, ref: refs[0], pool: refs });
    app.store.updateCoverDesign({ layout: 'grid', font: 'lobster' });
    const math = W.MathTools.ref(new DOMParser().parseFromString('<math xmlns="http://www.w3.org/1998/Math/MathML"><msup><mi>a</mi><mn>2</mn></msup></math>', 'application/xml').documentElement);
    const m = await app.processor.renderMath(math);
    lines.push(`INFO Formeln als PNG in dieser WebView: ${m ? 'ja' : 'nein (Textfallback greift)'}`);
    const r = await app.exporter.build({ progress: () => {} });
    check('EPUB erzeugt', r.size > 10000, `${r.size} B, ${r.chapters} Kapitel, ${r.images} Bilder`);
    const dir = await T.path.cacheDir();
    const target = await T.path.join(dir, 'wikinachepub-smoketest.epub');
    await T.fs.writeFile(target, new Uint8Array(await r.blob.arrayBuffer()));
    check('Datei über Tauri-fs geschrieben', true, target);
    // Projektdatei: schreiben, über Tauri wieder einlesen, prüfen
    const projPath = await T.path.join(dir, 'wikinachepub-smoketest.wikinachepub.json');
    const projText = W.ProjectFormat.stringify(W.ProjectFormat.fromStore(app.store));
    await T.fs.writeFile(projPath, new TextEncoder().encode(projText));
    const readBack = await T.fs.readTextFile(projPath);
    const parsed = W.ProjectFormat.parse(readBack);
    check('Projektdatei schreiben/lesen (fs read-text-file)', parsed.project.articles.length === 1 && parsed.project.cover && parsed.project.cover.design.layout === 'grid');
    check('Rückgängig/Wiederholen', (() => { app.history.commit(); app.store.removeFromBook(a.key); app.history.undo(); return app.store.book.includes(a.key); })());
    lines.push(`PROJECT-PATH ${projPath}`);
    lines.push(`EPUB-PATH ${target}`);
  } catch (e) {
    check('Ausnahme', false, String((e && e.stack) || e));
  }
  await T.core.invoke('smoke_report', { ok, report: lines.join('\n') });
})();
