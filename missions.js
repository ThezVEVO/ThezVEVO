/* THEZVEVO · contratos recurrentes, pase limitado e inventario cosmético */
(() => {
'use strict';
const KEY='thezMissionsV3', INVENTORY='thezInventory', SEASON_ID='VEVO-2026-12';
const SEASON={id:SEASON_ID,name:'Temporada 01 · La señal VEVO',maxLevel:30,xpPerLevel:1000};
const $=s=>document.querySelector(s), pad=n=>String(n).padStart(2,'0');
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const weekKey=(d=new Date())=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return dayKey(x)};
const owned=()=>{try{const c=JSON.parse(localStorage.getItem('vevoCards')||'{}');return Object.keys(c).filter(k=>Number(c[k])>0)}catch{return[]}};
const fresh=()=>({daily:{period:dayKey(),arcade:false,cards:false,pulls:0,score:0,games:0,gameIds:[],seconds:0,casinoProgress:{},claimed:[]},weekly:{period:weekKey(),pulls:0,newCards:[],activeDays:[],baseline:owned(),score:0,games:0,gameKeys:[],seconds:0,casinoProgress:{},claimed:[]},pass:{season:SEASON.id,xp:0,claimed:[]}});
let state;try{const old=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem('thezMissionsV2')||'null');state={...fresh(),...(old||{}),daily:{...fresh().daily,...(old?.daily||{})},weekly:{...fresh().weekly,...(old?.weekly||{})},pass:{...fresh().pass,...(old?.pass||{})}}}catch{state=fresh()}
if(state.pass.season!==SEASON.id)state.pass={season:SEASON.id,xp:0,claimed:[]};
for(const t of ['daily','weekly']){state[t].claimed=Array.isArray(state[t].claimed)?state[t].claimed:[];}
state.daily.gameIds=Array.isArray(state.daily.gameIds)?state.daily.gameIds:[];state.daily.casinoProgress=state.daily.casinoProgress&&typeof state.daily.casinoProgress==='object'?state.daily.casinoProgress:{};state.weekly.casinoProgress=state.weekly.casinoProgress&&typeof state.weekly.casinoProgress==='object'?state.weekly.casinoProgress:{};state.weekly.activeDays=Array.isArray(state.weekly.activeDays)?state.weekly.activeDays:[];state.weekly.newCards=Array.isArray(state.weekly.newCards)?state.weekly.newCards:[];state.weekly.gameKeys=Array.isArray(state.weekly.gameKeys)?state.weekly.gameKeys:[];
const save=()=>localStorage.setItem(KEY,JSON.stringify(state));
let inventoryFilter = ['all','frame','banner','title','decoration','badge'].includes(localStorage.getItem('thezInventoryFilter')) ? localStorage.getItem('thezInventoryFilter') : 'all';
const balance=()=>Math.max(0,Number(localStorage.getItem('vevoCoins')??50)||0);
function periods(){const d=dayKey(),w=weekKey();if(state.daily.period!==d)state.daily={...fresh().daily,period:d};if(state.weekly.period!==w)state.weekly={...fresh().weekly,period:w,baseline:owned()};save()}
function active(){const d=dayKey();if(!state.weekly.activeDays.includes(d))state.weekly.activeDays.push(d)}
const daily=[
{id:'arcade',title:'Ronda de reconocimiento',desc:'Completá una partida en el Arcade.',hint:'Cualquier minijuego cuenta al terminar una partida válida.',goal:1,reward:55,get:()=>+state.daily.arcade},
{id:'cards',title:'Revisá el archivo',desc:'Entrá al álbum y consultá tu colección.',hint:'Explorá las cartas que tenés guardadas.',goal:1,reward:40,get:()=>+state.daily.cards},
{id:'pulls',title:'Abastecimiento intensivo',desc:'Abrí 12 cartas de sobres.',hint:'Cada carta de una tirada x10 cuenta individualmente.',goal:12,reward:90,get:()=>state.daily.pulls},
{id:'score',title:'Turno de entrenamiento',desc:'Conseguí 12.000 puntos en minijuegos.',hint:'Sumá puntos en una o varias partidas; no hay límite de farmeo.',goal:12000,reward:110,get:()=>state.daily.score},
{id:'games',title:'Probá el catálogo',desc:'Completá partidas en 5 juegos diferentes.',hint:'Cada juego cuenta una sola vez por día para esta misión.',goal:5,reward:100,get:()=>state.daily.games},
{id:'time',title:'Una visita en serio',desc:'Acumulá 20 minutos de actividad en la página.',hint:'El tiempo solo avanza mientras la pestaña está visible.',goal:1200,reward:100,get:()=>state.daily.seconds},
{id:'blackjack',title:'Veintiuno en la mesa',desc:'Completá una mano de Black Jack.',hint:'Repartí, pedí cartas o plantate para cerrar la mano.',goal:1,reward:65,get:()=>state.daily.casinoProgress.blackjackHands||0},
{id:'mines',title:'Campo de entrenamiento',desc:'Revelá 20 casillas seguras en Busca Minas.',hint:'Cada casilla segura nueva cuenta, incluso entre varios campos.',goal:20,reward:75,get:()=>state.daily.casinoProgress.minesCells||0},
{id:'flappy',title:'Primer vuelo',desc:'Superá 5 tuberías en Flappy Bird.',hint:'Cada par de tuberías atravesado suma progreso.',goal:5,reward:70,get:()=>state.daily.casinoProgress.flappyPipes||0},
{id:'crossy',title:'Cruce de reconocimiento',desc:'Cruzá 10 carriles en Crossy Road.',hint:'Solo cuentan los carriles nuevos que alcanzás en una partida.',goal:10,reward:75,get:()=>state.daily.casinoProgress.crossyLanes||0}
];
const weekly=[
{id:'days',title:'Presencia constante',desc:'Ingresá en 5 días diferentes de esta semana.',hint:'Los días se cuentan por separado; no se pueden completar en una sola sesión.',goal:5,reward:260,get:()=>state.weekly.activeDays.length},
{id:'time',title:'Guardia extendida',desc:'Acumulá 8 horas de actividad durante la semana.',hint:'Se suma el tiempo con la página abierta y visible.',goal:28800,reward:360,get:()=>state.weekly.seconds},
{id:'pulls',title:'Operación abastecimiento',desc:'Abrí 180 cartas de sobres esta semana.',hint:'Las cartas de tiradas x10 cuentan individualmente.',goal:180,reward:350,get:()=>state.weekly.pulls},
{id:'newcards',title:'Colección de élite',desc:'Conseguí 30 cartas que no tenías al comenzar la semana.',hint:'Las cartas repetidas no cuentan.',goal:30,reward:420,get:()=>state.weekly.newCards.length},
{id:'score',title:'Dominio del Arcade',desc:'Acumulá 100.000 puntos en minijuegos.',hint:'Se suman todos los resultados; las ganancias de fichas no tienen tope.',goal:100000,reward:500,get:()=>state.weekly.score||0},
{id:'games',title:'Polivalente',desc:'Completá 50 partidas durante la semana.',hint:'Podés repetir juegos; cada partida completada suma.',goal:50,reward:420,get:()=>state.weekly.games||0},
{id:'blackjack',title:'Racha de veintiuno',desc:'Ganás 5 manos de Black Jack.',hint:'Se cuentan las victorias obtenidas durante la semana.',goal:5,reward:280,get:()=>state.weekly.casinoProgress.blackjackWins||0},
{id:'mines',title:'Desminado experto',desc:'Despejá 3 campos completos en Busca Minas.',hint:'Tenés que revelar todas las casillas seguras de cada tablero.',goal:3,reward:320,get:()=>state.weekly.casinoProgress.minesWins||0},
{id:'flappy',title:'Aleteo legendario',desc:'Superá 30 tuberías en Flappy Bird durante la semana.',hint:'Se acumulan las tuberías superadas en todas tus partidas.',goal:30,reward:320,get:()=>state.weekly.casinoProgress.flappyPipes||0},
{id:'crossy',title:'Pollo imparable',desc:'Cruzá 100 carriles en Crossy Road.',hint:'Se acumulan tus avances de todas las partidas de la semana.',goal:100,reward:360,get:()=>state.weekly.casinoProgress.crossyLanes||0}
];
const progress=m=>Math.max(0,Math.min(m.goal,Number(m.get())||0));
const fmt=(n)=>n>=3600?`${Math.floor(n/3600)}h ${pad(Math.floor(n%3600/60))}m`:`${Math.floor(n/60)}m ${pad(n%60)}s`;
function missionHTML(type,m){const p=progress(m),done=p>=m.goal,claimed=state[type].claimed.includes(m.id),pct=Math.round(p/m.goal*100),v=m.id==='time'?fmt(p):`${p.toLocaleString('es-AR')}/${m.goal.toLocaleString('es-AR')}`;return `<article class="mission-item ${done?'is-complete':''} ${claimed?'is-claimed':''}"><div class="mission-item-main"><div class="mission-item-copy"><strong>${safe(m.title)}</strong><p>${safe(m.desc)}</p><small>${safe(m.hint)}</small></div><div class="mission-item-reward"><b>+${m.reward}</b><span>FICHAS</span></div></div><div class="mission-progress-row"><div class="mission-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${m.goal}" aria-valuenow="${p}"><i style="width:${pct}%"></i></div><span class="mission-count">${v}</span></div><button class="btn mission-claim ${done&&!claimed?'primary':''}" data-mission="${type}:${m.id}" ${!done||claimed?'disabled':''}>${claimed?'RECLAMADA':done?'RECLAMAR':'EN PROGRESO'}</button></article>`}
const EXTRA_PASS_REWARDS={
  3:{kind:'title',name:'Navegante de Medianoche',rarity:'rare'},
  5:{kind:'frame',name:'Marco Astrolabio',rarity:'rare'},
  7:{kind:'decoration',name:'Adorno: Brújula de Latón',rarity:'rare',icon:'✥'},
  8:{kind:'title',name:'Corsario del Vacío',rarity:'rare'},
  9:{kind:'frame',name:'Marco Obsidiana',rarity:'rare'},
  11:{kind:'title',name:'Capitán de la Deriva',rarity:'rare'},
  12:{kind:'frame',name:'Marco Eclipse Carmesí',rarity:'epic'},
  13:{kind:'decoration',name:'Adorno: Rosa de los Vientos',rarity:'epic',icon:'✺'},
  14:{kind:'title',name:'Dueño de la Marea',rarity:'epic'},
  16:{kind:'decoration',name:'Adorno: Prisma Umbrío',rarity:'rare',icon:'⌬'},
  17:{kind:'frame',name:'Marco Sangre Lunar',rarity:'epic'},
  18:{kind:'title',name:'Heraldo del Conglomerado',rarity:'epic'},
  19:{kind:'title',name:'Testigo del Naufragio',rarity:'epic'},
  21:{kind:'decoration',name:'Adorno: Diente de Leviatán',rarity:'epic',icon:'♢'},
  22:{kind:'frame',name:'Marco Aurora Abisal',rarity:'legendary'},
  23:{kind:'title',name:'Soberano de la Marea',rarity:'legendary'},
  24:{kind:'decoration',name:'Adorno: Corona de Ceniza',rarity:'epic',icon:'♛'},
  25:{kind:'frame',name:'Marco Nebulosa',rarity:'legendary'},
  27:{kind:'title',name:'Leyenda del After',rarity:'legendary'},
  28:{kind:'frame',name:'Marco Tempestad Carmesí',rarity:'legendary'},
  29:{kind:'decoration',name:'Adorno: Sello del Eclipse',rarity:'legendary',icon:'✥'}
};
const rewards=Array.from({length:SEASON.maxLevel},(_,i)=>{const level=i+1,xp=level*SEASON.xpPerLevel;if(EXTRA_PASS_REWARDS[level])return{xp,...EXTRA_PASS_REWARDS[level]};if(level<=5)return{xp,kind:'coins',name:`${50+level*10} fichas`,amount:50+level*10};if(level===6)return{xp,kind:'title',name:'Recluta VEVO'};if(level===10)return{xp,kind:'title',name:'Veterano del Arcade'};if(level===15)return{xp,kind:'frame',name:'Marco Neón Carmesí',rarity:'rare'};if(level===20)return{xp,kind:'decoration',name:'Adorno: Núcleo VEVO',rarity:'epic',icon:'◈'};if(level===25)return{xp,kind:'frame',name:'Marco Galaxia',rarity:'epic'};if(level===30)return{xp,kind:'frame',name:'Marco Señal Absoluta',rarity:'legendary'};return{xp,kind:'coins',name:`${80+level*5} fichas`,amount:80+level*5}});
function inventory(){
 try {
  const list=JSON.parse(localStorage.getItem(INVENTORY)||'[]');
  const now=Date.now();
  if(!Array.isArray(list))return [];
  const seen=new Set();
  return list.filter(x=>{
   if(x.source==='thezos-shop')return false;
   if(x.expiresAt&&Number(x.expiresAt)<=now)return false;
   const key=`${String(x.kind||'').toLowerCase()}:${String(x.name||x.id||'').trim().toLowerCase()}`;
   if(seen.has(key))return false;seen.add(key);return true;
  });
 } catch { return []; }
}
function setInventory(a){localStorage.setItem(INVENTORY,JSON.stringify(a));window.dispatchEvent(new CustomEvent('thez:inventory-updated'))}
const PASS_BADGES=[
{level:2,id:'pass-badge-02',name:'Voto de Acero',rarity:'common',image:'badge-01.png'},
{level:4,id:'pass-badge-04',name:'Corazón Remendado',rarity:'common',image:'badge-02.png'},
{level:6,id:'pass-badge-06',name:'Promesa Sellada',rarity:'rare',image:'badge-03.png'},
{level:8,id:'pass-badge-08',name:'Pacto Esmeralda',rarity:'rare',image:'badge-04.png'},
{level:10,id:'pass-badge-10',name:'Juramento Carmesí',rarity:'rare',image:'badge-05.png'},
{level:12,id:'pass-badge-12',name:'Alas de Esmeralda',rarity:'epic',image:'badge-06.png'},
{level:15,id:'pass-badge-15',name:'Batalla Encarnada',rarity:'epic',image:'badge-07.png'},
{level:18,id:'pass-badge-18',name:'Cruz Encadenada',rarity:'epic',image:'badge-08.png'},
{level:22,id:'pass-badge-22',name:'Sello Alado',rarity:'legendary',image:'badge-09.png'},
{level:26,id:'pass-badge-26',name:'Corazón Prisionero',rarity:'legendary',image:'badge-10.png'},
{level:30,id:'pass-badge-30',name:'Ojo del Vigía',rarity:'legendary',image:'badge-11.png'}
];
function grantPassBadges(){
 const level=Math.min(SEASON.maxLevel,Math.floor(state.pass.xp/SEASON.xpPerLevel));
 const items=inventory();let changed=false;
 for(const b of PASS_BADGES){if(level>=b.level&&!items.some(x=>x.id===b.id)){items.push({id:b.id,kind:'badge',name:b.name,rarity:b.rarity,image:b.image,source:SEASON.id});changed=true}}
 if(changed)setInventory(items);
}
function badgeImage(x,cls=''){const ok=x?.kind==='badge'&&/^(?:badge-\d{2}\.(?:png|webp)|supporter-(?:normal|elite|supreme)\.svg)$/.test(x.image||'');const src=String(x?.image||'').startsWith('supporter-')?`assets/supporters/${x.image}`:`assets/badges/${x.image}`;return ok?`<img class="${cls}" src="${src}" alt="${safe(x.name)}" loading="lazy" decoding="async">`:''}
function migrateInventory(){const items=inventory();let old=[];try{old=JSON.parse(localStorage.getItem('thezBattlePassCosmetics')||'[]')}catch{}old.forEach(x=>{if(!items.some(y=>y.name===x.name))items.push({id:'legacy-'+x.name,kind:x.kind,name:x.name,rarity:x.kind==='frame'?'rare':'common',source:'legacy'})});if(items.length)setInventory(items)}
function equipped(){
 let eq={};try{eq=JSON.parse(localStorage.getItem('thezEquippedCosmetics')||'{}')||{}}catch{eq={}}
 if(!Array.isArray(eq.titles))eq.titles=eq.title?[eq.title]:[];delete eq.title;
 if(!Array.isArray(eq.badges))eq.badges=eq.badge?[eq.badge]:[];delete eq.badge;
 const items=inventory();
 eq.titles=[...new Set(eq.titles)].filter(id=>items.some(x=>x.id===id&&x.kind==='title'));
 eq.badges=[...new Set(eq.badges)].filter(id=>items.some(x=>x.id===id&&x.kind==='badge')).slice(0,5);
 for(const kind of ['frame','decoration','banner'])if(eq[kind]&&!items.some(x=>x.id===eq[kind]&&x.kind===kind))delete eq[kind];
 return eq;
}
function saveEquipped(eq){localStorage.setItem('thezEquippedCosmetics',JSON.stringify(eq))}
function equip(id,kind){
 const item=inventory().find(x=>x.id===id&&x.kind===kind);if(!item)return;
 const eq=equipped();
 if(kind==='title'){
  eq.titles=eq.titles||[];
  eq.titles=eq.titles.includes(id)?eq.titles.filter(x=>x!==id):[...new Set([...eq.titles,id])];
 }else if(kind==='badge'){
  eq.badges=eq.badges||[];
  if(eq.badges.includes(id))eq.badges=eq.badges.filter(x=>x!==id);
  else if(eq.badges.length>=5){toast('Podés exhibir hasta 5 insignias en el banner.');return;}
  else eq.badges.push(id);
 }else if(eq[kind]===id){delete eq[kind]}else{eq[kind]=id}
 saveEquipped(eq);renderInventory();applyCosmetics();
}
function frameStyleFor(frame){
 const name=String(frame?.name||'').toLowerCase(),id=String(frame?.id||'').toLowerCase();
 if(id.includes('easter-egg'))return 'easter-cryptic';
 if(id.includes('supporter-normal'))return 'supporter-normal';
 if(id.includes('supporter-elite'))return 'supporter-elite';
 if(id.includes('supporter-supreme'))return 'supporter-supreme';
 if(name.includes('astrolabio'))return 'astrolabe';
 if(name.includes('obsidiana'))return 'obsidian';
 if(name.includes('sangre lunar'))return 'blood-moon';
 if(name.includes('nebulosa'))return 'nebula';
 if(name.includes('neón')||name.includes('neon'))return 'neon-crimson';
 if(name.includes('galaxia'))return 'galaxy';
 if(name.includes('señal'))return 'signal';
 if(name.includes('eclipse'))return 'eclipse';
 if(name.includes('aurora'))return 'aurora';
 if(name.includes('tempestad'))return 'tempest';
 return 'custom';
}
function frameHue(frame){let h=0;for(const c of String(frame?.id||frame?.name||'frame'))h=(h*31+c.charCodeAt(0))%360;return h}
function decorationMark(item){
 const name=String(item?.name||'').toLowerCase();
 if(name.includes('núcleo')||name.includes('nucleo'))return '◈';
 if(name.includes('prisma'))return '⌬';
 if(name.includes('ceniza')||name.includes('corona'))return '♛';
 if(name.includes('eclipse'))return '✥';
 if(name.includes('piloto'))return '⌖';
 if(name.includes('sello'))return '✥';
 if(name.includes('cristal'))return '⬡';
 if(name.includes('estrella'))return '✧';
 if(name.includes('alas'))return '⟡';
 if(name.includes('corazón')||name.includes('corazon'))return '♡';
 if(name.includes('cadena'))return '⛓';
 if(name.includes('ojo'))return '◎';
 if(name.includes('murciélago')||name.includes('murcielago'))return '⛧';
 if(name.includes('brújula')||name.includes('brujula'))return '✥';
 if(name.includes('rosa de los vientos'))return '✺';
 if(name.includes('leviatán')||name.includes('leviatan'))return '♢';
 if(name.includes('vevo'))return '◈';
 const uniqueMarks=['✣','✥','⌬','⟡','✧','♜','⚝','⛨'];
 const seed=String(item?.id||item?.name||'').split('').reduce((n,c)=>n+c.charCodeAt(0),0);
 return uniqueMarks[seed%uniqueMarks.length];
}
function rarityLabel(r){return ({common:'COMÚN',rare:'RARO',epic:'ÉPICO',legendary:'LEGENDARIO',mythic:'MÍTICO'})[r]||String(r||'COMÚN').toUpperCase()}
function applyCosmetics(){
 const items=inventory(),eq=equipped(),avatar=$('#profileAvatar'),banner=items.find(x=>x.id===eq.banner);
 const frame=items.find(x=>x.id===eq.frame),titles=(eq.titles||[]).map(id=>items.find(x=>x.id===id)).filter(Boolean),dec=items.find(x=>x.id===eq.decoration),badges=(eq.badges||[]).map(id=>items.find(x=>x.id===id&&x.kind==='badge')).filter(Boolean);
 const bannerEl=$('#profileBanner');if(bannerEl){if(banner){bannerEl.dataset.supporterBanner=String(banner.id||'').replace(/[^a-z0-9_-]/gi,'');bannerEl.title=`Fondo equipado: ${banner.name}`;}else{delete bannerEl.dataset.supporterBanner;bannerEl.title='Banner de perfil';}}
 if(avatar){
  avatar.classList.remove('cosmetic-frame-common','cosmetic-frame-rare','cosmetic-frame-epic','cosmetic-frame-legendary');
  if(frame){const hue=frameHue(frame);avatar.classList.add(`cosmetic-frame-${frame.rarity||'common'}`);avatar.dataset.frameStyle=frameStyleFor(frame);avatar.dataset.frameId=String(frame.id||'').replace(/[^a-z0-9_-]/gi,'');avatar.style.setProperty('--frame-hue',`${hue}deg`);avatar.style.setProperty('--frame-duration',`${4+(hue%9)*.37}s`);}
  else{delete avatar.dataset.frameStyle;delete avatar.dataset.frameId;avatar.style.removeProperty('--frame-hue');avatar.style.removeProperty('--frame-duration')}
  avatar.title=frame?`Marco equipado: ${frame.name}`:'Sin marco equipado';
  const old=$('#profileDecoration');if(old)old.remove();
  if(dec){const decoId=String(dec.id||'').replace(/[^a-z0-9_-]/gi,'');avatar.dataset.decorationId=decoId;const el=document.createElement('span');el.id='profileDecoration';el.className=`profile-decoration rarity-${safe(dec.rarity||'common')}`;el.dataset.decorationId=decoId;el.textContent=decorationMark(dec);el.title=`Adorno: ${dec.name}`;avatar.append(el)}else{delete avatar.dataset.decorationId}
 }
 const badgeShelf=$('#profileBannerBadges');
 if(badgeShelf){
  badgeShelf.innerHTML=badges.map((b,i)=>{
   const art=badgeImage(b,'profile-banner-badge-art')||`<span class="profile-banner-badge-fallback">${safe(b.icon||'✦')}</span>`;
   return `<span class="profile-banner-badge rarity-${safe(b.rarity||'common')}" title="${safe(b.name)}" style="--badge-order:${i}">${art}</span>`;
  }).join('');
  badgeShelf.hidden=!badges.length;
 }
 const display=$('#profileCosmeticsDisplay');
 if(display){
  display.innerHTML=titles.length?`<div class="profile-cosmetic-group profile-cosmetic-titles"><small>TÍTULOS EQUIPADOS</small><div>${titles.map(t=>`<span class="beta-equipped-title rarity-${safe(t.rarity||'common')}">${safe(t.name)}</span>`).join('')}</div></div>`:'';
  display.hidden=!titles.length;
 }
}
window.vevoApplyCosmetics=applyCosmetics;
function grantEasterEggCosmetics(){
 const items=inventory();let changed=false;
 const unique=[
  {id:'easter-egg-frame-cryptic',kind:'frame',name:'Marco: Secreto del Murciélago',rarity:'epic',source:'easter-egg',icon:'☾'},
  {id:'easter-egg-decoration-sigil',kind:'decoration',name:'Adorno: Sello del Murciélago',rarity:'epic',source:'easter-egg',icon:'⛧'}
 ];
 for(const item of unique){if(!items.some(x=>x.id===item.id)){items.push(item);changed=true}}
 if(changed){setInventory(items);toast('¡Secreto descubierto! Conseguí el marco y el adorno épicos exclusivos del Murciélago.');}
 return changed;
}
if(localStorage.getItem('vevoAvatarSecretClaimed')==='true')grantEasterEggCosmetics();
window.vevoGrantEasterEggCosmetics=grantEasterEggCosmetics;
function renderInventory(){
 const root=$('#cosmeticInventory');if(!root)return;
 const items=inventory(),eq=equipped(),tabs=[['all','Todo'],['frame','Marcos'],['banner','Fondos'],['title','Títulos'],['decoration','Adornos'],['badge','Insignias']];
 const shown=inventoryFilter==='all'?items:items.filter(x=>x.kind===inventoryFilter);
 const labels={frame:'MARCO',banner:'FONDO',title:'TÍTULO',decoration:'ADORNO',badge:'INSIGNIA'};
 root.innerHTML=`<div class="inventory-head"><div><span class="mono">INVENTARIO VEVO</span><h3>Tu vitrina de recompensas</h3></div><span>${items.length} objetos · ${(eq.badges||[]).length}/5 insignias en banner</span></div>
 <div class="inventory-tabs" role="tablist" aria-label="Filtrar inventario">${tabs.map(([id,label])=>`<button class="btn ${inventoryFilter===id?'active':''}" data-inv-filter="${id}" role="tab" aria-selected="${inventoryFilter===id}">${label}</button>`).join('')}</div>
 <div class="inventory-grid">${shown.length?shown.map(x=>{
  const equippedNow=x.kind==='title'?(eq.titles||[]).includes(x.id):x.kind==='badge'?(eq.badges||[]).includes(x.id):eq[x.kind]===x.id;
  const preview=x.kind==='badge'?(badgeImage(x,'inventory-badge-art')||`<span>${safe(x.icon||'✦')}</span>`):x.kind==='frame'?`<span class="frame-preview frame-preview-${frameStyleFor(x)}" style="--frame-hue:${frameHue(x)}deg"></span>`:x.kind==='title'?'<span class="inventory-title-mark">♛</span>':x.kind==='banner'?`<span class="banner-preview banner-preview-${safe(String(x.id||'').replace(/[^a-z0-9_-]/gi,''))}"></span>`:`<span class="decoration-preview">${safe(decorationMark(x))}</span>`;
  const expiry=x.expiresAt?`<small class="inventory-expiry">TEMPORAL · ${Math.max(1,Math.ceil((Number(x.expiresAt)-Date.now())/3600000))} H RESTANTES</small>`:'';
  const actionLabel=equippedNow?'SACAR':x.kind==='title'?'EQUIPAR TÍTULO':x.kind==='badge'?(eq.badges.length>=5?'LÍMITE 5':'EXHIBIR EN BANNER'):`EQUIPAR ${labels[x.kind]||'OBJETO'}`;
  return `<article class="inventory-item rarity-${safe(x.rarity||'common')} ${equippedNow?'is-equipped':''}" data-kind="${safe(x.kind)}"><span class="rarity-label">${rarityLabel(x.rarity)}</span><div class="inventory-preview">${preview}</div><b>${safe(x.name)}</b><small>${labels[x.kind]||safe(x.kind)}</small>${expiry}<button class="btn ${equippedNow?'primary':''}" data-equip="${safe(x.id)}" data-kind="${safe(x.kind)}" ${!equippedNow&&x.kind==='badge'&&eq.badges.length>=5?'disabled':''}>${actionLabel}</button>${equippedNow?'<span class="inventory-equipped-state">✓ EN TU PERFIL</span>':''}</article>`;
 }).join(''):`<p class="game-msg inventory-empty">${items.length?'No tenés objetos en esta categoría todavía.':'Todavía no conseguiste objetos cosméticos. Seguí jugando y completando misiones.'}</p>`}</div>`;
}
function renderPass(){const xp=state.pass.xp,claimed=state.pass.claimed,level=Math.min(SEASON.maxLevel,Math.floor(xp/SEASON.xpPerLevel)),next=rewards.find(r=>xp<r.xp),pct=next?Math.min(100,(xp-(level*SEASON.xpPerLevel))/SEASON.xpPerLevel*100):100;const el=$('#battlePassProgress');if(!el)return;const badgeTrack=`<section class="pass-insignias"><div class="pass-insignias-heading"><div><span class="mono">COLECCIÓN DE TEMPORADA</span><h4>Insignias VEVO</h4><p>Desbloquealas y elegí hasta cinco para exhibirlas en el banner de tu perfil.</p></div><b>${PASS_BADGES.filter(b=>level>=b.level).length} / ${PASS_BADGES.length}</b></div><div class="pass-insignia-grid">${PASS_BADGES.map(b=>`<div class="pass-insignia ${level>=b.level?'unlocked':'locked'} rarity-${b.rarity}" title="${safe(b.name)} · Nivel ${b.level}"><img src="assets/badges/${b.image}" alt="${safe(b.name)}" loading="lazy" decoding="async"><span>${safe(b.name)}</span><small>${level>=b.level?'DESBLOQUEADA':`NIVEL ${b.level}`}</small></div>`).join('')}</div></section>`;el.innerHTML=`<div class="pass-top"><div><span class="mono">${safe(SEASON.name.toUpperCase())}</span><h3>${xp.toLocaleString('es-AR')} XP</h3><small>${next?`${(next.xp-xp).toLocaleString('es-AR')} XP para nivel ${level+1}`:`Temporada completada · ${SEASON.maxLevel} niveles`}</small></div><b>NIVEL ${level}/${SEASON.maxLevel}</b></div><div class="pass-track"><i style="width:${pct}%"></i></div>${badgeTrack}<div class="pass-rewards">${rewards.map((r,i)=>`<div class="pass-reward ${xp>=r.xp?'unlocked':''} ${claimed.includes(i)?'claimed':''} rarity-${r.rarity||'common'}"><span class="pass-level">NIVEL ${i+1}</span><b>${safe(r.name)}</b><small>${r.xp.toLocaleString('es-AR')} XP</small><button class="btn ${xp>=r.xp&&!claimed.includes(i)?'primary':''}" data-pass="${i}" ${xp<r.xp||claimed.includes(i)?'disabled':''}>${claimed.includes(i)?'OBTENIDA':xp>=r.xp?'RECLAMAR':'BLOQUEADA'}</button></div>`).join('')}</div>`}
function renderMissions(){const d=$('#dailyMissionList'),w=$('#weeklyMissionList');if(d)d.innerHTML=daily.map(m=>missionHTML('daily',m)).join('');if(w)w.innerHTML=weekly.map(m=>missionHTML('weekly',m)).join('');const c=$('#missionsCoinBalance');if(c)c.textContent=balance().toLocaleString('es-AR')}
function render(){renderMissions();renderPass();renderInventory();applyCosmetics()}
function toast(s){if(typeof window.showToast==='function')window.showToast(s);else console.info(s)}
function awardXP(n){const base=Math.max(0,Number(n)||0),mult=Math.max(1,Number(window.vevoSupportStore?.getPassXpMultiplier?.()||1));state.pass.xp=Math.min(SEASON.maxLevel*SEASON.xpPerLevel,state.pass.xp+Math.round(base*mult));grantPassBadges();save()}
function claim(type,id){const m=(type==='daily'?daily:weekly).find(x=>x.id===id);if(!m||progress(m)<m.goal||state[type].claimed.includes(id))return;state[type].claimed.push(id);awardXP(type==='daily'?80:220);const n=balance()+m.reward;if(typeof window.setCoins==='function')window.setCoins(n);else localStorage.setItem('vevoCoins',String(n));save();render();toast(`Misión completada: +${m.reward} fichas y ${type==='daily'?80:220} XP para el pase.`)}
function claimTier(i){const r=rewards[i];if(!r||state.pass.xp<r.xp||state.pass.claimed.includes(i))return;state.pass.claimed.push(i);if(r.kind==='coins'){const n=balance()+r.amount;if(typeof window.setCoins==='function')window.setCoins(n);else localStorage.setItem('vevoCoins',String(n))}else{const items=inventory();items.push({id:`${SEASON.id}-${i+1}`,kind:r.kind,name:r.name,rarity:r.rarity||'common',source:SEASON.id,icon:r.icon||(r.kind==='decoration'?'◈':undefined)});setInventory(items)}save();render();toast(`¡Recompensa desbloqueada: ${r.name}!`)}
function pull(count){periods();state.daily.pulls+=count;state.weekly.pulls+=count;const cur=owned(),base=new Set(state.weekly.baseline);state.weekly.newCards=cur.filter(x=>!base.has(x));save();renderMissions()}

