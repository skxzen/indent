import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
process.chdir("apps/web/dist");
if (!process.env.TAURI_ENV_PLATFORM) {
  const policy =
    "default-src 'none'; script-src 'self' 'sha256-bhecWRd7I5q9PaRp6lCkiQOttDoQirJ2MQekbDMuhTU=' 'wasm-unsafe-eval'; frame-src 'self'; worker-src 'self' blob:; connect-src 'self' https://*.github.io https://github.com https://release-assets.githubusercontent.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'";
  writeFileSync(
    "index.html",
    readFileSync("index.html", "utf8").replace(
      "<head>",
      '<head><meta http-equiv="Content-Security-Policy" content="' +
        policy +
        '">',
    ),
  );
}
const urls = readdirSync(".", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile() && x.name !== "sw.js")
  .map((x) => x.parentPath + "/" + x.name);
const hash = createHash("sha256");
for (const url of urls) hash.update(url).update(readFileSync(url));
writeFileSync(
  "sw.js",
  `
const prefix='indent-'+self.registration.scope
const version=prefix+'-${hash.digest("hex").slice(0, 16)}'
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(urls)}))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix+'-')&&key!==version)await caches.delete(key)
 await clients.claim()
})()))
self.onmessage=e=>{if(e.data==='apply')self.skipWaiting()}
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(version).then(async c=>await c.match(e.request.mode==='navigate'?'./index.html':e.request,{ignoreVary:true})||fetch(e.request)))
})
`,
);
