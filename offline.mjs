// Build a cache manifest from the actual release, including all local speech clips.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => (f.parentPath + "/" + f.name).replaceAll("\\", "/").slice(4))
  .sort();
const version = createHash("sha256");
for (const f of files) version.update(f).update(readFileSync("dist" + f));
writeFileSync(
  "dist/sw.js",
  `
const key='swalpa-'+${JSON.stringify(version.digest("hex").slice(0, 16))}
const files=${JSON.stringify(files)}
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('swalpa-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url)
 const path=u.pathname==='/'?'/index.html':u.pathname
 if(u.origin===self.location.origin&&event.request.method==='GET'&&files.includes(path)){
 event.respondWith(caches.open(key).then(async cache=>(await cache.match(path))||fetch(event.request)))
 }
})
`,
);
