// Réseau d'abord ; la copie du téléphone sert quand le réseau manque ou traîne plus de 3 secondes ; les fichiers suivants viennent alors tout de suite de la copie.
let lent=0
const C='terrain-18',F=['./','equipe.html','style.css','commun.js','agent.js','equipe.js','leaflet.js','leaflet.css','archivo.woff2']
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))})
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return
  let fini=false;const net=fetch(r).then(async x=>{fini=true;if(x.ok)(await caches.open(C)).put(r,x.clone());return x})
  e.respondWith((async()=>{const c=await caches.match(r);if(!c)return net
    if(Date.now()-lent<20000){e.waitUntil(net.catch(()=>{}));return c}
    return Promise.race([net.catch(()=>{lent=Date.now();return c}),new Promise(f=>setTimeout(()=>{f(c)},3000)).then(c=>{if(!fini)lent=Date.now();return c})])})())
})
