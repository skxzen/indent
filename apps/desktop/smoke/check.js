import { invoke } from "@tauri-apps/api/core";
import { run } from "../../../packages/runner/index.ts";
async function check() {
  let previous = await invoke("load");
  async function record(results) {
    const data = JSON.stringify(results);
    document.body.textContent = data;
    await invoke("save", { data, previous });
    previous = data;
  }
  await record({ phase: "Start" });
  const py = await run("print(int(input())*7)", ["6"], undefined, 10000);
  await record({ py });
  const boundary = await run(
    'import js\nprint(hasattr(js, "__TAURI_INTERNALS__"),hasattr(js, "document"),hasattr(js, "fetch"))',
  );
  const timeout = await run("while True: pass", [], undefined, 2000);
  const recover = await run("print(123)");
  await record({
    py,
    boundary,
    timeout,
    recover,
    stamp: Date.now(),
    done: true,
  });
}
check().catch((e) => {
  document.body.textContent = String(e);
});
