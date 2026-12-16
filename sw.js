const base = self.registration.scope;
const cacheName = 'wuji:' + base + ':1';
const home = new URL('index.html',base).href;
const files = ['index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'].map(path=>new URL(path,base).href);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  url.search='';
  const key=url.href===base ? home : url.href;
  if(!files.includes(key)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try {
      const response=await fetch(request);
      if(response.ok && !response.redirected && !new URL(request.url).search){
        try { await cache.put(key,response.clone()); } catch {}
      }
      if(response.status<500) return response;
      return await cache.match(key) || response;
    } catch {
      return await cache.match(key) || Response.error();
    }
  })());
});
