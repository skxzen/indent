fn main() {
    let manifest = tauri_build::AppManifest::new().commands(&[
        "load",
        "save",
        "export_backup",
        "updater_enabled",
        "update",
        "cancel_update",
    ]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest)).unwrap();
}
