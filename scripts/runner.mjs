import { chromium } from "playwright";
import { createServer } from "vite";
import { strict as assert } from "node:assert";
const server = await createServer({ root: "apps/web", server: { port: 5198 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage();
  page.on("console", (m) => console.log(m.text().slice(-300)));
  page.on("pageerror", (m) => console.log(m.message));
  await page.route("**/test.html", (route) =>
    route.fulfill({
      headers: {
        "Content-Security-Policy":
          "default-src 'self'; worker-src blob:; script-src 'self' 'wasm-unsafe-eval' 'sha256-bhecWRd7I5q9PaRp6lCkiQOttDoQirJ2MQekbDMuhTU='",
      },
      body: "<!DOCTYPE html><body>",
      contentType: "text/html",
    }),
  );
  await page.goto(server.resolvedUrls.local[0] + "test.html");
  await page.evaluate(
    async (path) => {
      window.run = (await import(path)).run;
    },
    "/@fs/" + process.cwd() + "/packages/runner/index.ts",
  );
  const run = (code, input = [], timeout = 3000) =>
    page.evaluate(
      ([code, input, timeout]) => window.run(code, input, undefined, timeout),
      [code, input, timeout],
    );
  assert.deepEqual(await run("print(input())", ["hello"]), {
    out: "hello\n",
    error: "",
  });
  assert.deepEqual(await run('print("été",end="")'), { out: "été", error: "" });
  assert.match((await run("1/0")).error, /ZeroDivisionError/);
  assert.match((await run("from js import fetch")).error, /ImportError/);
  assert.match((await run("import micropip")).error, /ModuleNotFoundError/);
  assert.equal(
    (
      await run(
        'import js;print(any(hasattr(js,k) for k in "window document localStorage indexedDB __TAURI_INTERNALS__ fetch XMLHttpRequest WebSocket postMessage".split()))',
      )
    ).out,
    "False\n",
  );
  assert.match(
    (await run('open("/etc/indent-private-test").read()')).error,
    /FileNotFoundError/,
  );
  assert.equal((await run('open("test.txt","w").write("data")')).error, "");
  assert.match(
    (await run('open("test.txt").read()')).error,
    /FileNotFoundError/,
  );
  assert.equal((await run('print("x"*10000)')).error, "OutputLimitError");
  assert.equal((await run("x".repeat(32769))).error, "InputLimitError");
  assert.equal((await run(null)).error, "InputLimitError");
  assert.equal((await run("while True: pass")).error, "TimeoutError");
  assert.equal(
    (
      await page.evaluate(async () => {
        const controller = new AbortController();
        setTimeout(() => controller.abort(), 300);
        return window.run("while True: pass", [], controller.signal);
      })
    ).error,
    "AbortError",
  );
  assert.equal(
    (
      await page.evaluate(async () => {
        const result = window.run("print(42)");
        window.postMessage({ out: "bad", error: "" }, "*");
        document
          .querySelector("iframe")
          .contentWindow.postMessage({ out: "bad", error: "" }, "*");
        return result;
      })
    ).out,
    "42\n",
  );
  assert.equal(await page.locator("iframe").count(), 0);
  // Inject a JS probe in place of Python to test actual Worker rights even if
  // a learner gains arbitrary JS in that realm. CSP and iframe stay intact.
  function probe() {
    let network = false,
      storage = false;
    try {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", "http://127.0.0.1:5198/test.html", false);
      xhr.send();
      network = true;
    } catch {}
    try {
      indexedDB.open("indent-probe");
      storage = true;
    } catch {}
    return [
      location.origin,
      network,
      storage,
      typeof document,
      typeof globalThis.__TAURI_INTERNALS__,
    ];
  }
  await page.route("**/python.js?raw*", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body:
        "export default " +
        JSON.stringify(
          "self.onmessage=()=>postMessage({out:JSON.stringify((" +
            probe.toString() +
            ')()),error:""})',
        ),
    }),
  );
  await page.reload();
  const rights = await page.evaluate(
    async (path) => (await import(path)).run(""),
    "/@fs/" + process.cwd() + "/packages/runner/index.ts",
  );
  assert.deepEqual(JSON.parse(rights.out), [
    "null",
    false,
    false,
    "undefined",
    "undefined",
  ]);
  console.log("Runner OK");
} finally {
  await browser.close();
  await server.close();
}
