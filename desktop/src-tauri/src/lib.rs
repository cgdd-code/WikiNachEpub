//! Desktop-Hülle für WikiNachEpub. Die gesamte Anwendung ist die Single-File-Web-App
//! (desktop/dist/index.html = Kopie von WikiNachEpub.html). Rust stellt nur das Fenster
//! sowie die Plugins für den Speichern-Dialog, das Schreiben der EPUB-Datei und das Öffnen
//! von Links im Standardbrowser bereit (siehe Platform.saveFile/openUrl in WikiNachEpub.html).
//!
//! Smoke-Test: Ist die Umgebungsvariable W2E_SMOKE_TEST gesetzt, führt die App nach dem
//! Laden src/smoke.js aus (API, Bilder, Schriften, Cover, EPUB-Export, Dateischreiben),
//! gibt das Ergebnis auf stdout (und ggf. in die Datei W2E_SMOKE_TEST=<Pfad>) aus und
//! beendet sich mit Exit-Code 0 (ok) bzw. 1.

use tauri::webview::PageLoadEvent;

const SMOKE_JS: &str = include_str!("smoke.js");

#[tauri::command]
fn smoke_report(app: tauri::AppHandle, ok: bool, report: String) {
    // Nur im Smoke-Test wirksam: im Normalbetrieb darf kein Skript die App hierüber beenden.
    if std::env::var_os("W2E_SMOKE_TEST").is_none() {
        return;
    }
    let text = format!("{report}\nSMOKE-RESULT: {}\n", if ok { "OK" } else { "FAIL" });
    print!("{text}");
    // Windows-GUI-Programme haben keine Konsole: enthält W2E_SMOKE_TEST einen Pfad,
    // wird der Bericht zusätzlich dorthin geschrieben (genutzt von der CI).
    if let Ok(path) = std::env::var("W2E_SMOKE_TEST") {
        if path.len() > 1 {
            let _ = std::fs::write(&path, &text);
        }
    }
    app.exit(if ok { 0 } else { 1 });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let smoke = std::env::var("W2E_SMOKE_TEST").is_ok();
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![smoke_report])
        .on_page_load(move |webview, payload| {
            if smoke && payload.event() == PageLoadEvent::Finished {
                let _ = webview.eval(SMOKE_JS);
            }
        })
        .run(tauri::generate_context!())
        .expect("WikiNachEpub konnte nicht gestartet werden");
}
