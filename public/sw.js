const CACHE="pricely-shell-v2";
const SHELL=["/","/manifest.webmanifest","/pricely-icon.svg"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/api/"))return;
 if(request.mode==="navigate"){event.respondWith(fetch(request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put("/",copy));return response}).catch(()=>caches.match("/")||Response.error()));return}
 if(["script","style","image","font"].includes(request.destination)){event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy))}return response})))}
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 let destination=new URL("/",self.location.origin);
 try{const candidate=new URL(event.notification.data?.url||"/",self.location.origin);if(candidate.protocol==="https:"||candidate.origin===self.location.origin)destination=candidate}catch{}
 event.waitUntil(self.clients.openWindow(destination.href));
});
