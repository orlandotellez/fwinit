/*
 * fwinit Studio desktop shell: starts the sidecar, exposes its connection
 * info and the native folder picker to the launcher webview.
 */

mod sidecar;

use sidecar::{SidecarState, StudioInfo};
use tauri::{RunEvent, State, WindowEvent};
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
fn studio_info(state: State<'_, SidecarState>) -> StudioInfo {
    state.snapshot()
}

#[tauri::command]
async fn pick_folder(app: tauri::AppHandle) -> Option<String> {
    tauri::async_runtime::spawn_blocking(move || {
        let selected = app.dialog().file().blocking_pick_folder()?;
        let path = selected.into_path().ok()?;
        Some(path.to_string_lossy().into_owned())
    })
    .await
    .ok()
    .flatten()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(SidecarState::default())
        .invoke_handler(tauri::generate_handler![studio_info, pick_folder])
        .setup(|app| {
            sidecar::launch(app.handle());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while running fwinit Studio")
        .run(|app, event| match event {
            RunEvent::Exit => sidecar::shutdown(app),
            RunEvent::WindowEvent {
                event: WindowEvent::Destroyed,
                ..
            } => sidecar::shutdown(app),
            _ => {}
        });
}
