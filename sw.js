
const prefix='indent-'+self.registration.scope
const version=prefix+'-6a81f7fe72f4aa7f'
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(c=>c.addAll(["./NOTICE.txt","./icon.svg","./indent-192.png","./indent-512.png","./index.html","./manifest.webmanifest","assets/Editor-B2aUIjoB.css","assets/Editor-d7ANbGjg.js","assets/codicon-ngg6Pgfi.ttf","assets/drag-measure-DRXHrGe2.js","assets/editor.worker-B0WtUO92.js","assets/index-BSVdiFIM.css","assets/index-CFqfYSZ7.js","assets/layout-fetched-D-e-o_mR.js","assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","assets/manrope-greek-wght-normal-DYTlBpHj.woff2","assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","assets/measure-Ch6K_V78.js","assets/python-Bv7WivAW.js","assets/rolldown-runtime-BLXQ4ufn.js","python/0.29.5/pyodide-lock.json","python/0.29.5/pyodide.asm.js","python/0.29.5/pyodide.asm.wasm","python/0.29.5/pyodide.js","python/0.29.5/python_stdlib.zip"]))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix+'-')&&key!==version)await caches.delete(key)
 await clients.claim()
})()))
self.onmessage=e=>{if(e.data==='apply')self.skipWaiting()}
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(version).then(async c=>await c.match(e.request.mode==='navigate'?'./index.html':e.request,{ignoreVary:true})||fetch(e.request)))
})
