// Réseau d'abord ; la copie du téléphone sert quand le réseau manque ou traîne plus de 4 secondes.
const C='terrain-10',F=['./','equipe.html','style.css','commun.js','agent.js','equipe.js','leaflet.js','leaflet.css','archivo.woff2']
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))})
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return
  const net=fetch(r).then(async x=>{if(x.ok)(await caches.open(C)).put(r,x.clone());return x})
  e.respondWith((async()=>{const c=await caches.match(r);if(!c)return net
    return Promise.race([net.catch(()=>c),new Promise(f=>setTimeout(()=>f(c),4000))])})())
})
