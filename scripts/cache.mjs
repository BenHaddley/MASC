import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true }).filter(
  (f) =>
    statSync('dist/' + f).isFile() &&
    !f.endsWith('.ttf') &&
    !f.endsWith('.woff') &&
    f !== 'sw.js' &&
    !f.startsWith('toolchain-') &&
    !/^assets\/(Monaco-|editor\.worker-)/.test(f) &&
    !f.startsWith('reference/') &&
    !f.endsWith('.glb'),
)
const key =
  'masc-v2-' +
  createHash('sha256')
    .update(Buffer.concat(files.map((f) => readFileSync('dist/' + f))))
    .digest('hex')
    .slice(0, 12)
writeFileSync(
  'dist/sw.js',
  `
const KEY='${key}';
const list=${JSON.stringify(['./', ...files])}
self.addEventListener('install',e=>e.waitUntil(caches.open(KEY).then(c=>c.addAll(list.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('masc-')&&k!==KEY).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET' && e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(KEY).then(async c=>(await c.match(e.request,{ignoreSearch:true,ignoreVary:true}))||fetch(e.request).then(res=>{
   if(res.ok && (e.request.url.includes('/toolchain-')||e.request.url.endsWith('.glb')||e.request.url.includes('/assets/Monaco-')||e.request.url.includes('/assets/editor.worker-')||e.request.url.includes('/reference/'))) c.put(e.request,res.clone()).catch(()=>{})
   return res
 })))
})`,
)
