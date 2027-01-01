// Les données sont chiffrées : la clé n'existe que dans le lien envoyé, après le « # ».
const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const duree=m=>m<60?`${m} min`:`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`
const heure=t=>{const d=new Date(t);return`${d.getHours()} h ${String(d.getMinutes()).padStart(2,'0')}`}
const metres=m=>m<1000?`${Math.round(m/10)*10||10} m`:`${(m/1000).toFixed(1).replace('.',',')} km`
// Écart au temps prévu. Moins de cinq minutes : on ne le compte pas.
const ecart=(reel,prevu)=>{const d=Math.round(prevu-reel);return Math.abs(d)<5?'dans le temps prévu':`${duree(Math.abs(d))} ${d>0?'plus vite que':'de plus que'} prévu`}
const LIBRE=d=>Math.max(0,270-d.min) // minutes qui devraient rester pour le ratissage, sortie de 4 h 30 au plus
const PAUSE=45,COUP=.5 // minutes : au-delà, l'arrêt compte comme une pause ; coup d'œil sur un panneau vide
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const tuiles=c=>{L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(c);c.attributionControl.setPrefix('')}
async function dechiffrer(o,cle){const b=new Uint8Array(o),k=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(cle));return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']),b.slice(12))))}
async function ouvrir(garde){
  // Certaines messageries ajoutent du texte après le lien : on ne lit que la partie connue.
  const m=x=>x.match(/^#?(\d)-([A-Za-z0-9]{20})(?![A-Za-z0-9])(?:-(\d))?(?:-([0-9a-z]+))?(?:-([0-9a-z]+))?/),[,id,cle,jour,suite,temps]=m(location.hash)||(location.hash.length>1?null:m(lire(garde,'')))||[]
  if(!id)throw Error('lien')
  const r=await fetch(`d/${id}.bin`);if(!r.ok)throw Error('reseau')
  const o=await r.arrayBuffer();let D;try{D=await dechiffrer(o,cle)}catch{throw Error('lien')}
  ecrire(garde,`${id}-${cle}`)
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>caches.open('terrain-13')).then(c=>c.add(`d/${id}.bin`)).catch(()=>{})
  return{D,id,cle,suite,temps,jour:+jour||0}
}
const refus=e=>{document.body.innerHTML=`<main class="refus"><h1>${e.message==='lien'?'Lien incomplet':'Pas de réseau'}</h1><p>${e.message==='lien'?'Ouvre le lien complet reçu sur WhatsApp, sans le recopier à la main.':'La page n’a pas pu se charger. Vérifie ta connexion, puis recharge.'}</p><button class="plein" onclick="location.reload()">Recharger</button></main>`}
async function copier(t){
  try{await navigator.clipboard.writeText(t);return true}catch{}
  const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();return ok
}
let fin;function dire(t,annuler){const m=$('#mot');m.innerHTML=`<span>${esc(t)}</span>`;if(annuler){const b=document.createElement('button');b.textContent='Annuler';b.onclick=()=>{m.hidden=true;annuler()};m.append(b)}m.hidden=false;clearTimeout(fin);fin=setTimeout(()=>m.hidden=true,annuler?7000:2600)}
