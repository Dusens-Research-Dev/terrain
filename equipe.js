let D,jour,carte,couche,cle,av
const SUIVI='https://raw.githubusercontent.com/Dusens-Research-Dev/terrain/avancement/a.bin'
const base=location.href.split('#')[0].replace(/equipe(\.html)?$/,'')
const url=(a,j)=>`${base}#${a.id}-${a.cle}${j?`-${j}`:''}`
const communes=d=>[...new Set(d.p.map(y=>y.c))]
const phrase=l=>l.length<2?l[0]:`${l.slice(0,-1).join(', ')} et ${l.at(-1)}`
const message=(a,j)=>{const d=a.j[j];return`Salam ${a.nom}, voici ta sortie ${j} : ${d.p.length} panneaux, environ ${duree(d.min)} avec l’aller et le retour.\nCommunes, dans l’ordre : ${communes(d).join(', ')}.\n\nAvant de partir : téléphone chargé, localisation activée, Google Maps et SensQuest installés, objectif de la caméra essuyé.\n\nTa sécurité d’abord : arrête-toi juste à côté du panneau. Sur une autoroute ou une voie rapide, reste du même côté de la route et ne traverse jamais à pied. En ville, si le panneau est juste en face, laisse ta moto et traverse quand la rue est libre. « Dangereux », c’est seulement quand tu ne peux pas faire le panneau : police, gendarmerie, caserne, accident, travaux ou accès impossible.\n\nÀ chaque panneau :\n1. Remplis SensQuest.\n2. À la dernière question, « Observations libres », appuie longuement et touche « Coller » : le code du panneau est déjà copié.\n3. Reviens sur la page et touche « Relevé fait » : le code du panneau suivant se copie tout seul.\nPanneau entièrement vide : touche seulement « Vide, je continue ».\n${d.rat?`Après le dernier panneau, la page te fait rentrer par des rues où personne n’est encore passé (${d.rat.com}) : environ ${duree(d.rat.plus)} de plus, ${duree(d.min+d.rat.plus)} en tout.\n`:''}Panneau en plus sur le chemin : regarde ton temps en haut de la page. Si tu es dans les temps, touche « Nouveau panneau » sur la carte et fais son relevé de la même façon. Si tu es en retard, ne le fais pas : envoie sa position sur le groupe WhatsApp, on le fera pendant le ratissage.\n\nOuvre ton itinéraire : ${url(a,j)}`}
// Consignes à lire et à essayer avant la première sortie : une fois par agent, pas par sortie.
const consignes=a=>`Salam ${a.nom},\n\nTon lien d’itinéraire est prêt, tu le reçois dans le message suivant. Avant ta première sortie, lis ce message et fais l’essai : 5 minutes, avec du réseau.\n\n*Essai du lien*\n1. Ouvre ton lien et attends la carte.\n2. Touche « Où suis-je ? » et accepte la localisation.\n3. Touche « Agrandir » sur la carte, puis « Consignes ».\n4. Touche « Y aller » : Google Maps s’ouvre avec les 9 premiers arrêts. Reviens sur la page.\n5. Touche « Copier le code » et colle-le dans une note.\n6. Mets le mode avion et rouvre la page : elle doit s’afficher pareil. Remets le réseau.\n7. Pendant l’essai, ne touche pas « Relevé fait », « Vide, je continue », « Introuvable » ni « Dangereux ».\n\n*Ta sécurité d’abord*\n- Gare-toi juste à côté du panneau, au bord, moto verrouillée et en vue.\n- En ville, panneau juste en face : traverse quand la rue est libre, sans faire le tour.\n- Autoroute, bretelle, voie rapide : arrive dans le sens du panneau et arrête-toi sur le bord, de son côté. Ne la traverse jamais à pied.\n- Sur une voie rapide, fais deux arrêts de moto : 30 à 50 m avant pour la vue d’ensemble, puis devant le panneau.\n- Ailleurs, recule sur le trottoir, jamais sur la route.\n- Police, gendarmerie, caserne, accident, travaux ou accès impossible : si tu ne peux pas faire le panneau, n’insiste pas. Continue et touche « Dangereux » plus loin, à l’arrêt.\n\n*À chaque panneau*\n1. Gare la moto et lis les lignes de la fiche.\n2. Panneau entièrement vide : touche « Vide, je continue ». Pas de questionnaire, pas de photo.\n3. Sinon, ouvre SensQuest. Commune et support : comme sur la fiche.\n4. Vue d’ensemble : recule de 30 à 50 m, 80 m pour un unipôle. Si la fiche dit 15 à 20 m, pas plus.\n5. Photo nette de l’affiche.\n6. GPS : devant le panneau, jamais là où tu as reculé.\n7. Dernière question, « Observations libres » : appui long, puis « Coller ». Le code est déjà copié.\n8. Envoie le relevé, reviens sur la page et touche « Relevé fait ».\n\n*À retenir*\n- Photos et téléphone toujours à l’arrêt.\n- Tous les 9 arrêts, retouche « Y aller ».\n- Panneau introuvable ou point faux : écris tout de suite sur le groupe WhatsApp, avec le numéro du panneau. S’il est juste un peu plus loin, fais ton relevé. S’il n’existe plus, touche aussi « Introuvable ».\n- Panneau en plus : si tu es dans les temps, touche « Nouveau panneau » sur la carte et fais son relevé. Si tu es en retard, ne le fais pas : envoie sa position sur le groupe WhatsApp, on le fera pendant le ratissage.\n- Appel, réseau coupé, téléphone verrouillé : rien n’est perdu, la page reprend où tu étais.\n- Fin de sortie : touche « Envoyer le bilan par WhatsApp ».\n- Un problème ? Écris sur le groupe WhatsApp, avec une capture et le numéro de l’arrêt.`
function agents(){
  const env=lire('terrain-envois',{})
  $('#agents').innerHTML=D.a.map((a,n)=>{const d=a.j[jour],k=a.id+jour;return`<article class="t${n}"><h2>${esc(a.nom)}</h2><p class="chiffres">${d.p.length} panneaux, environ ${duree(d.min)}</p><p>${esc(phrase(communes(d)))}</p>${d.rat?`<p>Retour par des rues nouvelles : ${esc(d.rat.com)}, environ ${duree(d.rat.plus)} de plus, ${duree(d.min+d.rat.plus)} en tout.</p>`:''}
    <div class="envoi"><a class="plein" data-e="${k}" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(message(a,jour))}">Envoyer par WhatsApp</a><button data-c="${n}">Copier</button><a class="bouton" target="_blank" rel="noopener" href="${url(a,jour)}">Voir</a></div>
    <p class="trace">${env[k]?`Ouvert dans WhatsApp le ${esc(env[k])}`:''}</p>
    <h3>Avant sa première sortie</h3>
    <div class="envoi"><a class="bouton" data-e="c${a.id}" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(consignes(a))}">Envoyer les consignes</a><button data-k="${n}">Copier</button></div>
    <p class="trace">${env['c'+a.id]?`Consignes ouvertes dans WhatsApp le ${esc(env['c'+a.id])}`:'À lire et à essayer une fois, avant la sortie 1.'}</p></article>`}).join('')
}
function dessin(){
  couche.clearLayers();const S=[['#000',4,null],['#ff6a2b',5,null],['#000',4,'2 9']],b=[]
  D.a.forEach((a,n)=>{const p=a.j[jour].p;p.forEach(y=>{b.push([y.la,y.lo]);if(y.g){if(n===1)L.polyline(y.g,{color:'#000',weight:8}).addTo(couche);L.polyline(y.g,{color:S[n][0],weight:S[n][1],dashArray:y.w?'1 8':S[n][2]}).addTo(couche)}})
    p.forEach((y,i)=>L.circleMarker([y.la,y.lo],{radius:4,color:'#000',weight:1.5,fillColor:n===1?'#ff6a2b':n?'#fff':'#000',fillOpacity:1}).bindTooltip(`${esc(a.nom)}, n° ${i+1} : ${esc(y.s)}, ${esc(y.c)}<br>${y.k}`).addTo(couche))
    L.marker([p[0].la,p[0].lo],{interactive:false,zIndexOffset:900,icon:L.divIcon({className:'depart t'+n,html:`<b>${esc(a.nom)}</b>`,iconSize:null})}).addTo(couche)})
  carte.fitBounds(b,{padding:[36,36],animate:false})
}
function choisir(j){
  jour=j;$('#titre').textContent=`Sortie ${j}`
  const t=D.a.map(a=>a.j[j]);$('#total').textContent=`${t.reduce((s,d)=>s+d.p.length,0)} panneaux pour les trois agents.`
  $('#jours').innerHTML=JOURS().map(n=>`<button data-j="${n}" ${n==j?'aria-current="true"':''}>${n}</button>`).join('')
  agents();dessin()
}
const JOURS=()=>Object.keys(D.a[0].j).map(Number).sort((a,b)=>a-b) // autant de sorties que le plan en prévoit
function semaine(){
  const som=f=>D.a.reduce((s,a)=>s+Object.values(a.j).reduce((x,d)=>x+f(d),0),0)
  $('#semaine').innerHTML=`<h2>Les ${D.a.reduce((s,a)=>s+Object.keys(a.j).length,0)} sorties</h2><p>${som(d=>d.p.reduce((n,y)=>n+1+(y.x?.length||0),0))} panneaux de la Vague 01, en ${som(d=>d.p.length)} arrêts et ${duree(som(d=>d.min))}, aller et retour compris. Le lien d’un agent ne change pas : une fois envoyé, sa page passe d’elle-même à la sortie suivante.</p>
    <div class="table"><table><thead><tr><th>Sortie</th>${D.a.map(a=>`<th>${esc(a.nom)}</th>`).join('')}</tr></thead><tbody>${JOURS().map(j=>`<tr><th><button data-j="${j}">${j}</button></th>${D.a.map(a=>{const d=a.j[j];return`<td data-n="${esc(a.nom)}"><b>${d.p.length} panneaux, ${duree(d.min)}</b>${esc(communes(d).join(', '))}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`
}
document.addEventListener('click',v=>{
  const b=v.target.closest('[data-j],[data-c],[data-k],[data-e]');if(!b)return;const d=b.dataset
  if(d.j){choisir(+d.j);scrollTo({top:0,behavior:'smooth'})}else if(d.k)copier(consignes(D.a[d.k])).then(o=>dire(o?`Consignes pour ${D.a[d.k].nom} copiées`:'Copie impossible'))
  else if(d.c)copier(message(D.a[d.c],jour)).then(o=>dire(o?`Message pour ${D.a[d.c].nom} copié`:'Copie impossible'))
  else{const x=lire('terrain-envois',{});x[d.e]=new Date().toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).replace(/^1 /,'1er ');ecrire('terrain-envois',x);agents()}
})
const quand=t=>{const d=new Date(t);return`${d.toDateString()===new Date().toDateString()?'':`le ${d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'}).replace(/^1 /,'1er ')} `}à ${heure(t)}`}
// Temps réel du premier au dernier relevé reçu, pauses retirées, face au temps prévu pour les mêmes panneaux. Un panneau passé sans relevé compte comme vide.
function rythme(s){
  const l=s.f.map((t,i)=>({t,i})).filter(x=>x.t).sort((x,y)=>x.t-y.t);let reel=0,prevu=0
  for(let n=1;n<l.length;n++){const de=l[n-1].i,i=l[n].i,y=s.p[i];let q=y.t+y.f;for(let z=de+1;z<i;z++)if(!s.f[z])q+=s.p[z].t+COUP
    const m=(l[n].t-l[n-1].t)/6e4;reel+=m>PAUSE+q?q:m;prevu+=q}
  return l.length<3?'':`Du premier au dernier relevé : ${duree(Math.round(reel))}, prévu ${duree(Math.round(prevu))}, soit <b>${ecart(reel,prevu)}</b>.`
}
function avancement(){
  const l=D.a.map((a,n)=>{
    const s=Object.entries(a.j).map(([j,d])=>({j,p:d.p,f:d.p.map(y=>av?.r[y.k]||0)})).filter(s=>s.f.some(Boolean)).sort((x,y)=>Math.max(...y.f)-Math.max(...x.f))[0]
    if(!s)return`<li class="t${n}"><h3>${esc(a.nom)}</h3><p>Pas encore de relevé reçu.</p></li>`
    const nv=Object.keys(av.n||{}).filter(k=>k[8]===a.nom[0]).length,nb=s.f.filter(Boolean).length,rang=s.f.findLastIndex(Boolean)+1
    return`<li class="t${n}"><h3>${esc(a.nom)}, sortie ${s.j}</h3><p>Panneau n° ${rang} sur ${s.p.length}, ${nb} relevé${nb>1?'s':''} reçu${nb>1?'s':''}, le dernier ${quand(Math.max(...s.f))}.${nv?` ${nv} ${nv>1?'nouveaux panneaux trouvés':'nouveau panneau trouvé'} depuis le début.`:''}</p><p>${rythme(s)}</p><div class="pas" aria-hidden="true">${s.f.map((t,i)=>`<i class="${t?'recu':i<rang?'passe':''}"></i>`).join('')}</div></li>`})
  const nb=Object.keys(av?.r||{}).length,vieux=av&&Date.now()-av.maj>20*6e4
  $('#avancement').innerHTML=`<h2>Avancement</h2><p class="${vieux?'avis':''}">${!av?'Avancement indisponible pour le moment.':`${vieux?`Pas de mise à jour depuis ${new Date(av.maj).toLocaleDateString('fr-FR',{weekday:'long'})} à ${heure(av.maj)}.`:`Mis à jour à ${heure(av.maj)}, toutes les 5 minutes.`} ${nb?`${nb} relevé${nb>1?'s':''} reçu${nb>1?'s':''} dans SensQuest depuis le début.`:'Aucun relevé reçu pour le moment.'}`}</p>${nb?`<ul>${l.join('')}</ul><p class="trace">Case pleine : relevé reçu. Case grise : panneau passé sans relevé, vide le plus souvent. Le bilan de l’agent le précise, avec son temps depuis la maison.</p>`:''}`
}
async function suivre(){try{const r=await fetch(`${SUIVI}?${Math.floor(Date.now()/6e4)}`,{cache:'no-store'});if(r.ok)av=await dechiffrer(await r.arrayBuffer(),cle)}catch{}avancement()}
async function lancer(){const x=await ouvrir('terrain-equipe');D=x.D;cle=x.cle;suivre();setInterval(suivre,18e4);document.addEventListener('visibilitychange',()=>document.hidden||suivre());carte=L.map('carte',{zoomSnap:.25,scrollWheelZoom:false});tuiles(carte);couche=L.layerGroup().addTo(carte);choisir(x.jour||1);semaine();new ResizeObserver(()=>carte.invalidateSize()).observe($('#carte'))}
addEventListener('hashchange',()=>location.reload())
lancer().catch(refus)
