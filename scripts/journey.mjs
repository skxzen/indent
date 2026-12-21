import { preview } from "vite";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const server = await preview({
  root: "apps/web",
  preview: { host: "127.0.0.1", port: 4251 },
});
const browser = await chromium.launch({
  args: ["--js-flags=--wasm-num-compilation-tasks=2"],
});
const page = await browser.newPage();
page.setDefaultTimeout(20000);
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const click = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
try {
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(
    () => navigator.serviceWorker.controller?.state === "activated",
  );
  await page.context().setOffline(true);
  const course = JSON.parse(readFileSync("content/python.json"));
  let count = 0;
  for (const m of course.modules) {
    for (const l of m.lessons) {
      await click(count ? "Continuer" : "Commencer");
      await page
        .getByRole("heading", { name: l.title.fr, exact: true })
        .waitFor();
      for (const x of l.exercises) {
        if (x.type === "order") {
          const indices = x.options.map((_, i) => String(i));
          for (const [i, k] of x.solution.split(",").entries()) {
            for (let j = indices.indexOf(k); j > i; j--) {
              await page.getByLabel("Monter").nth(j).click();
              indices.splice(j - 1, 0, ...indices.splice(j, 1));
            }
          }
        } else if (x.options.length) {
          for (const k of x.solution.split(","))
            await page.locator(".option").nth(+k).click();
        } else if (x.type === "predict")
          await page.locator("textarea").fill(x.solution);
        else {
          await page.locator(".monaco-editor .view-lines").first().click();
          await page.keyboard.press("ControlOrMeta+a");
          await page.evaluate((text) => {
            const data = new DataTransfer();
            data.setData("text/plain", text);
            document.activeElement.dispatchEvent(
              new ClipboardEvent("paste", {
                clipboardData: data,
                bubbles: true,
                cancelable: true,
              }),
            );
          }, x.solution);
        }
        await click(x.tests.length ? "Exécuter" : "Vérifier");
        await page.locator(".yes").waitFor();
        await click("Continuer");
        count++;
      }
      console.log(l.id, count);
    }
  }
  await page.reload();
  await page.getByText("3200 XP").waitFor();
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(errors, (await page.locator("body").innerText()).slice(-900));
  throw e;
} finally {
  await browser.close();
  await server.close();
}
