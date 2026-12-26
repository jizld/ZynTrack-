// ViceTrack update and offline cache. Retain the active version until activation.
const BUILD='7.0 Beta 4.2', ROOT=self.registration.scope, PREFIX='vicetrack:'+ROOT+':', CACHE=PREFIX+BUILD;
const files=['index.html','manifest.json','icon.png','tesseract.min.js','worker.min.js','tesseract-core-lstm.js','tesseract-core-lstm.wasm','eng.traineddata'];
const urls=files.map(f=>new URL(f,ROOT).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 // The bundled scanner files are unchanged since Beta 3.
 const previous=(await caches.keys()).filter(k=>['7.0 Beta 4.1','7.0 Beta 4','7.0 Beta 3'].some(version=>k===PREFIX+version)).sort().pop();
 const old=previous?await caches.open(previous):null;
 await Promise.all(urls.map(async (url,i)=>{
  const reused=i>=3&&old?await old.match(url):null;
  if(reused?.ok)return c.put(url,reused);
  await c.add(new Request(url,{cache:'reload'}))
 }));
 const html=await (await c.match(urls[0])).text();
 if(!html.includes('name="vicetrack-build" content="'+BUILD+'"'))throw Error('Incomplete deployment');
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
 const old='zyntrack-v70b2';
 if(keys.includes(old)){let c=await caches.open(old);if(await c.match(urls[0]))await caches.delete(old)}
 await self.clients.claim()
})()));
self.addEventListener('message',e=>{
 if(e.data==='VERSION')e.ports[0]?.postMessage(BUILD);
 if(e.data==='ACTIVATE')e.waitUntil(self.skipWaiting())
});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 let url=new URL(e.request.url);url.search='';url.hash='';
 let key=url.href===ROOT?urls[0]:url.href;
 if(!urls.includes(key))return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(key)).then(r=>r||fetch(e.request)))
});
