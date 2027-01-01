let D,A,etat,jour,P,vu,carte,couche,fond,point,enRat=false // enRat : la boucle de ratissage est à l'écran, après le dernier panneau
// L'avancement est rangé par code de panneau (une nouvelle version de la page ne l'efface pas) et gardé à trois endroits
// à chaque geste : mémoire du navigateur, base du navigateur, adresse de la page. Un seul suffit pour tout retrouver.
const cle=()=>'terrain-etat-'+A.id
const SIGNES={fait:1,vide:2,introuvable:3,danger:4},NOMS=[,'fait','vide','introuvable','danger'];let CODES,SOMME,base
const resume=()=>SOMME+CODES.reduce((n,k)=>n*8n+BigInt(SIGNES[etat.p[k]?.s]||0),1n).toString(36)
function depuisLien(t){
  if(!t?.startsWith(SOMME)||!/^[0-9a-z]+$/.test(t))return 0
  let n=0n,pris=0;for(const c of t.slice(SOMME.length))n=n*36n+BigInt(parseInt(c,36))
  for(let i=CODES.length-1;i>=0;i--){const s=NOMS[Number(n%8n)];n/=8n;if(s&&!etat.p[CODES[i]]){etat.p[CODES[i]]={s,t:0};pris++}}
  return pris
}
// Début de la mesure (5 signes, jamais affiché : les agents sortent quand ils veulent) puis minute de passage de chaque panneau de la sortie (2 signes) : le bilan porte ainsi les temps réels.
const minute=t=>Math.floor(t/6e4)*6e4
const ordre=()=>D.j[jour].p.map(y=>y.k).sort()
const horaires=()=>{const d=etat.debut[jour];return d?'-'+Math.floor(d/6e4).toString(36)+ordre().map(k=>{const t=etat.p[k]?.t;return(t?Math.max(0,Math.min(1294,(minute(t)-d)/6e4)):1295).toString(36).padStart(2,'0')}).join(''):''}
function horairesDuLien(j,t){
  if(!(j in D.j)||etat.debut[j]||!t||t.length!==5+2*D.j[j].p.length)return
  const d=parseInt(t.slice(0,5),36)*6e4;if(d>Date.now())return;etat.debut[j]=d
  D.j[j].p.map(y=>y.k).sort().forEach((k,i)=>{const m=parseInt(t.substr(5+2*i,2),36);if(m<1295&&etat.p[k]&&!etat.p[k].t)etat.p[k].t=d+m*6e4})
}
const adresse=()=>`${location.href.split('#')[0]}#${A.id}-${A.cle}-${jour}-${resume()}${horaires()}`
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
addEventListener('storage',x=>etat&&P&&x.key===cle()&&reprendre());addEventListener('pageshow',()=>etat&&P&&reprendre())
document.addEventListener('visibilitychange',()=>{if(etat&&P)document.hidden?garder():reprendre()})
const e=k=>etat.p[k]?.s
const reste=j=>D.j[j].p.filter(y=>!e(y.k)).length
const lien=(la,lo,avant=[],mode='two-wheeler')=>`https://www.google.com/maps/dir/?api=1&travelmode=${mode}&destination=${la},${lo}${avant.length?`&waypoints=${avant.map(x=>x.join(',')).join('%7C')}`:''}`
// Google Maps reçoit la rue où s'arrêter, pas le panneau : il ne choisit plus la rue de derrière.
const rue=y=>y.ac||[y.la,y.lo]
// Sur iPhone, Google Maps accepte neuf arrêts en plus de la position de départ : les neuf prochains non faits, recalculés à chaque appui. Deux panneaux à moins de 40 m par la route font un seul arrêt, et ceux qui se font à pied n'en ajoutent pas : la moto reste garée.
function trajet(){
  if(P[vu].w)return{k:[P[vu].k],fin:vu+1,url:lien(P[vu].la,P[vu].lo,[],'walking')}
  const l=[],k=[];for(let i=vu;i<P.length;i++){const y=P[i];if(i>vu&&e(y.k))continue
    if(l.length&&k.at(-1)===P[i-1].k&&(y.w||y.m<=40)){k.push(y.k);continue}
    if(l.length+(y.via?.length||0)>8)break;l.push(...(y.via||[]),rue(y));k.push(y.k)}
  return{k,fin:P.findIndex(y=>y.k===k.at(-1))+1,url:lien(...l.at(-1),l.slice(0,-1))}
}
function partir(){if(!etat.debut[jour]&&reste(jour))etat.debut[jour]=minute(Date.now())}
// Temps réel depuis le départ. 45 min de plus que prévu pour un panneau comptent comme une pause : seul son temps prévu est retenu.
// Le temps prévu suit ce que l'agent a trouvé : un relevé complet, ou un coup d'œil si le panneau est vide.
const attendu=y=>y.t+(e(y.k)==='fait'?y.f:e(y.k)==='vide'||e(y.k)==='danger'?COUP:y.a)
function temps(){
  const d=etat.debut[jour];if(!d)return null
  let a=d,reel=0,prevu=0;for(const y of P.filter(y=>etat.p[y.k]?.t).sort((x,y)=>minute(etat.p[x.k].t)-minute(etat.p[y.k].t))){const t=minute(etat.p[y.k].t),m=Math.max(0,(t-a)/6e4);reel+=m>PAUSE+y.t+y.a?attendu(y):m;prevu+=attendu(y);a=Math.max(a,t)}
  // Bloqué à un panneau, l'agent ne gagne pas de temps sur les suivants : on ne retire que la durée prévue de celui-ci.
  const y=e(P[vu].k)?P.find(y=>!e(y.k)):P[vu],ici=y?y.t+y.a:0
  const r=P.filter(y=>!e(y.k)).reduce((s,y)=>s+y.t+y.a,0),m=(Date.now()-a)/6e4,pause=r>0&&m>PAUSE+ici,cours=r&&!pause?m:0
  // La suite est prévue à l'allure réelle de l'agent, corrigée peu à peu pour ne pas sauter au premier panneau.
  const allure=Math.max(.6,Math.min(1.8,(reel+30)/(prevu+30)));
  // Retard sur la sortie prévue : le temps passé, moins celui qui était prévu pour les panneaux déjà vus et pour celui en cours.
  const retard=reel+Math.max(0,cours-ici)-P.filter(y=>e(y.k)).reduce((s,y)=>s+y.t+y.a,0)
  return{d,a,reel:reel+cours,prevu,pause,retard,encore:Math.max(5,Math.round((r*allure-Math.min(cours,ici*allure))/5)*5)}
}
function montre(){
  const t=temps(),[g,d]=$('#temps').children,m=x=>duree(Math.round(x))
  g.textContent=!t?`Prévu : ${m(D.j[jour].min)}, retour compris`:!reste(jour)?`Durée : ${m(t.reel)}`:t.pause?'En pause':t.reel<1?'En route':`En route depuis ${m(t.reel)}`
  const b=$('#rythme'),tard=t?Math.round(t.retard/5)*5:0;b.hidden=!t||t.pause||!reste(jour)||!P.some(y=>e(y.k));b.className=tard>=10?'tard':'';b.textContent=tard>=10?`${duree(tard)} de retard`:'Dans les temps'
  d.textContent=t&&!reste(jour)?`Prévu : ${m(t.prevu)}`:t?`Encore ${duree(t.encore)} environ`:rat()?`Ratissage au retour : ${duree(rat().plus)} de plus`:''
}
setInterval(()=>P&&montre(),20000)
const MOT={fait:'Relevé fait',vide:'Vide',introuvable:'Introuvable',danger:'Dangereux, passé'}
const abribus=y=>y.s==='Abribus'
const groupes=()=>{const g=[];P.forEach((y,i)=>{const n=y.c+(y.z&&` (partie ${y.z})`);if(g.at(-1)?.n!==n)g.push({n,l:[]});g.at(-1).l.push(i)});return g}

