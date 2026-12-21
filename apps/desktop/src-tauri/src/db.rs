use rusqlite::{Connection, TransactionBehavior};
use std::sync::Mutex;
use tauri::State;

pub struct Store(pub Mutex<Connection>);

pub fn migrate(db: &mut Connection) -> Result<(), String> {
    let tx = db
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(err)?;
    let version: i64 = tx
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .map_err(err)?;
    match version {
        0 => tx.execute_batch(include_str!("../001.sql")).map_err(err)?,
        1 => {}
        _ => return Err("unknown database version".into()),
    }
    tx.commit().map_err(err)
}

fn err(e: rusqlite::Error) -> String {
    e.to_string()
}

pub fn validate(data: &str) -> Result<(), String> {
    if data.len() > 8 * 1024 * 1024
        || !matches!(serde_json::from_str(data), Ok(serde_json::Value::Object(_)))
    {
        return Err("invalid snapshot".into());
    }
    Ok(())
}

impl Store {
    fn read(&self) -> Result<Option<String>, String> {
        self.0
            .lock()
            .map_err(|_| "lock")?
            .query_row("SELECT data FROM profile WHERE id=1", [], |r| r.get(0))
            .map_err(err)
    }
    fn write(&self, data: &str, previous: Option<&str>) -> Result<(), String> {
        validate(data)?;
        let rows = self
            .0
            .lock()
            .map_err(|_| "lock")?
            .execute(
                "UPDATE profile SET data=?1 WHERE id=1 AND data IS ?2",
                (data, previous),
            )
            .map_err(err)?;
        if rows != 1 {
            return Err("conflict".into());
        }
        Ok(())
    }
}

#[tauri::command]
pub async fn load(store: State<'_, Store>) -> Result<Option<String>, String> {
    store.read()
}

#[tauri::command]
pub async fn save(
    store: State<'_, Store>,
    data: String,
    previous: Option<String>,
) -> Result<(), String> {
    store.write(&data, previous.as_deref())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cas_survives_reopen() {
        let dir = tempfile::tempdir().unwrap();
        let db = || {
            let mut db = Connection::open(dir.path().join("test.db")).unwrap();
            migrate(&mut db).unwrap();
            Store(Mutex::new(db))
        };
        let first = db();
        let second = db();
        assert_eq!(first.read().unwrap(), None);
        first.write("{}", None).unwrap();
        assert_eq!(second.write("{}", None).unwrap_err(), "conflict");
        assert!(first.write("null", Some("{}")).is_err());
        let next = r#"{"xp":10}"#;
        second.write(next, Some("{}")).unwrap();
        assert!(first.write("{}", Some("{}")).is_err());
        drop((first, second));
        assert_eq!(db().read().unwrap().as_deref(), Some(next));
    }
    #[test]
    fn refuse_future_db() {
        let mut db = Connection::open_in_memory().unwrap();
        db.execute_batch("PRAGMA user_version = 2").unwrap();
        assert!(migrate(&mut db).is_err());
    }
}
