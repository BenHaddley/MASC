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
    !f.startsWith('narration/course/') &&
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
// Media players request byte ranges, even for a short offline narration.
async function serveCached(request,response){
 if(!request.url.endsWith('.mp3'))return response
 const range=/^bytes=([0-9]+)-([0-9]*)$/.exec(request.headers.get('range')||'')
 if(!range)return response
 const blob=await response.blob()
 const start=Number(range[1]),end=Math.min(blob.size-1,range[2]?Number(range[2]):blob.size-1)
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}})
 return new Response(blob.slice(start,end+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+blob.size,
   'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'
 }})
}
self.addEventListener('install',e=>e.waitUntil(caches.open(KEY).then(c=>c.addAll(list.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('masc-')&&k!==KEY).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET' && e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(KEY).then(async c=>{
   const cached=await c.match(e.request,{ignoreSearch:true,ignoreVary:true})
   if(cached)return serveCached(e.request,cached)
   return fetch(e.request).then(res=>{
   if(res.status===200 && (e.request.url.includes('/narration/course/')||e.request.url.includes('/toolchain-')||e.request.url.endsWith('.glb')||e.request.url.includes('/assets/Monaco-')||e.request.url.includes('/assets/editor.worker-')||e.request.url.includes('/reference/'))) c.put(e.request,res.clone()).catch(()=>{})
   return res
 })}))
})`,
)