function recordCasinoProgress(metrics={}){
 periods();let changed=false;
 for(const [key,value] of Object.entries(metrics)){
  const n=Math.max(0,Number(value)||0);if(!n)continue;
  state.daily.casinoProgress[key]=(Number(state.daily.casinoProgress[key])||0)+n;
  state.weekly.casinoProgress[key]=(Number(state.weekly.casinoProgress[key])||0)+n;
  changed=true;
 }
 if(changed){save();renderMissions()}
}
function recordProgress(id,points){periods();const n=Math.max(0,Number(points)||0);if(!n)return;state.daily.score+=n;state.weekly.score=(state.weekly.score||0)+n;save();renderMissions()}
function recordGame(id,points,completedRun){periods();const n=Math.max(0,Number(points)||0);state.daily.score+=n;state.weekly.score=(state.weekly.score||0)+n;const gameKey=`${dayKey()}|${id||'arcade'}`;const newKey=!state.weekly.gameKeys.includes(gameKey);if(newKey)state.weekly.gameKeys.push(gameKey);if(completedRun||newKey)state.weekly.games=(Number(state.weekly.games)||0)+1;if(id&&!state.daily.gameIds.includes(id)){state.daily.gameIds.push(id);state.daily.games=state.daily.gameIds.length}state.daily.arcade=true;save();renderMissions()}
function visit(id){periods();if(id==='cartas')state.daily.cards=true;save();render()}
function timers(){const now=new Date(),tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1),monday=new Date(now.getFullYear(),now.getMonth(),now.getDate()+(8-(now.getDay()||7)));const remaining=ms=>{const t=Math.max(0,Math.floor(ms/1000)),d=Math.floor(t/86400),h=Math.floor(t%86400/3600),m=Math.floor(t%3600/60),s=t%60;return{short:`${pad(h)}:${pad(m)}:${pad(s)}`,long:`${d}d ${pad(h)}:${pad(m)}:${pad(s)}`}};if($('#missionsDailyTimer'))$('#missionsDailyTimer').textContent=remaining(tomorrow-now).short;if($('#missionsWeeklyTimer'))$('#missionsWeeklyTimer').textContent=remaining(monday-now).long}
function refresh(){periods();grantPassBadges();active();const cur=owned(),base=new Set(state.weekly.baseline);state.weekly.newCards=cur.filter(x=>!base.has(x));render();timers();save()}
function init(){if(!$('#misiones'))return;migrateInventory();refresh();if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){visit(e.target.id);io.unobserve(e.target)}}),{threshold:.15});['arcade','cartas'].forEach(id=>{const el=document.getElementById(id);if(el)io.observe(el)})}document.addEventListener('click',e=>{const b=e.target.closest('[data-mission]');if(b){const [t,id]=b.dataset.mission.split(':');claim(t,id)}const p=e.target.closest('[data-pass]');if(p)claimTier(Number(p.dataset.pass));const eq=e.target.closest('[data-equip]');if(eq)equip(eq.dataset.equip,eq.dataset.kind);const un=e.target.closest('[data-unequip]');if(un){const x=equipped();if(un.dataset.unequip==='title')x.titles=[];else delete x[un.dataset.unequip];saveEquipped(x);renderInventory();applyCosmetics()}const f=e.target.closest('[data-inv-filter]');if(f){inventoryFilter=f.dataset.invFilter;localStorage.setItem('thezInventoryFilter',inventoryFilter);renderInventory();}});window.addEventListener('thez:inventory-updated',()=>{renderInventory();applyCosmetics()});window.addEventListener('thez:gacha-pull',e=>pull(Math.max(1,Number(e.detail?.count)||1)));window.addEventListener('thez:game-progress',e=>recordProgress(e.detail?.id,e.detail?.score));window.addEventListener('thez:game-complete',e=>recordGame(e.detail?.id,e.detail?.score,e.detail?.completedRun));window.addEventListener('thez:casino-progress',e=>recordCasinoProgress(e.detail?.metrics||{}));window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('storage',e=>{if(['vevoCoins','vevoCards'].includes(e.key))refresh()});setInterval(()=>{periods();if(!document.hidden){state.daily.seconds++;state.weekly.seconds=(state.weekly.seconds||0)+1;active()}timers();if(state.daily.seconds%5===0)renderMissions();save()},1000)}
window.vevoMissionsDev={
 addXP(n){awardXP(Math.max(0,Number(n)||0));render();return state.pass.xp},
 completeMissions(type){periods();if(type==='daily'){state.daily.arcade=true;state.daily.cards=true;state.daily.pulls=12;state.daily.score=12000;state.daily.gameIds=['dev-1','dev-2','dev-3','dev-4','dev-5'];state.daily.games=5;state.daily.seconds=1200;}else{state.weekly.activeDays=['d1','d2','d3','d4','d5'];state.weekly.pulls=180;state.weekly.newCards=Array.from({length:30},(_,i)=>'dev-card-'+i);state.weekly.score=100000;state.weekly.games=50;state.weekly.gameKeys=Array.from({length:50},(_,i)=>'dev-game-'+i);state.weekly.seconds=28800;}save();renderMissions()},
 unlockBadges(){const items=inventory();for(const b of PASS_BADGES)if(!items.some(x=>x.id===b.id))items.push({id:b.id,kind:'badge',name:b.name,rarity:b.rarity,image:b.image,source:SEASON.id});setInventory(items);render();},
 grantAllCosmetics(){
  const items=inventory().filter(x=>x.source!=='thezos-shop');
  const add=(x)=>{if(!items.some(y=>y.id===x.id))items.push(x)};
  for(const b of PASS_BADGES)add({id:b.id,kind:'badge',name:b.name,rarity:b.rarity,image:b.image,source:SEASON.id});
  rewards.forEach((r,i)=>{if(['frame','title','decoration'].includes(r.kind))add({id:`${SEASON.id}-${i+1}`,kind:r.kind,name:r.name,rarity:r.rarity||'common',source:SEASON.id,icon:r.icon||(r.kind==='decoration'?'✥':undefined)})});
  add({id:'easter-egg-frame-cryptic',kind:'frame',name:'Marco: Secreto del Murciélago',rarity:'epic',source:'easter-egg',icon:'☾'});
  add({id:'easter-egg-decoration-sigil',kind:'decoration',name:'Adorno: Sello del Murciélago',rarity:'epic',source:'easter-egg',icon:'⛧'});
  [{id:'achievement-invaders-clear',kind:'title',name:'Defensor de la órbita',rarity:'rare',source:'achievement'},{id:'achievement-invaders-score',kind:'decoration',name:'Insignia de piloto',rarity:'epic',icon:'⌖',source:'achievement'}].forEach(add);
  setInventory(items);
  const tempKey='vevoTemporaryShopBadgesV1',shop=[
   {id:'dev-shop-guardian',shopItemId:'rol_discord',name:'GUARDIÁN VEVO',rarity:'rare',icon:'🛡️'},
   {id:'dev-shop-director',shopItemId:'revisar_clip',name:'DIRECTOR DE CLIPS',rarity:'rare',icon:'🎬'},
   {id:'dev-shop-vip',shopItemId:'vip_twitch',name:'VIP TWITCH',rarity:'epic',icon:'💎'},
   {id:'dev-shop-dj',shopItemId:'alerta_custom',name:'DJ DEL STREAM',rarity:'epic',icon:'🔊'},
   {id:'dev-shop-curator',shopItemId:'elegir_juego',name:'CURADOR GAMER',rarity:'epic',icon:'🎮'},
   {id:'dev-shop-sub',shopItemId:'sub_twitch',name:'SUB LEYENDA',rarity:'legendary',icon:'⭐'}
  ];
  let plaques=[];try{plaques=JSON.parse(localStorage.getItem(tempKey)||'[]')}catch{}if(!Array.isArray(plaques))plaques=[];
  for(const p of shop){const existing=plaques.find(x=>x.shopItemId===p.shopItemId);if(existing)Object.assign(existing,p,{expiresAt:Date.now()+86400000});else plaques.push({...p,expiresAt:Date.now()+86400000});}
  localStorage.setItem(tempKey,JSON.stringify(plaques));window.dispatchEvent(new CustomEvent('thez:shop-plaque-updated'));
  render();return items.length+shop.length;
 },
 resetMissions(){state.daily=fresh().daily;state.weekly=fresh().weekly;save();render()},
 resetPass(){state.pass={season:SEASON.id,xp:0,claimed:[]};localStorage.removeItem('thezBattlePassCosmetics');const items=inventory().filter(x=>x.source!==SEASON.id);setInventory(items);const eq=equipped();saveEquipped(eq);save();render();return true},
 getState(){return JSON.parse(JSON.stringify(state))}
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
