use futures_util::future::{AbortHandle, Abortable};
use std::{sync::Mutex, time::Duration};
use tauri::{AppHandle, State};
use tauri_plugin_updater::UpdaterExt;

#[derive(Default)]
pub struct Download(Mutex<Option<AbortHandle>>);

#[tauri::command]
pub fn updater_enabled(app: AppHandle) -> bool {
    app.config().plugins.0.contains_key("updater")
}

#[tauri::command]
pub fn cancel_update(download: State<'_, Download>) -> Result<(), String> {
    if let Some(task) = download.0.lock().map_err(|_| "lock")?.as_ref() {
        task.abort()
    }
    Ok(())
}

fn github(url: &reqwest::Url) -> bool {
    url.scheme() == "https"
        && url.port().is_none()
        && matches!(
            url.host_str(),
            Some(
                "github.com"
                    | "release-assets.githubusercontent.com"
                    | "objects.githubusercontent.com"
            )
        )
}

async fn fetch(app: &AppHandle) -> Result<Option<(tauri_plugin_updater::Update, Vec<u8>)>, String> {
    let updater = app
        .updater_builder()
        .timeout(Duration::from_secs(20))
        .configure_client(|c| {
            c.redirect(reqwest::redirect::Policy::custom(|r| {
                if r.previous().len() < 5 && github(r.url()) {
                    r.follow()
                } else {
                    r.stop()
                }
            }))
        })
        .build()
        .map_err(|e| e.to_string())?;
    let Some(mut item) = updater.check().await.map_err(|e| e.to_string())? else {
        return Ok(None);
    };
    if !github(&item.download_url) {
        return Err("invalid host".into());
    }
    item.timeout = Some(Duration::from_secs(300));
    let bytes = item
        .download(|_, _| {}, || {})
        .await
        .map_err(|e| e.to_string())?;
    Ok(Some((item, bytes)))
}

#[tauri::command]
pub async fn update(
    app: AppHandle,
    download: State<'_, Download>,
    en: bool,
) -> Result<&'static str, String> {
    if !updater_enabled(app.clone()) {
        return Err("disabled".into());
    }
    let (handle, registration) = AbortHandle::new_pair();
    {
        let mut active = download.0.lock().map_err(|_| "lock")?;
        if active.is_some() {
            return Err("busy".into());
        }
        *active = Some(handle);
    }
    let result = Abortable::new(fetch(&app), registration).await;
    download.0.lock().map_err(|_| "lock")?.take();
    let Ok(result) = result else {
        return Ok("cancel");
    };
    let Some((item, bytes)) = result? else {
        return Ok("current");
    };
    let prompt = if en {
        "Install and restart now?"
    } else {
        "Installer et redémarrer maintenant ?"
    };
    let answer = rfd::AsyncMessageDialog::new()
        .set_title("Indent")
        .set_description(format!("Indent {}\n{prompt}", item.version))
        .set_buttons(rfd::MessageButtons::OkCancel)
        .show()
        .await;
    if answer != rfd::MessageDialogResult::Ok {
        return Ok("cancel");
    }
    item.install(bytes).map_err(|e| e.to_string())?;
    app.restart()
}

#[test]
fn restrict_downloads() {
    assert!(github(&"https://github.com/me/repo".parse().unwrap()));
    for url in [
        "http://github.com",
        "https://github.com.test",
        "https://github.com@example.org",
        "https://github.com:9090",
    ] {
        assert!(!github(&url.parse().unwrap()));
    }
}
