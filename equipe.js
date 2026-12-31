let D,jour,carte,couche
const base=location.href.split('#')[0].replace(/equipe(\.html)?$/,'')
const url=(a,j)=>`${base}#${a.id}-${a.cle}${j?`-${j}`:''}`
const communes=d=>[...new Set(d.p.map(y=>y.c))]
const phrase=l=>l.length<2?l[0]:`${l.slice(0,-1).join(', ')} et ${l.at(-1)}`
const message=(a,j)=>{const d=a.j[j];return`Salam ${a.nom}, voici ta sortie ${j} : ${d.p.length} panneaux, environ ${duree(d.min)} avec l’aller et le retour.\nCommunes, dans l’ordre : ${communes(d).join(', ')}.\nDevant chaque panneau : remplis SensQuest, colle le code déjà copié dans « Observations libres », puis reviens toucher « Relevé fait ».\nIl te faut l’application Google Maps sur ton téléphone.\nOuvre ton itinéraire : ${url(a,j)}`}
const note=(a,j)=>D.notes[a.id+j]||''
function agents(){
  const env=lire('terrain-envois',{})
  $('#agents').innerHTML=D.a.map((a,n)=>{const d=a.j[jour],k=a.id+jour;return`<article class="t${n}"><h2>${esc(a.nom)}</h2><p class="chiffres">${d.p.length} panneaux, environ ${duree(d.min)}</p><p>${esc(phrase(communes(d)))}</p>${note(a,jour)?`<p class="avis">${esc(note(a,jour))}</p>`:''}
    <div class="envoi"><a class="plein" data-e="${k}" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(message(a,jour))}">Envoyer par WhatsApp</a><button data-c="${n}">Copier</button><a class="bouton" target="_blank" rel="noopener" href="${url(a,jour)}">Voir</a></div>
    <p class="trace">${env[k]?`Ouvert dans WhatsApp le ${esc(env[k])}`:''}</p></article>`}).join('')
}
function dessin(){
  couche.clearLayers();const S=[['#000',4,null],['#ff6a2b',5,null],['#000',4,'2 9']],b=[]
  D.a.forEach((a,n)=>{const p=a.j[jour].p;p.forEach(y=>{b.push([y.la,y.lo]);if(y.g){if(n===1)L.polyline(y.g,{color:'#000',weight:8}).addTo(couche);L.polyline(y.g,{color:S[n][0],weight:S[n][1],dashArray:S[n][2]}).addTo(couche)}})
    p.forEach((y,i)=>L.circleMarker([y.la,y.lo],{radius:4,color:'#000',weight:1.5,fillColor:n===1?'#ff6a2b':n?'#fff':'#000',fillOpacity:1}).bindTooltip(`${esc(a.nom)}, n° ${i+1} : ${esc(y.s)}, ${esc(y.c)}<br>${y.k}`).addTo(couche))
    L.marker([p[0].la,p[0].lo],{interactive:false,zIndexOffset:900,icon:L.divIcon({className:'depart t'+n,html:`<b>${esc(a.nom)}</b>`,iconSize:null})}).addTo(couche)})
  carte.fitBounds(b,{padding:[36,36]})
}
function choisir(j){
  jour=j;$('#titre').textContent=`Sortie ${j}`+(j==1?`, ${D.date1}`:'')
  const t=D.a.map(a=>a.j[j]);$('#total').textContent=`${t.reduce((s,d)=>s+d.p.length,0)} panneaux pour les trois agents.`
  $('#jours').innerHTML=[1,2,3,4,5,6].map(n=>`<button data-j="${n}" ${n==j?'aria-current="true"':''}>${n}</button>`).join('')
  agents();dessin()
}
function semaine(){
  const som=f=>D.a.reduce((s,a)=>s+Object.values(a.j).reduce((x,d)=>x+f(d),0),0)
  $('#semaine').innerHTML=`<h2>Les 18 sorties</h2><p>${som(d=>d.p.length)} panneaux de la Vague 01 en ${duree(som(d=>d.min))}, aller et retour compris. Le lien d’un agent ne change pas : une fois envoyé, sa page passe d’elle-même à la sortie suivante.</p>
    <div class="table"><table><thead><tr><th>Sortie</th>${D.a.map(a=>`<th>${esc(a.nom)}</th>`).join('')}</tr></thead><tbody>${[1,2,3,4,5,6].map(j=>`<tr><th><button data-j="${j}">${j}</button></th>${D.a.map(a=>{const d=a.j[j];return`<td data-n="${esc(a.nom)}"><b>${d.p.length} panneaux, ${duree(d.min)}</b>${esc(communes(d).join(', '))}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`
}
document.addEventListener('click',v=>{
  const b=v.target.closest('[data-j],[data-c],[data-e]');if(!b)return;const d=b.dataset
  if(d.j){choisir(+d.j);scrollTo({top:0,behavior:'smooth'})}else if(d.c)copier(message(D.a[d.c],jour)).then(o=>dire(o?`Message pour ${D.a[d.c].nom} copié`:'Copie impossible'))
  else{const x=lire('terrain-envois',{});x[d.e]=new Date().toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});ecrire('terrain-envois',x);agents()}
})
async function lancer(){const x=await ouvrir('terrain-equipe');D=x.D;carte=L.map('carte',{zoomSnap:.25,scrollWheelZoom:false});tuiles(carte);couche=L.layerGroup().addTo(carte);choisir(x.jour||1);semaine();new ResizeObserver(()=>carte.invalidateSize()).observe($('#carte'))}
addEventListener('hashchange',()=>location.reload())
lancer().catch(refus)
