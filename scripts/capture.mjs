import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync(".ui-review", { recursive: true });
const b = await chromium.launch();
const p = await b.newPage();
p.on("pageerror", console.error);
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(-200));
});
await p.goto("http://127.0.0.1:5173/");
for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [1024, 768],
  [360, 740],
]) {
  await p.setViewportSize({ width, height });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(600);
  await p.screenshot({ path: ".ui-review/home" + width + ".png" });
}
await b.close();
