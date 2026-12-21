import { chromium } from "playwright";
import { createServer } from "vite";
import { readFileSync } from "node:fs";
const server = await createServer({
  root: "apps/web",
  server: { port: 5197, hmr: false, optimizeDeps: { noDiscovery: true } },
});
await server.listen();
const browser = await chromium.launch({
  args: ["--js-flags=--wasm-num-compilation-tasks=2"],
});
const tasks = [];
for (const m of JSON.parse(readFileSync("content/python.json")).modules)
  for (const l of m.lessons) {
    tasks.push([l.id, l.example, []]);
    for (const x of l.exercises) {
      if (x.type === "predict") tasks.push([x.id, x.starter, [], x.solution]);
      if (x.type === "order")
        tasks.push([
          x.id,
          x.solution
            .split(",")
            .map((i) => x.options[+i].fr)
            .join("\n"),
          [],
        ]);
      for (const t of x.tests) tasks.push([x.id, x.solution, t.input, t.out]);
      if (x.type === "bug")
        tasks.push([x.id, x.starter, x.tests[0].input, x.tests[0].out, true]);
    }
  }
let n = 0;
try {
  await Promise.all(
    [1].map(async () => {
      const page = await browser.newPage();
      await page.route("**/test.html", (route) =>
        route.fulfill({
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
      while (tasks.length) {
        const [id, code, input, out, wrong] = tasks.shift();
        const r = await page.evaluate(
          ([code, input]) => window.run(code, input, undefined, 10000),
          [code, input],
        );
        if (
          (!r.error && (out === undefined || r.out.trim() === out.trim())) ===
          !!wrong
        ) {
          console.error(id, input, r, out);
          process.exitCode = 1;
        }
        if (++n % 50 === 0) console.log(n);
      }
    }),
  );
  console.log(n, "cases");
} finally {
  await browser.close();
  await server.close();
}
