let D,A,etat,jour,P,vu,carte,couche,point
// L'avancement est rangé par code de panneau (une nouvelle version de la page ne l'efface pas) et gardé à trois endroits
// à chaque geste : mémoire du navigateur, base du navigateur, adresse de la page. Un seul suffit pour tout retrouver.
const cle=()=>'terrain-etat-'+A.id
const SIGNES={fait:1,vide:2,introuvable:3},NOMS=[,'fait','vide','introuvable'];let CODES,SOMME,base
const resume=()=>SOMME+CODES.reduce((n,k)=>n*4n+BigInt(SIGNES[etat.p[k]?.s]||0),1n).toString(36)
function depuisLien(t){
  if(!t?.startsWith(SOMME)||!/^[0-9a-z]+$/.test(t))return 0
  let n=0n,pris=0;for(const c of t.slice(SOMME.length))n=n*36n+BigInt(parseInt(c,36))
  for(let i=CODES.length-1;i>=0;i--){const s=NOMS[Number(n%4n)];n/=4n;if(s&&!etat.p[CODES[i]]){etat.p[CODES[i]]={s,t:0};pris++}}
  return pris
}
const adresse=()=>`${location.href.split('#')[0]}#${A.id}-${A.cle}-${jour}-${resume()}`
const ranger=o=>new Promise((ok,non)=>{const q=indexedDB.open('terrain',1);q.onupgradeneeded=()=>q.result.createObjectStore('etat');q.onerror=()=>non(q.error);q.onsuccess=()=>{base=q.result;ok(o())}})
const enBase=f=>new Promise((ok,non)=>{const t=base.transaction('etat','readwrite'),q=f(t.objectStore('etat'));t.oncomplete=()=>ok(q.result);t.onerror=()=>non(t.error)})
function garder(){
  etat.maj=Date.now();ecrire(cle(),etat);history.replaceState(null,'',adresse())
  const local=lire(cle(),{}).maj===etat.maj
  if(base)enBase(b=>b.put(JSON.parse(JSON.stringify(etat)),cle())).catch(()=>alerte(local));else alerte(local)
}
const alerte=ok=>{$('#alerte').hidden=ok}
// Un autre onglet, ou un retour d'appel : on reprend toujours l'avancement le plus récent.
function reprendre(){const x=lire(cle(),null);if(x?.p&&x.maj>(etat.maj||0)){etat=x;const k=P[vu].k;P=D.j[jour].p;const i=P.findIndex(y=>!e(y.k));aller(e(k)&&i>=0?i:vu)}}
addEventListener('storage',x=>x.key===cle()&&reprendre());addEventListener('pageshow',()=>etat&&P&&reprendre())
document.addEventListener('visibilitychange',()=>{if(etat&&P)document.hidden?garder():reprendre()})
const e=k=>etat.p[k]?.s
const reste=j=>D.j[j].p.filter(y=>!e(y.k)).length
const lien=(la,lo)=>`https://www.google.com/maps/dir/?api=1&travelmode=two-wheeler&destination=${la},${lo}`
const MOT={fait:'Relevé fait',vide:'Vide',introuvable:'Introuvable'}
const abribus=y=>y.s==='Abribus'
const groupes=()=>{const g=[];P.forEach((y,i)=>{const n=y.c+(y.z&&` (zone ${y.z})`);if(g.at(-1)?.n!==n)g.push({n,l:[]});g.at(-1).l.push(i)});return g}

