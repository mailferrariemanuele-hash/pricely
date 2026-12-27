const CACHE="pricely-shell-v3";
const CORE=["/manifest.webmanifest","/pricely-icon.svg","/icon-192.png","/icon-512.png","/icon-maskable-512.png","/apple-touch-icon.png"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE);
  // Cache the real build entry and its versioned Vite assets, not API offers.
  const page=await fetch("/",{cache:"reload"});
  if(!page.ok)throw Error("Pricely shell unavailable");
  await cache.put("/",page.clone());
  const html=await page.text();
  const assets=[...new Set([...html.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/g)].map(m=>m[1]))];
  await Promise.allSettled(assets.map(asset=>cache.add(asset)));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(key=>key.startsWith("pricely-shell-")&&key!==CACHE).map(key=>caches.delete(key)));
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/api/")||["/robots.txt","/sitemap.xml"].includes(url.pathname))return;
 if(request.mode==="navigate"){
  event.respondWith((async()=>{
   try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);await cache.put("/",response.clone())}return response}
   catch{const cache=await caches.open(CACHE);return await cache.match("/")||Response.error()}
  })());return;
 }
 if(["script","style","image","font","manifest"].includes(request.destination)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const cached=await cache.match(request);if(cached)return cached;
   const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response;
  })());
 }
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 let destination=new URL("/",self.location.origin);
 try{const candidate=new URL(event.notification.data?.url||"/",self.location.origin);if(candidate.protocol==="https:"||candidate.origin===self.location.origin)destination=candidate}catch{}
 event.waitUntil(self.clients.openWindow(destination.href));
});
