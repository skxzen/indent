import { chromium } from "playwright";
import { preview } from "vite";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const server = await preview({
  root: "apps/web",
  preview: { host: "127.0.0.1", port: 4219 },
});
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await c.newPage(),
  errors = [];
p.setDefaultTimeout(12000);
p.on("pageerror", (e) => errors.push(String(e)));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(-300));
});
p.on("dialog", (d) => d.accept());
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const go = (path) => p.locator('nav a[href="#/' + path + '"]').click();
const key = (k) => p.keyboard.press(k);
const code = async (text) => {
  await p.locator(".monaco-editor .view-lines").first().click();
  await key("ControlOrMeta+a");
  await p.keyboard.insertText(text);
};
mkdirSync(".ui-review", { recursive: true });
async function capture(name) {
  for (const [width, height] of [
    [390, 844],
    [1024, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflow " + width,
    );
    await p.screenshot({ path: ".ui-review/" + name + width + ".png" });
  }
}
try {
  await p.goto(server.resolvedUrls.local[0]);
  await click("15");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForFunction(
    () => navigator.serviceWorker.controller?.state === "activated",
  );
  p.on("requestfailed", (r) => console.error("failed", r.url(), r.failure()));
  await c.setOffline(true);
  await p.reload();
  await capture("home");
  await click("Commencer");
  await capture("lesson");
  await p.locator(".option").first().focus();
  await key("Enter");
  await click("Vérifier");
  await click("Indice");
  await p.locator(".no").waitFor();
  await p.reload();
  await p.locator(".option[aria-pressed=true]").waitFor();
  const ls = JSON.parse(readFileSync("content/python.json")).modules[0].lessons;
  for (const [i, l] of ls.slice(0, 3).entries()) {
    if (i) await click("Continuer");
    for (const x of l.exercises) {
      console.log(x.id, x.type);
      if (x.options.length && x.type !== "order") {
        for (const n of x.solution.split(","))
          await p.locator(".option").nth(+n).click();
      } else if (x.type === "order")
        await p
          .getByLabel("Monter")
          .last()
          .click()
          .then(() => p.getByLabel("Monter").nth(1).click());
      else if (x.type === "predict")
        await p.locator("textarea").fill(x.solution);
      else {
        await code(x.id === "py1-1-4" ? 'print("Tic\\nTac")' : x.solution);
        if (x.type === "gap") await capture("editor");
      }
      await click(x.tests.length ? "Exécuter" : "Vérifier");
      await p.locator(".yes").waitFor();
      await click("Continuer");
    }
  }
  await p.getByText("195 XP").waitFor();
  await go("review");
  await capture("review");
  await go("play");
  await code("print(6 * 7)");
  await key("ControlOrMeta+Enter");
  await p.getByRole("log").filter({ hasText: "42" }).waitFor();
  await capture("play");
  await go("stats");
  await capture("stats");
  await go("awards");
  await capture("badges");
  await go("settings");
  await click("Thème clair");
  await p.locator("header select").selectOption("en");
  await capture("settings");
  const download = p.waitForEvent("download");
  await click("Export JSON");
  const file = await (await download).path();
  await p
    .locator("input[type=file]")
    .last()
    .setInputFiles("content/community.json");
  await click("Confirm");
  await p.getByText(/Unofficial course/).waitFor();
  await go("settings");
  await p.locator("input[type=file]").first().setInputFiles(file);
  await click("Confirm restore");
  await click("Confirm");
  await p.getByText("195 XP").waitFor();
  await capture("light");
  await p.reload();
  await p.getByText("195 XP").waitFor();
  await p.clock.setFixedTime(new Date(Date.now() + 86400000));
  await go("review");
  await p.getByRole("button", { name: /First output.*1.*5 XP/ }).click();
  await p.locator(".option").nth(1).click();
  await click("Check");
  await click("Continue");
  await p.getByText("200 XP").waitFor();
  await go("settings");
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await p.getByText(/Could not complete/).waitFor();
  await click("Reset");
  await click("Cancel");
  await p.getByText("200 XP").waitFor();
  await click("Reset");
  await click("Confirm");
  await p.getByText("0 XP", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Offline E2E OK");
} catch (e) {
  console.error(
    errors,
    await p
      .locator("body")
      .innerText()
      .then((s) => s.slice(-600)),
  );
  throw e;
} finally {
  await b.close();
  await server.close();
}