function photos(y){
  if(abribus(y))return['<b>Un seul relevé et un seul code pour les abribus posés côte à côte</b>. Indique leur nombre.',`Une seule vue d’ensemble, où on les voit tous${y.l>=40?', prise de biais, au bout de la ligne':''}.`,'Une photo par affiche, 5 au plus par abribus.']
  const autre=y.pr?.[1]?`le n° ${y.pr[1]}`:'l’autre panneau'
  if(y.au&&!y.tt)return[`Vue d’ensemble : <b>au premier arrêt</b>, ${y.pr?'15 à 20 m avant le panneau, pas plus':'30 à 50 m avant le panneau'}.${y.pr?` Ne cadre pas ${autre}.`:''}`,'Au deuxième arrêt, devant le panneau : photo nette de l’affiche, en entier. Face vide : photo de l’emplacement.','Face arrière affichée : réponds « Oui » et photographie-la de ton côté, sans traverser la voie.']
  if(y.pr&&y.s.startsWith('Façade'))return[`Vue d’ensemble : <b>recule juste assez pour la voir en entier</b>, sans cadrer ${autre}.`,'Une photo par affiche, 5 au plus.']
  if(y.pr)return[`Vue d’ensemble : <b>recule de 15 à 20 m, pas plus</b>, même si SensQuest dit 30 à 50 m. Ne cadre pas ${autre}.`,'Photo nette de l’affiche, en entier. Face vide : photo de l’emplacement.','Face arrière affichée : réponds « Oui » et refais les mêmes photos, à la même distance.']
  if(y.s.startsWith('Façade'))return['Vue d’ensemble : recule de 30 à 50 m, jusqu’à 80 m pour une grande façade.','Une photo par affiche, 5 au plus.']
  return[`Vue d’ensemble : recule de 30 à 50 m${y.s==='Unipôle'?', jusqu’à 80 m pour un unipôle':''}.`,'Photo nette de l’affiche, en entier. Face vide : photo de l’emplacement.','Face arrière affichée : réponds « Oui » et refais les mêmes photos de ce côté.']
}
const REGARDE='En ville seulement : un panneau sans numéro ni point gris sur la carte est nouveau. Touche « Nouveau panneau ».'
const vusEte=n=>`${n>1?`Aux ${n} endroits marqués`:'À l’endroit marqué'} « ? », un panneau a été vu cet été. S’il est toujours là, touche « Nouveau panneau ».`
const enumere=l=>l.length>1?`${l.slice(0,-1).join(', ')} et ${l.at(-1)}`:l[0]
const numeros=l=>(l.length>1?'les n° ':'le n° ')+enumere(l)
const n1=t=>t[0].toUpperCase()+t.slice(1)
// Panneaux de la même sortie qui se touchent : le GPS ne peut pas les séparer, le type, le repère et le code si.
const vol=(a,b)=>Math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*89100)
const colles=y=>P.map((x,i)=>[x,i+1]).filter(([x])=>x!==y&&vol([x.la,x.lo],[y.la,y.lo])<30)
// Ce qui reste toujours à l'écran : seulement ce qui change à cet arrêt, une ligne par consigne.
function avis(y){
  const t=[],l=colles(y),c=[y,...l.map(x=>x[0])].some(x=>!abribus(x))?l:[]
  // Sécurité d'abord : ces lignes passent avant toutes les autres.
  if(y.tt)t.push('Voie rapide avec un trottoir : gare la moto sur ce trottoir, du côté du panneau, et restes-y. Ne traverse jamais.')
  else if(y.au){t.push('Voie rapide : arrête-toi sur le bord, du côté du panneau, dans son sens. Ne traverse jamais à pied.');t.push(`Deux arrêts de moto : ${y.pr?'15 à 20 m':'30 à 50 m'} avant pour la vue d’ensemble, puis devant le panneau.`)}
  else if(y.bo)t.push('Panneau au milieu d’une route où l’on roule vite : reste au bord, de ton côté. Photos et GPS de là, ne traverse pas.')
  else if(y.il)t.push('Petit rond-point ou îlot : gare-toi juste à côté et va-y à pied quand la voie est libre, sans gêner personne.')
  else if(y.en)t.push('Le panneau est juste en face : gare la moto de ce côté, au bord, et traverse quand la rue est libre. Pas besoin de faire le tour.')
  else if(y.ga)t.push('Grande route : gare-toi sur le trottoir, du côté du panneau. Ne traverse pas, recule sur ce même trottoir.')
  if(y.po)t.push('Police, gendarmerie ou caserne tout près : cadre seulement le panneau. Si on te dit d’arrêter, arrête et touche « Dangereux ».')
  if(c.length)t.push(`${c.length+1} supports se touchent ici : celui-ci et ${numeros(c.map(x=>x[1]))}. Un relevé et un code pour chacun.`)
  if(y.x)t.push(`Plusieurs abribus se suivent ici${y.l>=40?`, sur ${metres(y.l)} environ`:''} : un seul relevé, un seul code. Fais-les tous à pied. « Vide » seulement s’ils sont tous vides.`)
  const ici=n=>n===vu+2?`le n° ${n}`:`les n° ${vu+2} à ${n}`
  if(y.n)t.push(y.e<20?`${n1(ici(y.n))} ${y.n===vu+2?'est':'sont'} au même endroit : ne déplace pas la moto.`:`Gare la moto ici : ${ici(y.n)} se ${y.n===vu+2?'fait':'font'} à pied, à ${metres(y.e)} au plus. Verrouille-la et garde-la en vue.`)
  if(y.w)t.push((y.e<20?`Il est au même endroit que le n° ${y.w}, la moto reste où elle est.`:`Vas-y à pied, la moto reste au n° ${y.w}. Si tu ne peux pas la garder en vue, déplace-la.`)+(y.trav?' Traverse quand la rue est libre.':'')+(P[vu+1]?.w===y.w?'':' Reviens ensuite à la moto.'))
  const face=abribus(y)?P.map((x,i)=>[x,i+1]).filter(([x])=>x!==y&&abribus(x)&&vol([x.la,x.lo],[y.la,y.lo])<60).map(x=>x[1]):[]
  if(face.length)t.push(face.length>1?`Les abribus ${numeros(face).slice(4)}, sur un autre trottoir ou un autre quai, ont chacun leur code et leur relevé.`:`L’abribus n° ${face[0]}, sur un autre trottoir ou un autre quai, a son propre code et son propre relevé.`)
  const recul=!y.pr||y.au&&!y.tt||abribus(y)?'':y.s.startsWith('Façade')?'recule juste assez pour voir la façade en entier':'recule de 15 à 20 m, pas plus, et ne cadre que ce panneau'
  if(y.pr&&!c.some(x=>x[1]===y.pr[1]))t.push(`Un autre panneau est à ${metres(y.pr[0])} environ${y.pr[1]?`, le n° ${y.pr[1]}`:''}${recul?` : ${recul}`:''}.`)
  else if(recul)t.push(`Vue d’ensemble : ${recul}.`)
  if(y.cote)t.push('Il est de l’autre côté de la voie. Fais le tour à moto, ne traverse pas à pied.')
  else if(y.dt&&!y.ap)t.push('Détour normal : sens unique ou voie séparée, il faut tourner plus loin.')
  if(y.ap)t.push('Ici, suis Google Maps : il prend un autre chemin que notre trait.')
  if(y.via)t.push(`Détour voulu, par des rues où aucun de vous trois ne passe. ${REGARDE} Google Maps annonce une étape sans panneau : c’est normal.`)
  else if(y.lg)t.push(`Trajet long. ${REGARDE}`)
  if(y.con)t.push(vusEte(y.con.length))
  if(y.fa)t.push(`Tu passes en face ${y.fa.length>1?'des':'du'} n° ${enumere(y.fa)}, de l’autre côté de la voie : ${y.fa.length>1?'prévus':'prévu'} plus loin, dans l’autre sens.`)
  if(y.re)t.push(`Tu repasses devant ${numeros(y.re)}, déjà ${y.re.length>1?'passés':'passé'}.`)
  if(y.av)t.push(`Tu passes devant ${numeros(y.av)} sans t’arrêter : ${y.av.length>1?'prévus':'prévu'} plus loin.`)
  if(y.imp)t.push('Position approximative : cherche jusqu’à 100 m autour du point, des deux côtés de la rue.')
  if(y.dbl)t.push(y.dbl[1]?`Peut-être le même panneau que ${y.dbl[0]}, le n° ${y.dbl[1]}. S’il n’y en a qu’un sur place, touche « Introuvable » pour celui-ci.`:`Peut-être le même panneau que ${y.dbl[0]}, prévu dans une autre sortie. Fais ton relevé normalement.`)
  if(!abribus(y)&&!y.bo&&(!y.au||y.tt))t.push('GPS : reviens devant le panneau.')
  return t
}
// Les consignes qui valent pour tous les panneaux se replient : la carte prend la place. Le choix est gardé d'un arrêt à l'autre.
const CONS='terrain-consignes',ouvert=()=>lire(CONS,false)
const bouton=()=>`<button id="plus" aria-expanded="${ouvert()}" aria-controls="consignes">Consignes<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>`
const tirets=l=>l.length?`<ul class="avis">${l.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''
function plier(){
  ecrire(CONS,!ouvert());fiche();dessin()
  const c=$('#consignes'),f=$('#fiche');if(!c||c.hidden)return
  const r=c.getBoundingClientRect(),g=f.getBoundingClientRect(),h=$('.ligne').offsetHeight;if(r.top+90>g.bottom)f.scrollTop+=r.top-g.top-h-6
}
// Un panneau trouvé en route : code provisoire (agent, jour, heure), le code définitif est donné au bureau. L'itinéraire ne bouge pas.
const deux=n=>String(n).padStart(2,'0')
const neufs=()=>(etat.n||[]).filter(x=>x.j===jour)
function nouveau(){
  if(!etat.nouveau){const d=new Date();etat.nouveau=`NOUVEAU-${A.nom[0]}-${deux(d.getDate())}${deux(d.getMonth()+1)}-${deux(d.getHours())}${deux(d.getMinutes())}`}
  copierNeuf()
}
const copierNeuf=()=>copier(etat.nouveau).then(ok=>{etat.copie=ok?etat.nouveau:null;garder();fiche();dire(ok?'Code du nouveau panneau copié':`Copie impossible, note le code ${etat.nouveau}`)})
function finNeuf(fait){
  const k=etat.nouveau;if(fait)(etat.n??=[]).push({k,j:jour,t:Date.now()});delete etat.nouveau;garder();const boucle=enRat;boucle?montrerRat():aller(vu)
  const mot=fait?'Nouveau panneau : relevé fait':'Nouveau panneau annulé';dire(mot);if(!boucle&&!e(P[vu].k))preparer().then(ok=>ok&&dire(`${mot}. Code du n° ${vu+1} copié`))
}
function ficheNeuf(){
  const y=etat.copie===etat.nouveau
  $('#fiche').innerHTML=`<div class="tete"><span class="borne">+</span><div><h1>Nouveau panneau</h1><p>Trouvé sur ton chemin</p></div></div>
    <p class="avis">S’il a déjà un numéro ou un point gris sur la carte, il est prévu : touche « Annuler ».</p>
    <h2>Dans SensQuest</h2>
    <ul class="tirets"><li>Sur une voie rapide : seulement s’il est de ton côté, moto arrêtée sur le bord. Sinon, touche « Annuler ».</li>
    <li>Commune : celle où tu es. Support : celui que tu vois.</li>
    <li>Vue d’ensemble : recule de 30 à 50 m, jusqu’à 80 m pour un unipôle ou une grande façade.</li>
    <li>Photo nette de l’affiche. S’il est vide, fais quand même le relevé : on ne le connaît pas encore.</li>
    <li>GPS : devant le panneau, le plus près possible. Tu peux rester sur ta moto.</li>
    <li>Dernière question, « Observations libres » : ${y?'le code est déjà copié, colle-le':'copie ce code et colle-le'}.<button class="plaque" data-n="copier">${etat.nouveau}</button></li></ul>`
  $('#gestes').hidden=false
  $('#gestes').innerHTML=`<div class="trois"><button data-n="annuler">Annuler</button><button data-n="copier" class="${y?'':'plein'}">${y?'Code copié':'Copier le code'}</button><button data-n="fait" class="${y?'plein':''}">Relevé fait</button></div>`
  $('#fiche').scrollTop=0
}
// Après le dernier panneau, l'agent rentre par des rues où aucune sortie ne passe. Proposé en premier seulement si la sortie reste sous 4 h, retour compris.
const rat=()=>D.j[jour].rat
const zone=()=>`${rat().com}, ${metres(rat().km*1000)}, environ ${duree(rat().min)}`
const retour=()=>D.j[jour].min-P.reduce((s,y)=>s+y.t+y.a,0)
const tient=()=>rat()&&!etat.r?.[jour]?.t&&(temps()?.reel??0)+retour()+rat().plus<=MAX+5
function montrerRat(){enRat=true;fermer();fiche();dessin()}
function finRat(){(etat.r??={})[jour]={d:etat.r?.[jour]?.d||Date.now(),t:Date.now()};garder();const i=P.findIndex(y=>!e(y.k));if(i<0)etat.revoir=false;aller(i<0?vu:i);dire('Ratissage fini')}
function ficheRat(){
  const r=rat(),x=etat.r?.[jour]
  $('#fiche').innerHTML=`<div class="tete"><span class="borne">?</span><div><h1>Ratissage</h1><p>${esc(r.com)}, puis chez toi</p></div>
    <div class="pas"><button data-r="retour" aria-label="Dernier panneau"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg></button><button disabled aria-label="Panneau suivant"><svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button></div></div>
    <div class="ligne"><p class="route">${metres(r.km*1000)}, environ ${duree(r.min)}, puis environ ${duree(r.ret)} jusqu’à chez toi. Sortie entière : environ ${duree(D.j[jour].min+r.plus)}.</p>${bouton()}</div>
    ${x?.t?'<p class="deja">Ratissage fini.</p>':'<p class="avis">Tu rentres par des rues où personne n’est encore passé. Si tu es fatigué ou en retard, rentre directement.</p>'}
    ${r.con.length?`<p class="avis">${vusEte(r.con.length)}</p>`:''}
    <div id="consignes"${ouvert()?'':' hidden'}><h2>Comment faire</h2>
    <ul class="tirets"><li>Suis Google Maps : ses étapes sans panneau sont normales.</li>
    <li><b>Trait orange</b> : roule doucement et regarde.</li>${r.vr?.length?'\n    <li><b>Trait noir</b> : voie rapide. Roule, ne cherche pas, ne t’arrête pas.</li>':''}
    <li>Un panneau sans numéro ni point gris sur la carte est nouveau.</li>
    <li>Gare-toi à côté, sans danger, touche « Nouveau panneau » et fais le relevé, même s’il est vide. Compte 6 minutes.</li>
    <li>Après la dernière étape, rentre chez toi et touche « Ratissage fini ».</li></ul></div>`
  $('#gestes').hidden=false
  $('#gestes').innerHTML=`<div class="trois"><a class="bouton ${x?'':'plein'}" data-r="aller" target="_blank" rel="noopener" href="${lien(...r.pts.at(-1),r.pts.slice(0,-1))}">Ratisser</a><button id="nouveau2">Nouveau panneau</button><button data-r="fini" class="${x&&!x.t?'plein':''}">Ratissage fini</button></div>`
  $('#fiche').scrollTop=0
}
const ailleurs=y=>`<a class="bloc" href="${lien(y.q[0],y.q[1])}" target="_blank" rel="noopener">Si tu ne le vois pas, essaie cet autre endroit, à ${metres(y.q[2])}</a>`
// « Introuvable » se confirme : un panneau oublié ne se voit qu'une fois rentré.
const chercher=y=>`<div class="cherche"><p>Avant de toucher « Introuvable » :</p><ul><li>Regarde des deux côtés de la rue, jusqu’à ${y.imp?'150':'100'} m autour du point.</li>${y.ou?'<li>Vérifie le repère écrit juste en dessous.</li>':''}<li>S’il a été enlevé, ou s’il ne reste que le pied, confirme.</li></ul></div>`
// « Agrandir » ne vaut que pour un coup d'œil : dès que la fiche change, le texte revient.
function petit(){document.body.classList.remove('grand');const b=$('#grand');b.textContent='Agrandir';b.setAttribute('aria-pressed','false')}
function fiche(){
  petit()
  if(etat.nouveau)return ficheNeuf()
  if(enRat)return ficheRat()
  const y=P[vu],s=e(y.k),et=etat.etape?.[0]===y.k?etat.etape[1]:etat.trajet?.includes(y.k)||y.w&&e(P[vu-1].k)?pret(y.k):0,f=$('#fiche')
  if(!reste(jour)&&!etat.revoir)return bilan()
  f.innerHTML=`<div class="tete"><span class="borne">${vu+1}</span><div><h1>${esc(y.c)}</h1><p>${esc(y.s)}${y.b?`, près de ${esc(y.b[0])}`:y.r?`, ${esc(y.r)}`:''}</p></div>
    <div class="pas"><button data-v="-1" aria-label="Panneau précédent" ${vu?'':'disabled'}><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg></button><button data-v="1" aria-label="Panneau suivant" ${vu<P.length-1||rat()?'':'disabled'}><svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button></div></div>
    <div class="ligne"><p class="route">${vu?`${y.ap?'':`${y.w?'À pied, ':''}${metres(y.m)} depuis le n° ${y.de||vu}, `}${y.ap?'E':'e'}nviron ${Math.max(1,Math.round(y.t))} min${y.ap?` depuis le n° ${y.de||vu}`:''}${y.v.length?`, par ${esc(y.v.join(' puis '))}`:''}`:'Premier panneau de la sortie'}<span id="loin"></span></p>${bouton()}</div>
    ${s?`<p class="deja">${MOT[s]}. <button id="refaire">Corriger</button></p>`:''}
    ${etat.cherche===y.k?chercher(y):''}
    ${y.ou?`<p class="ou">${esc(y.ou.replace(/00\d{3}/g,c=>{const i=P.findIndex(x=>x.k.endsWith(c));return i<0?`code ${c}`:`n° ${i+1}`}))}</p>`:''}
    ${tirets(avis(y))}
    ${y.q?ailleurs(y):''}
    <div id="consignes"${ouvert()?'':' hidden'}><h2>Ta sécurité d’abord</h2><ul class="tirets">${SECU.map(t=>`<li>${t}</li>`).join('')}</ul>
    <h2>Dans SensQuest</h2>
    <ul class="tirets"><li>Commune : <b>${esc(y.c)}</b>.${y.s==='Panneau'?'':` Support : <b>${esc(y.s)}</b>.`}</li>
    ${photos(y).map(t=>`<li>${t}</li>`).join('')}
    <li>${y.bo?'GPS : <b>depuis le bord de la route</b>, le plus près possible du panneau.':abribus(y)?'GPS : devant l’abribus, le plus près possible.':'GPS : <b>reviens devant le panneau</b>, jamais là où tu as reculé.'}</li>
    <li>Dernière question, « Observations libres » : ${etat.copie===y.k?'le code est déjà copié, colle-le':'copie ce code et colle-le'}, même avec un enregistrement vocal.<button class="plaque" id="plaque">${y.k}</button></li>
    <li>Envoie le relevé, reviens ici, touche <b>« Relevé fait »</b>. Le suivant s’ouvre, son code déjà copié.</li></ul></div>`
  $('#gestes').hidden=false
  const tr=trajet(),plein=i=>!s&&i===et?'plein':''
  $('#gestes').innerHTML=`<div class="trois"><a class="bouton ${plein(0)}" data-g="0" target="_blank" rel="noopener" href="${tr.url}"><span>Y aller<small>${tr.fin>vu+1?`n° ${vu+1} à ${tr.fin}`:`n° ${vu+1}`}</small></span></a>${[etat.copie===y.k?'Code copié':'Copier le code','Relevé fait'].map((t,i)=>`<button data-g="${i+1}" class="${plein(i+1)}">${t}</button>`).join('')}</div>
    <div class="deux"><button data-m="vide">Vide, je continue</button><button data-m="introuvable">${etat.cherche===y.k?'Oui, introuvable':'Introuvable'}</button><button data-m="danger">Dangereux</button></div>`
  f.scrollTop=0;distance()
}
function texteBilan(){
  const h=temps(),l=s=>P.filter(y=>e(y.k)===s),c=x=>x.length?` (${x.map(y=>y.k).join(', ')})`:'',r=P.filter(y=>!e(y.k))
  return`Bilan de la sortie ${jour}, ${A.nom}\n${h?`Temps réel : ${duree(Math.round(h.reel))}, prévu pour ces relevés : ${duree(Math.round(h.prevu))} (${ecart(h.reel,h.prevu)})\n`:''}Relevés faits : ${l('fait').length} sur ${P.length}\nVides : ${l('vide').length}${c(l('vide'))}\nIntrouvables : ${l('introuvable').length}${c(l('introuvable'))}${l('danger').length?`\nDangereux, passés : ${l('danger').length}${c(l('danger'))}`:''}${neufs().length?`\nNouveaux panneaux : ${neufs().length}${c(neufs())}`:''}${etat.r?.[jour]?.t?`\nRatissage fait : ${rat()?.com}, ${duree(Math.max(1,Math.round((etat.r[jour].t-etat.r[jour].d)/6e4)))}`:''}${r.length?`\nRestent à faire : ${r.length}`:''}\nReprendre ici : ${adresse()}`
}
function bilan(){
  const h=temps(),suite=Object.keys(D.j).find(j=>reste(j)),n=(s,mot)=>{const c=P.filter(y=>e(y.k)===s).length;return`${c} ${c<2?mot:mot.replace(/(\S+)/g,'$1s')}`}
  $('#gestes').hidden=true
  $('#fiche').innerHTML=`<h1 class="fini">Sortie ${jour} terminée</h1><p class="route">${n('fait','relevé fait')}, ${n('vide','vide')}, ${n('introuvable','introuvable')}${P.some(y=>e(y.k)==='danger')?`, ${P.filter(y=>e(y.k)==='danger').length} passé pour danger`:''}${neufs().length?`, ${neufs().length} ${neufs().length>1?'nouveaux':'nouveau'}`:''}.${h?` Temps réel : ${duree(Math.round(h.reel))}, prévu pour ces relevés : ${duree(Math.round(h.prevu))}, soit ${ecart(h.reel,h.prevu)}.`:''}</p>
    ${tient()?`<p class="avis">Rentre par des rues où personne n’est encore passé : ${esc(zone())}. Cela ajoute environ ${duree(rat().plus)}.</p><button class="plein bloc" data-r="voir">Voir le ratissage</button>`:''}
    <p class="avis">Un panneau sans numéro ni point gris est nouveau. En ville, et si tu peux te garer sans danger, touche « Nouveau panneau ».</p>
    <a class="${tient()?'':'plein '}bloc" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texteBilan())}">Envoyer le bilan par WhatsApp</a>
    <button class="bloc" id="copieBilan">Copier le bilan</button><button class="bloc" id="revoir">Revoir les panneaux</button>${suite?`<button class="bloc" data-j="${suite}">Passer à la sortie ${suite}</button>`:''}`
}
function haut(){
  const n=P.length-reste(jour);$('#titre').textContent=`Sortie ${jour}`;$('#compte').textContent=`${n} sur ${P.length}`
  montre();const r=$('#avance');r.setAttribute('aria-label',`Panneaux de la sortie, ${n} passés sur ${P.length}`);r.setAttribute('aria-valuemax',P.length);r.setAttribute('aria-valuenow',vu+1)
  $('#avance').innerHTML=groupes().map(g=>`<span style="flex:${g.l.length}">${g.l.map(i=>`<i class="${i===vu?'ici':e(P[i].k)?'ok':''}"></i>`).join('')}</span>`).join('')
}
function fleches(y,max=9){
  const c=[0];for(let i=1;i<y.g.length;i++)c.push(c.at(-1)+carte.distance(y.g[i-1],y.g[i]))
  const n=Math.min(max,Math.floor(c.at(-1)/120));for(let k=1;k<=n;k++){
    const m=c.at(-1)*(k-.5)/n,i=Math.max(1,c.findIndex(x=>x>=m)),[a,b]=[y.g[i-1],y.g[i]],f=(m-c[i-1])/(c[i]-c[i-1]||1)
    const angle=Math.atan2((b[1]-a[1])*Math.cos(a[0]*Math.PI/180),b[0]-a[0])*180/Math.PI
    L.marker([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],{interactive:false,keyboard:false,zIndexOffset:-200,icon:L.divIcon({className:'fleche',html:`<svg viewBox="0 0 24 24" style="transform:rotate(${angle.toFixed(0)}deg)"><path d="M12 3 20 20 12 15.5 4 20z"/></svg>`,iconSize:[18,18]})}).addTo(couche)}
}
// Sans animation : Leaflet ignore un recentrage demandé pendant qu'un autre court encore, et le panneau sortait de l'écran.
function dessin(cadre){
  carte.invalidateSize({pan:false});couche.clearLayers()
  const trait=(g,o)=>L.polyline(g,{interactive:false,lineCap:'round',lineJoin:'round',...o}).addTo(couche)
  const vus=l=>l?.forEach(p=>L.marker(p,{interactive:false,keyboard:false,zIndexOffset:500,icon:L.divIcon({className:'n vu',html:'?',iconSize:[24,24]})}).addTo(couche))
  if(enRat){
    P.forEach((y,i)=>L.marker([y.la,y.lo],{keyboard:false,interactive:false,icon:L.divIcon({className:'n avant',html:i+1,iconSize:[22,22]})}).addTo(couche))
    const g=rat().g;trait(g,{color:'#000',weight:10});trait(g,{color:'#ff6a2b',weight:6});rat().vr?.forEach(t=>trait(t,{color:'#000',weight:7}));fleches({g},24);vus(rat().con)
    if(cadre!==false)carte.fitBounds(g,{padding:[30,30],animate:false});return
  }
  // Trois traits : gris pour ce qui est derrière, noir fin pour la suite, orange avec des flèches pour le trajet du moment.
  P.forEach((y,i)=>{if(!i||i===vu)return;const passe=i<vu;trait(y.g,{color:passe?'#a9a59c':'#000',weight:3,opacity:passe?.7:.6,dashArray:y.w?'1 8':null})})
  if(vu){const d=P[vu].w?'1 12':P[vu].ap?'14 12':null;trait(P[vu].g,{color:'#000',weight:10,dashArray:d});trait(P[vu].g,{color:'#ff6a2b',weight:6,dashArray:d});if(!P[vu].w&&!P[vu].ap)fleches(P[vu])}
  // Plusieurs panneaux au même endroit : une seule borne, « 27-28 ».
  P.forEach((y,i)=>{if(i!==vu&&y.w&&y.e<20)return;let n=i;while(P[n+1]?.w===i+1&&P[n+1].e<20)n++
    const s=P.slice(i,n+1).every(x=>e(x.k)),ici=i===vu,duo=!ici&&n>i
    L.marker([y.la,y.lo],{keyboard:false,zIndexOffset:ici?1000:s||i<vu?-100:0,icon:L.divIcon({className:'n'+(ici?' ici':s?' ok':i<vu?' avant':''),html:duo?`${i+1}-${n+1}`:i+1,iconSize:ici?[38,38]:[duo?42:22,22]})}).on('click',()=>aller(i)).addTo(couche)})
  const y=P[vu];vus(y.con);if(y.q)L.circleMarker([y.q[0],y.q[1]],{radius:9,color:'#000',weight:2,dashArray:'3 4',fillColor:'#fff',fillOpacity:.8}).addTo(couche)
  if(cadre==='tout')carte.fitBounds(P.map(p=>[p.la,p.lo]),{padding:[24,24],animate:false})
  // Le panneau où l'agent va reste toujours entre le bouton du haut et ceux du bas.
  else if(cadre!==false){carte.fitBounds(vu?[[y.la,y.lo],...y.g]:[[y.la,y.lo]],{paddingTopLeft:[44,40],paddingBottomRight:[44,70],maxZoom:17,animate:false});carte.panInside([y.la,y.lo],{paddingTopLeft:[24,74],paddingBottomRight:[24,84],animate:false})}
}
function aller(i){enRat=false;vu=Math.max(0,Math.min(P.length-1,i));haut();fiche();dessin()}
// Parcourir la sortie sans rien valider : flèches du clavier, ou le doigt sur le ruban.
function voir(i){if(!etat.nouveau&&!enRat&&i===P.length&&vu===i-1&&rat())return montrerRat();if(enRat&&i<P.length)return aller(i===vu-1?vu:i);if(etat.nouveau||i===vu||i<0||i>=P.length)return;if(!reste(jour))etat.revoir=true;aller(i,true)}
document.addEventListener('keydown',v=>{
  if(!P||v.ctrlKey||v.altKey||v.metaKey)return
  if(!$('#liste').hidden){if(v.key==='Escape')fermer();return}
  const i={ArrowRight:vu+1,ArrowLeft:vu-1,PageDown:vu+5,PageUp:vu-5,Home:0,End:P.length-1}[v.key];if(i===undefined)return
  v.preventDefault();voir(v.key==='ArrowRight'?i:Math.max(0,Math.min(P.length-1,i)))
})
{const r=$('#avance'),bulle=$('#bulle');let tenu=false
  const sous=x=>{let m=0,d=1e9;[...r.querySelectorAll('i')].forEach((c,i)=>{const b=c.getBoundingClientRect(),q=Math.abs(x-(b.left+b.right)/2);if(q<d){d=q;m=i}});return m}
  const montrer=x=>{const i=sous(x),y=P[i],s=e(y.k);bulle.textContent=`N° ${i+1}, ${y.c}${s?`, ${MOT[s].toLowerCase()}`:''}`;bulle.hidden=false;const l=bulle.offsetWidth;bulle.style.left=`${Math.max(8,Math.min(innerWidth-l-8,x-l/2))}px`;return i}
  r.addEventListener('pointerdown',v=>{if(etat.nouveau)return;tenu=true;r.setPointerCapture(v.pointerId);voir(montrer(v.clientX))})
  r.addEventListener('pointermove',v=>{if(tenu)voir(montrer(v.clientX));else if(v.pointerType==='mouse')montrer(v.clientX)})
  for(const n of ['pointerup','pointercancel','pointerleave'])r.addEventListener(n,v=>{if(n==='pointerleave'&&tenu)return;tenu=false;bulle.hidden=n==='pointerup'&&v.pointerType==='mouse'?false:true})
}
// Points gris : panneaux prévus chez les deux autres agents ou dans une autre sortie. Un panneau vu en route sans numéro ni point gris est nouveau.
function autres(){fond.clearLayers();[...(D.t||[]),...Object.entries(D.j).flatMap(([j,d])=>j===jour?[]:d.p.map(y=>[y.la,y.lo]))].forEach(p=>L.circleMarker(p,{radius:4,color:'#fff',weight:1.5,fillColor:'#77736b',fillOpacity:1,interactive:false}).addTo(fond))}
function sortie(j){jour=String(j);P=D.j[jour].p;autres();etat.jour=jour;etat.revoir=false;garder();const i=P.findIndex(y=>!e(y.k));fermer();aller(i<0?0:i);if(i<0&&etat.r?.[jour]&&!etat.r[jour].t)montrerRat()}
// Le code du prochain panneau est copié d'avance : l'agent ne revient sur la page qu'une fois par panneau.
const pret=k=>etat.copie===k?2:1
const preparer=()=>{const k=P[vu].k;return copier(k).then(ok=>{etat.copie=ok?k:null;garder();fiche();return ok})}
function marquer(s){
  const y=P[vu],avant=etat.p[y.k],de=vu;partir();etat.p[y.k]={s,t:Date.now()};etat.etape=null;etat.cherche=null;garder()
  let i=P.findIndex((x,n)=>n>vu&&!e(x.k));if(i<0)i=P.findIndex(x=>!e(x.k))
  aller(i<0?vu:i)
  const mot=`N° ${de+1} : ${MOT[s].toLowerCase()}`,annuler=()=>{if(avant)etat.p[y.k]=avant;else delete etat.p[y.k];garder();aller(de)}
  dire(mot,annuler);if(i>=0)preparer().then(ok=>ok&&dire(`${mot}. Code du n° ${i+1} copié`,annuler))
}
const etape=n=>{etat.etape=[P[vu].k,n];garder();montre();setTimeout(fiche,50)}
async function code(){const k=P[vu].k;partir();dire(await preparer()?`${k} est copié`:`Copie impossible, note le code ${k}`);etape(2)}
function liste(){
  const l=$('#liste');l.hidden=false;$('#menu').setAttribute('aria-expanded','true')
  l.innerHTML=`<div class="barre"><h1>${esc(A.nom)}</h1><button id="fermer">Fermer</button></div>
    <div class="sorties">${Object.entries(D.j).map(([j,d])=>`<button data-j="${j}" ${j===jour?'aria-current="true"':''}><b>Sortie ${j}</b><span>${reste(j)?`${d.p.length-reste(j)} sur ${d.p.length}`:'Terminée'}</span><span>${duree(d.min)} en tout</span></button>`).join('')}</div>
    ${groupes().map(g=>`<h2>${esc(g.n)}</h2><ol>${g.l.map(i=>{const y=P[i],s=e(y.k);return`<li><button data-i="${i}" class="${s?'ok':''}"><span class="num">${i+1}</span><span>${esc(y.s)}${y.b?`, près de ${esc(y.b[0])}`:''}<small>${s?MOT[s]:y.k}</small></span></button></li>`}).join('')}</ol>`).join('')}
    ${rat()?`<h2>Après le dernier panneau</h2><p>Le retour par des rues nouvelles ajoute environ ${duree(rat().plus)}. Sortie entière : environ ${duree(D.j[jour].min+rat().plus)}.</p><button class="bloc" data-r="voir">Ratissage : ${esc(zone())}</button>`:''}
    <h2>Les consignes</h2><ol class="consignes">${CONSIGNES.map(t=>`<li>${t}</li>`).join('')}</ol>
    <a class="bloc" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texteBilan())}">Envoyer le bilan par WhatsApp</a>`
  l.scrollTop=0
}
const SECU=['Gare-toi <b>juste à côté du panneau</b>, au bord. Moto verrouillée et en vue.','En ville, panneau juste en face : traverse quand la rue est libre, sans faire le tour.','Autoroute, bretelle, voie rapide : arrive dans le sens du panneau et arrête-toi sur le bord, de son côté. <b>Ne la traverse jamais à pied.</b>','Sur une voie rapide, fais la vue d’ensemble à un premier arrêt, puis avance la moto jusqu’au panneau.','Ailleurs, recule sur le trottoir, jamais sur la route. Pas de place : prends la photo de plus près.']
const CONSIGNES=[...SECU,'Touche « Y aller » : Google Maps reçoit neuf arrêts à la fois, dans l’ordre. Garde cet ordre.','Ouvre SensQuest seulement une fois devant le panneau.','Recule pour la vue d’ensemble, puis reviens prendre l’affiche de près.','Après l’affiche, avance encore un peu et prends la position GPS, le plus près possible du panneau. Tu peux rester sur ta moto. Jamais depuis l’endroit où tu as reculé.','Colle le code dans « Observations libres », la dernière question.','Relevé envoyé : touche « Relevé fait ». Panneau entièrement vide : touche « Vide, je continue », sans questionnaire ni photo.','En ville, si tu peux te garer sans danger, relève aussi l’abribus ou le petit panneau qui n’a ni numéro ni point gris : touche « Nouveau panneau ».','Pas de réseau, un appel, le téléphone éteint : ton avancement reste enregistré. Rouvre la page, elle reprend où tu étais.','Arrête toujours la moto avant de toucher le téléphone.']
const fermer=()=>{$('#liste').hidden=true;$('#menu').setAttribute('aria-expanded','false')}
let ou,suivi
function distance(){const x=$('#loin');if(x&&ou)x.textContent=`. Tu es à ${metres(carte.distance(ou,[P[vu].la,P[vu].lo]))}.`}
function moi(){
  if(ou)carte.setView(ou,16,{animate:false})
  if(suivi!=null)return
  if(!navigator.geolocation)return dire('Ce téléphone ne donne pas la position')
  suivi=navigator.geolocation.watchPosition(p=>{const un=!ou;ou=[p.coords.latitude,p.coords.longitude];point??=L.marker(ou,{icon:L.divIcon({className:'moi',iconSize:[20,20]}),zIndexOffset:2000}).addTo(carte);point.setLatLng(ou);if(un)carte.setView(ou,16,{animate:false});distance()},
    x=>{navigator.geolocation.clearWatch(suivi);suivi=null;dire(x.code===1?'Autorise la position pour cette page':'Position introuvable pour le moment')},{enableHighAccuracy:true,maximumAge:5000})
}
document.addEventListener('click',v=>{
  const b=v.target.closest('button,[data-g],[data-r]');if(!b)return;const d=b.dataset
  if(d.n)d.n==='copier'?copierNeuf():finNeuf(d.n==='fait');else if(b.id==='nouveau'||b.id==='nouveau2')nouveau()
  else if(d.r)({voir:montrerRat,retour:()=>aller(P.length-1),fini:finRat,aller:()=>{partir();if(!etat.r?.[jour]){(etat.r??={})[jour]={d:Date.now()};garder()}setTimeout(fiche,50)}})[d.r]()
  else if(d.v)+d.v>0&&vu===P.length-1?montrerRat():aller(vu+ +d.v);else if(d.i){etat.revoir=true;fermer();aller(+d.i)}else if(d.j)sortie(d.j);else if(d.m==='introuvable'&&etat.cherche!==P[vu].k){etat.cherche=P[vu].k;garder();fiche()}else if(d.m)marquer(d.m)
  else if(d.g==='0'){partir();etat.trajet=trajet().k;const k=P[vu].k;if(etat.copie===k)etape(2);else preparer().then(()=>etape(pret(k)))}
  else if(d.g==='1'||b.id==='plaque')code();else if(d.g==='2')marquer('fait')
  else if(b.id==='plus')plier();else if(b.id==='grand'){const g=document.body.classList.toggle('grand');b.textContent=g?'Réduire':'Agrandir';b.setAttribute('aria-pressed',g);dessin()}else if(b.id==='menu')$('#liste').hidden?liste():fermer();else if(b.id==='fermer')fermer()
  else if(b.id==='tout')carte.fitBounds(P.map(p=>[p.la,p.lo]),{padding:[24,24],animate:false});else if(b.id==='moi')moi();
  else if(b.id==='refaire'){delete etat.p[P[vu].k];garder();aller(vu)}
  else if(b.id==='revoir'){etat.revoir=true;aller(0)}else if(b.id==='copieBilan')copier(texteBilan()).then(o=>dire(o?'Bilan copié':'Copie impossible'))
})
async function lancer(){
  const x=await ouvrir('terrain-lien');D=x.D;A={id:x.id,nom:D.nom,cle:x.cle};document.title=`Itinéraire, ${D.nom}`
  CODES=Object.values(D.j).flatMap(d=>d.p.map(y=>y.k)).sort();SOMME=(CODES.join().split('').reduce((h,c)=>(h*31+c.charCodeAt(0))%46656,7)+46656).toString(36)
  const copies=[lire(cle(),null),await ranger(()=>enBase(b=>b.get(cle()))).catch(()=>null)].filter(c=>c?.p).sort((a,b)=>(b.maj||0)-(a.maj||0))
  etat=copies[0]||{p:{}};etat.debut??={};const pris=depuisLien(x.suite);if(x.suite?.startsWith(SOMME))horairesDuLien(x.jour,x.temps);navigator.storage?.persist?.().catch(()=>{})
  const ios=/iPhone|iPad/.test(navigator.userAgent)
  if(ios&&!/Safari\//.test(navigator.userAgent)){$('#chrome').hidden=false;$('#chrome a span').textContent='Safari'}
  else if(!ios&&/; wv\)|FBAN|FBAV|Instagram|Messenger/.test(navigator.userAgent)){$('#chrome').hidden=false;$('#chrome a').href=`intent://${location.host}${location.pathname}#${x.id}-${x.cle}-${x.jour||''}#Intent;scheme=https;package=com.android.chrome;end`}
  carte=L.map('carte',{zoomControl:false,keyboard:false,zoomSnap:.5});tuiles(carte);fond=L.layerGroup().addTo(carte);couche=L.layerGroup().addTo(carte)
  sortie(x.jour in D.j?x.jour:reste(etat.jour in D.j?etat.jour:1)?etat.jour in D.j?etat.jour:1:Object.keys(D.j).find(j=>reste(j))??Object.keys(D.j).length)
  if(pris)dire(`Avancement retrouvé : ${pris} ${pris>1?'panneaux':'panneau'}`)
  new ResizeObserver(()=>carte.invalidateSize()).observe($('#carte'))
}
addEventListener('hashchange',()=>location.reload())
lancer().catch(refus)
