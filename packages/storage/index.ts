import { isTauri, invoke } from "@tauri-apps/api/core";
import { openDB } from "idb";
import { schema, fresh, type State } from "../core/index.ts";
export const native = isTauri();
const db = native
  ? null
  : openDB("indent", 1, {
      upgrade(db) {
        db.createObjectStore("profiles");
      },
    });
let previous: string | null = null;
export async function load() {
  previous = db
    ? ((await (await db).get("profiles", "current")) ?? null)
    : await invoke<string | null>("load");
  return previous === null ? fresh() : schema.parse(JSON.parse(previous));
}
export function serialize(s: State) {
  const data = JSON.stringify(s);
  if (new Blob([data]).size > 8388608) throw Error("8 MiB");
  return data;
}
let queue = Promise.resolve();
export function save(s: State) {
  queue = queue.then(async () => {
    const data = serialize(s);
    if (data === previous) return;
    if (db) {
      const tx = (await db).transaction("profiles", "readwrite");
      if (((await tx.store.get("current")) ?? null) !== previous) {
        await tx.done;
        throw Error("Conflict");
      }
      await tx.store.put(data, "current");
      await tx.done;
    } else await invoke("save", { data, previous });
    previous = data;
  });
  return queue;
}
export async function backup(s: State) {
  const data = serialize(s);
  if (native) return invoke<boolean>("export_backup", { data });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  a.download = "indent-" + Date.now() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return true;
}
