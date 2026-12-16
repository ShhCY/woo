const base = self.registration.scope;
const prefix = 'wuji:' + base + ':';
const cacheName = prefix + 'navigation-r5';
const home = new URL('index.html',base).href;
const assets = ['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'].map(x=>new URL(x,base).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  const page=await fetch(home,{cache:'reload'});
  if(!page.ok || !page.headers.get('content-type')?.includes('text/html')) throw Error('index.html');
  await cache.put(home,page);
  await Promise.allSettled(assets.map(url=>cache.add(new Request(url,{cache:'reload'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name.startsWith(prefix) && name!==cacheName) await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  url.search='';
  const key=url.href===base?home:url.href;
  if(key!==home && !assets.includes(key)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try {
      const response=await fetch(request,{cache:'no-cache',signal:self.AbortSignal?.timeout?.(6500)});
      if(response.ok && !response.redirected && !new URL(request.url).search){
        try {await cache.put(key,response.clone())} catch {}
      }
      if(response.status<500) return response;
      return await cache.match(key)||response;
    } catch {
      return await cache.match(key)||Response.error();
    }
  })());
});
