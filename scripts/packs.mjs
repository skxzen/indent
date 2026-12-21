import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const url = "https://indent-test.github.io/pack.json";
process.env.VITE_PACK_KEY = Buffer.from(
  publicKey.export({ format: "jwk" }).x,
  "base64url",
).toString("base64");
process.env.VITE_PACK_URL = url;
const course = JSON.parse(readFileSync("content/python.json"));
course.version = "1.0.1";
const payload = JSON.stringify({ engine: 1, course });
const signature = sign(null, Buffer.from(payload), privateKey).toString(
  "base64",
);
const server = await createServer({
  root: "apps/web",
  server: { port: 5234, hmr: false },
});
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const settings = () => page.locator('nav a[href="#/settings"]').click();
  let valid = false;
  await page.route(url, (r) =>
    r.fulfill({
      json: { signature, payload: valid ? payload : payload + " " },
    }),
  );
  await page.goto(server.resolvedUrls.local[0]);
  await click("Commencer");
  await page.locator(".option").nth(1).click();
  await click("Vérifier");
  await page.getByText("10 XP").waitFor();
  await settings();
  await click("Chercher une mise à jour");
  await page.getByText(/Opération refusée.*Signature/).waitFor();
  await page.getByText("Python · 1.0.0").waitFor();
  valid = true;
  await click("Chercher une mise à jour");
  await click("Confirmer");
  await page.getByText("Mon parcours").waitFor();
  await page.reload();
  await settings();
  await page.getByText("Python · 1.0.1").waitFor();
  await click("Revenir à la version 1.0.0");
  await page.getByText("Mon parcours").waitFor();
  await settings();
  await page.getByText("Python · 1.0.0").waitFor();
  await page.getByText("10 XP").waitFor();
  console.log("Pack integrity, persistence, rollback OK");
} finally {
  await browser.close();
  await server.close();
}