function photos(y){
  if(abribus(y))return[y.un?'<b>Nombre d’abribus : 1.</b> Chaque abribus de cet arrêt a son propre code.':'<b>Un seul relevé pour tout l’arrêt</b>, même s’il y a plusieurs abribus. Indique leur nombre.','Une vue d’ensemble, puis une photo par affiche, 5 au maximum par abribus.']
  if(y.s.startsWith('Façade'))return['Une vue d’ensemble : recule de 30 à 50 m, jusqu’à 80 m si la façade est grande.','Puis une photo par affiche.']
  return[`Une vue d’ensemble : recule de 30 à 50 m${y.s==='Unipôle'?', jusqu’à 80 m pour un unipôle':''}.`,'Une photo nette de l’affiche.','S’il y a un affichage sur la face arrière, réponds « Oui » et refais les mêmes photos de ce côté.']
}
function avis(y){
  const t=[]
  if(y.cote)t.push('Il est de l’autre côté de la voie. Fais le tour à moto, ne traverse pas à pied.')
  if(y.imp)t.push('La position est approximative. Cherche autour du point avant de conclure.')
  if(y.dbl)t.push(y.dbl[1]?`C’est peut-être le même panneau que ${y.dbl[0]}, le n° ${y.dbl[1]} de cette sortie. S’il n’y en a qu’un sur place, un seul relevé suffit : touche « Introuvable » pour celui-ci.`:`C’est peut-être le même panneau que ${y.dbl[0]}, prévu dans une autre sortie. Fais ton relevé normalement.`)
  return t
}
function fiche(){
  const y=P[vu],s=e(y.k),et=etat.etape?.[0]===y.k?etat.etape[1]:0,f=$('#fiche')
  if(!reste(jour)&&!etat.revoir)return bilan()
  f.innerHTML=`<div class="tete"><span class="borne">${vu+1}</span><div><h1>${esc(y.c)}</h1><p>${esc(y.s)}${y.b?`, près de ${esc(y.b[0])}`:y.r?`, ${esc(y.r)}`:''}</p></div>
    <div class="pas"><button data-v="-1" aria-label="Panneau précédent" ${vu?'':'disabled'}><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg></button><button data-v="1" aria-label="Panneau suivant" ${vu<P.length-1?'':'disabled'}><svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button></div></div>
    <p class="route">${vu?`${metres(y.m)} depuis le n° ${vu}, environ ${Math.max(1,Math.round(y.t))} min${y.v.length?`, par ${esc(y.v.join(' puis '))}`:''}`:'Premier panneau de la sortie'}<span id="loin"></span></p>
    ${s?`<p class="deja">${MOT[s]}. <button id="refaire">Corriger</button></p>`:''}
    ${avis(y).map(t=>`<p class="avis">${esc(t)}</p>`).join('')}
    ${y.q?`<p class="avis"><a href="${lien(y.q[0],y.q[1])}" target="_blank" rel="noopener">Si tu ne le vois pas, essaie cet autre endroit, à ${metres(y.q[2])}</a></p>`:''}
    <h2>Dans SensQuest</h2>
    <dl><dt>Commune</dt><dd><b>${esc(y.c)}</b></dd>
    ${y.s==='Panneau'?'':`<dt>Type de support</dt><dd><b>${esc(y.s)}</b></dd>`}
    <dt>Photos</dt><dd>${photos(y).map(t=>`<span>${t}</span>`).join('')}</dd>
    <dt>GPS</dt><dd>Prends la position debout devant le panneau.</dd>
    <dt>Observations libres</dt><dd><span>Colle ce code. C’est la dernière question.</span><button class="plaque" id="plaque">${y.k}</button></dd></dl>`
  $('#gestes').hidden=false
  $('#gestes').innerHTML=`<div class="trois">${['Y aller','Copier le code','Relevé fait'].map((t,i)=>`<button data-g="${i}" class="${!s&&i===et?'plein':''}">${t}</button>`).join('')}</div>
    <div class="deux"><button data-m="vide">Vide, je continue</button><button data-m="introuvable">Introuvable</button></div>`
  f.scrollTop=0;distance()
}
function texteBilan(){
  const l=s=>P.filter(y=>e(y.k)===s),c=x=>x.length?` (${x.map(y=>y.k).join(', ')})`:'',r=P.filter(y=>!e(y.k))
  return`Bilan de la sortie ${jour}, ${A.nom}\nRelevés faits : ${l('fait').length} sur ${P.length}\nVides : ${l('vide').length}${c(l('vide'))}\nIntrouvables : ${l('introuvable').length}${c(l('introuvable'))}${r.length?`\nRestent à faire : ${r.length}`:''}\nReprendre ici : ${adresse()}`
}
function bilan(){
  const suite=Object.keys(D.j).find(j=>reste(j)),n=s=>P.filter(y=>e(y.k)===s).length
  $('#gestes').hidden=true
  $('#fiche').innerHTML=`<h1 class="fini">Sortie ${jour} terminée</h1><p class="route">${n('fait')} relevés faits, ${n('vide')} vides, ${n('introuvable')} introuvables.</p>
    <a class="plein bloc" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texteBilan())}">Envoyer le bilan par WhatsApp</a>
    <button class="bloc" id="copieBilan">Copier le bilan</button><button class="bloc" id="revoir">Revoir les panneaux</button>${suite?`<button class="bloc" data-j="${suite}">Passer à la sortie ${suite}</button>`:''}`
}
function haut(){
  const n=P.length-reste(jour);$('#titre').textContent=`Sortie ${jour}`+(+jour===1?`, ${D.date1}`:'');$('#compte').textContent=`${n} sur ${P.length}`
  $('#avance').setAttribute('aria-label',`${n} panneaux passés sur ${P.length}`)
  $('#avance').innerHTML=groupes().map(g=>`<span style="flex:${g.l.length}">${g.l.map(i=>`<i class="${i===vu?'ici':e(P[i].k)?'ok':''}"></i>`).join('')}</span>`).join('')
}
function dessin(cadre){
  couche.clearLayers()
  const trait=(g,o)=>L.polyline(g,{interactive:false,lineCap:'round',lineJoin:'round',...o}).addTo(couche)
  P.forEach((y,i)=>{if(!i||i===vu)return;const passe=e(y.k)&&i<vu;trait(y.g,{color:passe?'#a9a59c':'#000',weight:passe?3:4,opacity:passe?.8:.75})})
  if(vu){trait(P[vu].g,{color:'#000',weight:10});trait(P[vu].g,{color:'#ff6a2b',weight:6})}
  P.forEach((y,i)=>{const s=e(y.k);L.marker([y.la,y.lo],{keyboard:false,zIndexOffset:i===vu?1000:s?-100:0,icon:L.divIcon({className:'n'+(i===vu?' ici':s?' ok':''),html:i+1,iconSize:i===vu?[38,38]:[22,22]})}).on('click',()=>aller(i)).addTo(couche)})
  const y=P[vu];if(y.q)L.circleMarker([y.q[0],y.q[1]],{radius:9,color:'#000',weight:2,dashArray:'3 4',fillColor:'#fff',fillOpacity:.8}).addTo(couche)
  if(cadre==='tout')carte.fitBounds(P.map(p=>[p.la,p.lo]),{padding:[24,24]})
  else if(cadre!==false)carte.fitBounds(vu?[[y.la,y.lo],...y.g]:[[y.la,y.lo]],{padding:[44,44],maxZoom:17})
}
function aller(i){vu=Math.max(0,Math.min(P.length-1,i));haut();fiche();dessin()}
function sortie(j){jour=String(j);P=D.j[jour].p;etat.jour=jour;etat.revoir=false;garder();const i=P.findIndex(y=>!e(y.k));fermer();aller(i<0?0:i)}
const partager=()=>window.open(`https://wa.me/?text=${encodeURIComponent(texteBilan())}`,'_blank','noopener')
function marquer(s){
  const y=P[vu],avant=etat.p[y.k],de=vu;etat.p[y.k]={s,t:Date.now()};etat.etape=null;garder()
  let i=P.findIndex((x,n)=>n>vu&&!e(x.k));if(i<0)i=P.findIndex(x=>!e(x.k))
  aller(i<0?vu:i)
  dire(`N° ${de+1} : ${MOT[s].toLowerCase()}`,()=>{if(avant)etat.p[y.k]=avant;else delete etat.p[y.k];garder();aller(de)})
}
const etape=n=>{etat.etape=[P[vu].k,n];garder();fiche()}
async function code(){const k=P[vu].k;dire(await copier(k)?`${k} est copié`:`Copie impossible, note le code ${k}`);if((etat.etape?.[0]===k?etat.etape[1]:0)<2)etape(2)}
function liste(){
  const l=$('#liste');l.hidden=false;$('#menu').setAttribute('aria-expanded','true')
  l.innerHTML=`<div class="barre"><h1>${esc(A.nom)}</h1><button id="fermer">Fermer</button></div>
    <div class="sorties">${Object.entries(D.j).map(([j,d])=>`<button data-j="${j}" ${j===jour?'aria-current="true"':''}><b>Sortie ${j}</b><span>${reste(j)?`${d.p.length-reste(j)} sur ${d.p.length}`:'Terminée'}</span><span>${duree(d.min)} en tout</span></button>`).join('')}</div>
    ${groupes().map(g=>`<h2>${esc(g.n)}</h2><ol>${g.l.map(i=>{const y=P[i],s=e(y.k);return`<li><button data-i="${i}" class="${s?'ok':''}"><span class="num">${i+1}</span><span>${esc(y.s)}${y.b?`, près de ${esc(y.b[0])}`:''}<small>${s?MOT[s]:y.k}</small></span></button></li>`}).join('')}</ol>`).join('')}
    <a class="bloc" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texteBilan())}">Envoyer le bilan par WhatsApp</a>`
  l.scrollTop=0
}
const fermer=()=>{$('#liste').hidden=true;$('#menu').setAttribute('aria-expanded','false')}
let ou,suivi
function distance(){const x=$('#loin');if(x&&ou)x.textContent=`. Tu es à ${metres(carte.distance(ou,[P[vu].la,P[vu].lo]))}.`}
function moi(){
  if(ou)carte.setView(ou,16)
  if(suivi!=null)return
  if(!navigator.geolocation)return dire('Ce téléphone ne donne pas la position')
  suivi=navigator.geolocation.watchPosition(p=>{const un=!ou;ou=[p.coords.latitude,p.coords.longitude];point??=L.marker(ou,{icon:L.divIcon({className:'moi',iconSize:[20,20]}),zIndexOffset:2000}).addTo(carte);point.setLatLng(ou);if(un)carte.setView(ou,16);distance()},
    x=>{navigator.geolocation.clearWatch(suivi);suivi=null;dire(x.code===1?'Autorise la position pour cette page':'Position introuvable pour le moment')},{enableHighAccuracy:true,maximumAge:5000})
}
document.addEventListener('click',v=>{
  const b=v.target.closest('button');if(!b)return;const d=b.dataset
  if(d.v)aller(vu+ +d.v);else if(d.i){etat.revoir=true;fermer();aller(+d.i)}else if(d.j)sortie(d.j);else if(d.m)marquer(d.m)
  else if(d.g==='0'){window.open(lien(P[vu].la,P[vu].lo),'_blank','noopener');if(!(etat.etape?.[0]===P[vu].k&&etat.etape[1]))etape(1)}
  else if(d.g==='1'||b.id==='plaque')code();else if(d.g==='2')marquer('fait')
  else if(b.id==='menu')$('#liste').hidden?liste():fermer();else if(b.id==='fermer')fermer()
  else if(b.id==='tout')carte.fitBounds(P.map(p=>[p.la,p.lo]),{padding:[24,24]});else if(b.id==='moi')moi();else if(b.id==='bilan')partager()
  else if(b.id==='refaire'){delete etat.p[P[vu].k];garder();aller(vu)}
  else if(b.id==='revoir'){etat.revoir=true;aller(0)}else if(b.id==='copieBilan')copier(texteBilan()).then(o=>dire(o?'Bilan copié':'Copie impossible'))
})
async function lancer(){
  const x=await ouvrir('terrain-lien');D=x.D;A={id:x.id,nom:D.nom,cle:x.cle};document.title=`Itinéraire, ${D.nom}`
  CODES=Object.values(D.j).flatMap(d=>d.p.map(y=>y.k)).sort();SOMME=(CODES.join().split('').reduce((h,c)=>(h*31+c.charCodeAt(0))%46656,7)+46656).toString(36)
  const copies=[lire(cle(),null),await ranger(()=>enBase(b=>b.get(cle()))).catch(()=>null)].filter(c=>c?.p).sort((a,b)=>(b.maj||0)-(a.maj||0))
  etat=copies[0]||{p:{}};const pris=depuisLien(x.suite);navigator.storage?.persist?.().catch(()=>{})
  if(/; wv\)|FBAN|FBAV|Instagram|Messenger/.test(navigator.userAgent)){$('#chrome').hidden=false;$('#chrome a').href=`intent://${location.host}${location.pathname}#${x.id}-${x.cle}-${x.jour||''}#Intent;scheme=https;package=com.android.chrome;end`}
  carte=L.map('carte',{zoomControl:false,zoomSnap:.5});tuiles(carte);couche=L.layerGroup().addTo(carte)
  sortie(x.jour in D.j?x.jour:reste(etat.jour in D.j?etat.jour:1)?etat.jour in D.j?etat.jour:1:Object.keys(D.j).find(j=>reste(j))??6)
  if(pris)dire(`Avancement retrouvé : ${pris} ${pris>1?'panneaux':'panneau'}`)
  new ResizeObserver(()=>carte.invalidateSize()).observe($('#carte'))
}
addEventListener('hashchange',()=>location.reload())
lancer().catch(refus)
