#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod db;
mod updater;
use std::{io::Write, sync::Mutex};
use tauri::Manager;

#[tauri::command]
async fn export_backup(data: String) -> Result<bool, String> {
    db::validate(&data)?;
    let Some(file) = rfd::AsyncFileDialog::new()
        .set_file_name("Indent.json")
        .add_filter("JSON", &["json"])
        .save_file()
        .await
    else {
        return Ok(false);
    };
    let path = file.path();
    if path.extension().and_then(|s| s.to_str()) != Some("json") {
        return Err("expected .json".into());
    }
    let mut tmp =
        tempfile::NamedTempFile::new_in(path.parent().ok_or("path")?).map_err(|e| e.to_string())?;
    tmp.write_all(data.as_bytes()).map_err(|e| e.to_string())?;
    tmp.as_file().sync_all().map_err(|e| e.to_string())?;
    tmp.persist(path).map_err(|e| e.to_string())?;
    Ok(true)
}

fn main() {
    let context = tauri::generate_context!();
    let mut builder = tauri::Builder::default();
    if context.config().plugins.0.contains_key("updater") {
        builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
    }
    builder
        .setup(|app| {
            let dir = app.path().app_local_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let mut db = rusqlite::Connection::open(dir.join("indent.sqlite"))?;
            db::migrate(&mut db)?;
            app.manage(db::Store(Mutex::new(db)));
            Ok(())
        })
        .manage(updater::Download::default())
        .invoke_handler(tauri::generate_handler![
            db::load,
            db::save,
            export_backup,
            updater::updater_enabled,
            updater::update,
            updater::cancel_update
        ])
        .run(context)
        .expect("Indent");
}
