/* THEZVEVO · Supporters Store
   Membresías manuales de 30 días, cosméticos permanentes y checkout PayPal seguro vía Edge Functions.
   La simulación local solo se habilita desde el modo desarrollador; no equivale a un pago real.
*/
(() => {
  'use strict';
  const CFG = window.VEVO_SUPPORT_CONFIG || {};
  const PAYPAL = CFG.paypal || {};
  const TIERS = {
    normal: {
      id: 'normal', name: 'Normal', price: '2.99', multiplier: 2, xp: 1.15, color: 'normal',
      features: ['x2 fichas por recompensas', '+15% XP del Pase VEVO', 'Sin anuncios de la página', 'Insignia Normal', 'Marco Señal de Apoyo', 'Título Aliado de la Cueva'],
      cosmetics: [
        {id:'supporter-normal-badge',kind:'badge',name:'Apoyo Normal',rarity:'rare',icon:'✦',image:'supporter-normal.svg'},
        {id:'supporter-normal-frame',kind:'frame',name:'Marco: Señal de Apoyo',rarity:'rare',icon:'◉'},
        {id:'supporter-normal-title',kind:'title',name:'Aliado de la Cueva',rarity:'rare',icon:'✦'},
        {id:'supporter-normal-core',kind:'decoration',name:'Núcleo de Apoyo',rarity:'rare',icon:'◈'}
      ]
    },
    elite: {
      id: 'elite', name: 'Élite', price: '5.99', multiplier: 5, xp: 1.35, color: 'elite',
      features: ['x5 fichas por recompensas', '+35% XP del Pase VEVO', 'Todo lo de Normal', 'Insignia Élite exclusiva', 'Marco Prisma Violeta', 'Título Mecenas Élite', 'Nombre con brillo violeta exclusivo'],
      cosmetics: [
        {id:'supporter-elite-badge',kind:'badge',name:'Apoyo Élite',rarity:'epic',icon:'✧',image:'supporter-elite.svg'},
        {id:'supporter-elite-frame',kind:'frame',name:'Marco: Prisma Violeta',rarity:'epic',icon:'◇'},
        {id:'supporter-elite-title',kind:'title',name:'Mecenas Élite',rarity:'epic',icon:'♛'},
        {id:'supporter-elite-core',kind:'decoration',name:'Aura Prisma',rarity:'epic',icon:'✧'}
      ]
    },
    supreme: {
      id: 'supreme', name: 'Suprema', price: '9.99', multiplier: 10, xp: 1.60, color: 'supreme',
      features: ['x10 fichas por recompensas', '+60% XP del Pase VEVO', 'Todo lo de Normal y Élite', 'Insignia Suprema legendaria', 'Marco Corona del Eclipse', 'Título Leyenda Suprema', 'Aura de Eclipse para tu avatar', 'Fondo Eclipse Dorado para tu perfil', 'Cosméticos exclusivos permanentes en tu inventario'],
      cosmetics: [
        {id:'supporter-supreme-badge',kind:'badge',name:'Apoyo Supremo',rarity:'legendary',icon:'✹',image:'supporter-supreme.svg'},
        {id:'supporter-supreme-frame',kind:'frame',name:'Marco: Corona del Eclipse',rarity:'legendary',icon:'☼'},
        {id:'supporter-supreme-title',kind:'title',name:'Leyenda Suprema',rarity:'legendary',icon:'♛'},
        {id:'supporter-supreme-core',kind:'decoration',name:'Aura de Eclipse',rarity:'legendary',icon:'☼'},
        {id:'supporter-supreme-banner',kind:'banner',name:'Fondo: Eclipse Dorado',rarity:'legendary',icon:'✥'}
      ]
    }
  };
  const ORDER = ['normal','elite','supreme'];
  for (const tier of ORDER) { const configuredPrice=PAYPAL.tiers?.[tier]?.price; if (configuredPrice) TIERS[tier].price=String(configuredPrice); }
  const STATE_KEY = 'vevoSupportMembershipV1';
  const DEV_KEY = 'vevoSupportDevMembershipV1';
  const FRAG_KEY = 'vevoAdFragmentsV1';
  const FRAG_ITEMS_KEY = 'vevoAdFragmentItemsV1';
  const $ = s => document.querySelector(s);
  const fmtDate = ts => new Date(ts).toLocaleDateString('es-AR',{day:'2-digit',month:'short',year:'numeric'});
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const endpoint = () => String(CFG.supabaseUrl || window.VEVO_RANKING_CONFIG?.supabaseUrl || '').trim().replace(/\/rest\/v1\/?$/i,'').replace(/\/+$/,'');
  const apiKey = () => String(CFG.publishableKey || window.VEVO_RANKING_CONFIG?.publishableKey || '').trim();
  const playerId = () => {
    let id = localStorage.getItem('vevoGlobalPlayerId') || '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      id = window.crypto?.randomUUID ? window.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
      try { localStorage.setItem('vevoGlobalPlayerId',id); } catch {}
    }
    return id;
  };
  const playerName = () => {
    try { const x=JSON.parse(localStorage.getItem('vevoProfilesV1')||'{}'); return String(x.profiles?.[0]?.name||'Jugador VEVO').slice(0,24); } catch { return 'Jugador VEVO'; }
  };
  const readInventory = () => { try { const x=JSON.parse(localStorage.getItem('thezInventory')||'[]'); return Array.isArray(x)?x:[]; } catch { return []; } };
  const writeInventory = items => { try { localStorage.setItem('thezInventory',JSON.stringify(items)); window.dispatchEvent(new CustomEvent('thez:inventory-updated')); } catch(e) { console.warn('[VEVO Support] No se pudo actualizar el inventario',e); } };
  function normalizedTier(tier){ return ORDER.includes(tier)?tier:null; }
  function getLocalState(){
    let dev=null,live=null;
    try{dev=JSON.parse(localStorage.getItem(DEV_KEY)||'null')}catch{}
    try{live=JSON.parse(localStorage.getItem(STATE_KEY)||'null')}catch{}
    const now=Date.now();
    if(dev&&normalizedTier(dev.tier)&&Number(dev.activeUntil)>now) return {...dev,source:'dev'};
    if(live&&normalizedTier(live.tier)&&Number(live.activeUntil)>now) return {...live,source:'server'};
    return null;
  }
  let serverState = null;
  // La promoción permanece oculta hasta terminar la primera comprobación remota.
  let membershipCheckComplete = false;
  let sdkPromise = null;
  let purchaseBusy = false;

  function ownedCosmeticsFor(tier){
    const idx=ORDER.indexOf(tier); if(idx<0)return [];
    return ORDER.slice(0,idx+1).flatMap(k=>TIERS[k].cosmetics);
  }
  function grantCosmetics(tier){
    const items=readInventory();let changed=false;
    for(const x of ownedCosmeticsFor(tier)){
      if(!items.some(y=>y.id===x.id)){items.push({...x,source:'supporter-store',permanent:true});changed=true;}
    }
    if(changed)writeInventory(items);
    return ownedCosmeticsFor(tier).length;
  }
  function activeMembership(){
    const local=getLocalState();
    if(local?.source==='dev')return local;
    if(serverState&&normalizedTier(serverState.tier)&&Number(serverState.activeUntil)>Date.now()) return {...serverState,source:'server'};
    return local;
  }
  function getCoinMultiplier(){return activeMembership()?TIERS[activeMembership().tier].multiplier:1;}
  function getPassXpMultiplier(){return activeMembership()?TIERS[activeMembership().tier].xp:1;}
  function isAdFree(){return Boolean(activeMembership());}
  function tierLabel(){const m=activeMembership();return m?TIERS[m.tier].name:null;}
  function emit(){window.dispatchEvent(new CustomEvent('vevo:support-membership-changed',{detail:{membership:activeMembership()}}));render();}
  function grantDevMembership(tier){
    if(!normalizedTier(tier))return false;
    const activeUntil=Date.now()+30*24*60*60*1000;
    const state={tier,activeUntil,startedAt:Date.now(),source:'dev',manualRenewal:true};
    localStorage.setItem(DEV_KEY,JSON.stringify(state));
    grantCosmetics(tier);emit();
    window.showToast?.(`SIMULACIÓN DEV: membresía ${TIERS[tier].name} activada por 30 días.`);
    return state;
  }
  function expireDevMembership(){localStorage.setItem(DEV_KEY,JSON.stringify({tier:'normal',activeUntil:Date.now()-1000,source:'dev'}));emit();}
  function clearDevMembership(){localStorage.removeItem(DEV_KEY);emit();}
  async function rpc(name,body){
    if(!endpoint()||!apiKey())throw new Error('Falta configuración pública de Supabase.');
    const headers={'Content-Type':'application/json','apikey':apiKey()};
    if(apiKey().startsWith('eyJ'))headers.Authorization=`Bearer ${apiKey()}`;
    const res=await fetch(`${endpoint()}/rest/v1/rpc/${name}`,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store'});
    if(!res.ok){let msg=`Supabase ${res.status}`;try{const j=await res.json();msg=j.message||j.details||msg}catch{}throw new Error(msg)}
    return res.status===204?null:res.json();
  }
  async function refreshMembership(){
    try{
      const data=await rpc('vevo_get_support_membership',{p_player_id:playerId()});
      const row=Array.isArray(data)?data[0]:data;
      // Permanent cosmetics are restored even after the 30-day benefit period expires.
      if(row&&Array.isArray(row.cosmetics)){
        const items=readInventory();let changed=false;
        for(const item of row.cosmetics){if(item?.id&&!items.some(x=>x.id===item.id)){items.push({...item,source:'supporter-store',permanent:true});changed=true;}}
        if(changed)writeInventory(items);
      }
      if(row&&row.tier&&Number(new Date(row.active_until).getTime())>Date.now()){
        serverState={tier:row.tier,activeUntil:new Date(row.active_until).getTime(),startedAt:new Date(row.started_at||Date.now()).getTime(),source:'server'};
        localStorage.setItem(STATE_KEY,JSON.stringify(serverState));
      }else serverState=null;
      membershipCheckComplete=true;
    }catch(err){console.info('[VEVO Support] La consulta remota estará disponible cuando ejecutes SUPPORTERS-PAYPAL.sql.',err.message)}
    emit();
    return activeMembership();
  }
  function formatTierCard(tier){
    const t=TIERS[tier],featured=tier==='elite';
    const badge={normal:'APOYO BASE',elite:'RECOMENDADO',supreme:'EDICIÓN LEGENDARIA'}[tier];
    const xpBonus=Math.round((t.xp-1)*100);
    return `<article class="support-tier-card support-tier-${tier} ${featured?'is-featured':''}" aria-label="Membresía ${esc(t.name)}">
      <div class="support-tier-ribbon">${badge}</div>
      <div class="support-tier-art"><img src="supporters/supporter-${tier}.svg" alt="Insignia ${esc(t.name)}" loading="lazy"></div>
      <div class="support-tier-kicker">THEZVEVO SUPPORTERS</div><h3>${t.name.toUpperCase()}</h3>
      <div class="support-tier-price"><span>US$</span>${esc(t.price)}</div><div class="support-tier-term">30 días · compra única</div>
      <div class="support-tier-bonus-row">
        <span><b>x${t.multiplier}</b><small>FICHAS</small></span>
        <span><b>+${xpBonus}%</b><small>XP DEL PASE</small></span>
      </div>
      <ul>${t.features.slice(2).map(f=>`<li>${esc(f)}</li>`).join('')}</ul>
      <div class="support-cosmetic-preview"><span>✦ COLECCIÓN EXCLUSIVA</span><div class="support-cosmetic-chips">${t.cosmetics.map(x=>`<em>${esc(x.name)}</em>`).join('')}</div></div>
      <div class="support-paypal-host" id="paypal-buttons-${tier}" data-support-tier="${tier}"><button type="button" class="btn support-buy-placeholder" disabled>Preparando pagos…</button></div>
      <div class="support-tier-foot">Renovación manual · sin cobros automáticos. Los cosméticos son permanentes; las ventajas vencen a los 30 días.</div>
    </article>`;
  }
  function render(){
    const grid=$('#vevoSupportGrid'); if(grid&&!grid.dataset.rendered){grid.innerHTML=ORDER.map(formatTierCard).join('');grid.dataset.rendered='1';}
    const status=$('#vevoSupportStatus'),tag=$('#profileSupporterTag');
    const m=activeMembership();
    const promo=$('#vevoMembershipPromo');
    if(promo)promo.hidden=!membershipCheckComplete||Boolean(m);
    if(status){
      if(m){const t=TIERS[m.tier];status.innerHTML=`<div class="support-active-card support-tier-${m.tier}"><span class="support-active-gem">✦</span><div><b>APOYO ${t.name.toUpperCase()} ACTIVO</b><small>Vence el ${fmtDate(m.activeUntil)} · quedan ${Math.max(0,Math.ceil((m.activeUntil-Date.now())/86400000))} días ${m.source==='dev'?'· SIMULACIÓN DEV':''}</small></div><strong>x${t.multiplier}</strong></div>`;}
      else status.innerHTML='<div class="support-inactive-card">Todavía no tenés una membresía activa. Podés apoyar una sola vez por 30 días, sin renovación automática.</div>';
      status.insertAdjacentHTML('beforeend',`<div class="support-recovery"><button type="button" class="btn" id="vevoCopyRecoveryCode">Copiar código de respaldo</button><div><input id="vevoRestoreRecoveryCode" type="text" maxlength="45" placeholder="Pegá tu código en otro navegador" aria-label="Código de respaldo"><button type="button" class="btn" id="vevoRestoreRecoveryBtn">Restaurar membresía</button></div><small>El código conserva tu ID anónimo del ranking y las compras de apoyo. Guardalo en un lugar privado: quien lo tenga puede recuperar ese perfil.</small></div>`);
      $('#vevoCopyRecoveryCode')?.addEventListener('click',async()=>{const code=playerId();try{await navigator.clipboard.writeText(code);window.showToast?.('Código de respaldo copiado. Guardalo en un lugar privado.')}catch{prompt('Copiá tu código de respaldo y guardalo en un lugar privado:',code)}});
      $('#vevoRestoreRecoveryBtn')?.addEventListener('click',async()=>{const value=String($('#vevoRestoreRecoveryCode')?.value||'').trim();if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)){window.showToast?.('El código no tiene un formato válido.');return;}localStorage.setItem('vevoGlobalPlayerId',value);serverState=null;await refreshMembership();window.showToast?.('Se consultó la membresía y el ranking del código restaurado.');});
    }
    if(tag){tag.hidden=!m;if(m){tag.textContent=`✦ ${TIERS[m.tier].name.toUpperCase()}`;tag.className=`profile-supporter-tag support-tag-${m.tier}`;}}
    const displayName=$('#profileDisplayName');if(displayName){displayName.classList.remove('support-name-elite','support-name-supreme');if(m?.tier==='elite')displayName.classList.add('support-name-elite');if(m?.tier==='supreme')displayName.classList.add('support-name-supreme');}
    document.documentElement.classList.toggle('vevo-supporter-active',Boolean(m));
    const tierRank={normal:1,elite:2,supreme:3};
    document.querySelectorAll('[data-support-tier]').forEach(el=>{
      const tier=el.dataset.supportTier,host=$(`#paypal-buttons-${tier}`); if(!host)return;
      const lowerThanActive=Boolean(m&&tierRank[m.tier]>tierRank[tier]);
      host.hidden=lowerThanActive;
      const active=m?.tier===tier;
      if(host.querySelector('.support-buy-placeholder')){host.querySelector('.support-buy-placeholder').textContent=active?'RENOVAR MANUALMENTE':(PAYPAL.clientId?'Conectar PayPal':'PAGO ONLINE PENDIENTE');}
    });
    if(window.vevoAds?.refresh)window.vevoAds.refresh();
  }
  async function loadPayPalSDK(){
    if(sdkPromise)return sdkPromise;
    if(!PAYPAL.clientId){throw new Error('Falta el Client ID público de PayPal.');}
    sdkPromise=new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src=`https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(PAYPAL.clientId)}&currency=${encodeURIComponent(PAYPAL.currency||'USD')}&intent=capture&components=buttons`;
      s.async=true;s.onload=()=>resolve(window.paypal);s.onerror=()=>{sdkPromise=null;reject(new Error('No se pudo cargar PayPal.'))};document.head.append(s);
    });
    return sdkPromise;
  }
  async function edgeCall(name,body){
    const base=endpoint(); if(!base||!apiKey())throw new Error('Falta la conexión con Supabase.');
    const res=await fetch(`${base}/functions/v1/${name}`,{method:'POST',headers:{'Content-Type':'application/json','apikey':apiKey(),'Authorization':`Bearer ${apiKey()}`},body:JSON.stringify(body)});
    const data=await res.json().catch(()=>({})); if(!res.ok)throw new Error(data.error||data.message||`Error ${res.status}`); return data;
  }
  async function createOrder(tier){
    const cfg=TIERS[tier]; if(!cfg)throw new Error('Nivel de apoyo inválido.');
    const result=await edgeCall('paypal-create-order',{tier,playerId:playerId(),playerName:playerName()});
    if(!result.id)throw new Error('PayPal no devolvió un número de orden.');
    return result.id;
  }
  async function captureOrder(orderID){
    const result=await edgeCall('paypal-capture-order',{orderID});
    await refreshMembership();
    window.showToast?.(`¡Gracias por apoyar ThezVEVO! Tu membresía quedó activada.`);
    return result;
  }
  async function renderPayPalButtons(){
    if(!PAYPAL.clientId){
      ORDER.forEach(t=>{const host=$(`#paypal-buttons-${t}`);if(host){host.innerHTML='<button type="button" class="btn support-buy-placeholder" disabled>Pago online pendiente de configurar</button>';}});
      return;
    }
    try{
      const pp=await loadPayPalSDK();
      for(const tier of ORDER){
        const host=$(`#paypal-buttons-${tier}`); if(!host||host.dataset.ready==='1')continue;
        host.innerHTML='';
        pp.Buttons({
          style:{layout:'vertical',color:tier==='supreme'?'gold':tier==='elite'?'blue':'silver',shape:'rect',label:'paypal',height:42},
          createOrder:()=>createOrder(tier),
          onApprove:async data=>{if(purchaseBusy)return;purchaseBusy=true;host.setAttribute('aria-busy','true');try{await captureOrder(data.orderID);}catch(err){window.showToast?.(`No se pudo confirmar el pago: ${err.message}`);console.error(err);}finally{purchaseBusy=false;host.removeAttribute('aria-busy');}},
          onError:err=>{console.error('[VEVO PayPal]',err);window.showToast?.('PayPal informó un error. No se activó ninguna recompensa.');}
        }).render(host); host.dataset.ready='1';
      }
    }catch(err){console.info('[VEVO Support] PayPal pendiente:',err.message);ORDER.forEach(t=>{const host=$(`#paypal-buttons-${t}`);if(host)host.innerHTML='<button type="button" class="btn support-buy-placeholder" disabled>PayPal aún no está conectado</button>';});}
  }
  function adFragments(){return Math.max(0,Number(localStorage.getItem(FRAG_KEY)||0)||0)}
  function grantAdReward({dev=false}={}){
    const amount=Math.max(1,Number(CFG.ads?.rewardedFragments)||10);
    localStorage.setItem(FRAG_KEY,String(adFragments()+amount));
    renderFragments();window.dispatchEvent(new CustomEvent('vevo:ad-reward',{detail:{amount,dev}}));
    return amount;
  }
  const FRAGMENT_ITEMS=[
    {id:'ad-fragment-badge-signal',cost:30,kind:'badge',name:'Insignia: Señal Verde',rarity:'rare',icon:'▣'},
    {id:'ad-fragment-frame-echo',cost:60,kind:'frame',name:'Marco: Eco de la Señal',rarity:'epic',icon:'◎'},
    {id:'ad-fragment-title-watcher',cost:90,kind:'title',name:'Vigía de la Señal',rarity:'epic',icon:'⌁'}
  ];
  function renderFragments(){
    const count=$('#vevoAdFragments');if(count)count.textContent=adFragments().toLocaleString('es-AR');
    const root=$('#vevoFragmentRewards');if(root&&!root.dataset.rendered){root.innerHTML=FRAGMENT_ITEMS.map(x=>`<article class="support-fragment-item"><span>${x.icon}</span><b>${esc(x.name)}</b><small>${x.cost} fragmentos</small><button class="btn" type="button" data-buy-fragment="${x.id}">Canjear</button></article>`).join('');root.dataset.rendered='1';}
    if(root)root.querySelectorAll('[data-buy-fragment]').forEach(btn=>{const item=FRAGMENT_ITEMS.find(x=>x.id===btn.dataset.buyFragment);const owned=readInventory().some(x=>x.id===item?.id);btn.disabled=!item||owned||adFragments()<item.cost;btn.textContent=owned?'CONSEGUIDO':adFragments()<item.cost?'FALTAN FRAGMENTOS':'CANJEAR';});
  }
  function redeemFragmentItem(id){
    const item=FRAGMENT_ITEMS.find(x=>x.id===id);if(!item)return false;
    const items=readInventory();if(items.some(x=>x.id===id)||adFragments()<item.cost)return false;
    localStorage.setItem(FRAG_KEY,String(adFragments()-item.cost));items.push({...item,source:'rewarded-ad',permanent:true});writeInventory(items);renderFragments();window.showToast?.(`¡Conseguiste ${item.name}!`);return true;
  }
  async function runDiagnostics(){
    const result={supabase:false,paypalClientId:Boolean(PAYPAL.clientId),paypalSdk:false,profileId:Boolean(playerId())};
    let message=[];
    try{
      await rpc('vevo_get_support_membership',{p_player_id:playerId()});
      result.supabase=true;message.push('Supabase: conexión correcta.');
    }catch(err){message.push(`Supabase: ${err.message}`);}
    if(PAYPAL.clientId){
      try{const pp=await loadPayPalSDK();result.paypalSdk=Boolean(pp?.Buttons);message.push(result.paypalSdk?'PayPal: SDK cargado; no se realizó ningún cobro.':'PayPal: SDK no disponible.');}
      catch(err){message.push(`PayPal: ${err.message}`);}
    }else message.push('PayPal: falta configurar el Client ID público.');
    result.ok=result.supabase&&result.profileId&&result.paypalClientId&&result.paypalSdk;
    result.message=message.join(' ');
    return result;
  }
  function init(){
    render();renderFragments();
    $('#vevoFragmentRewards')?.addEventListener('click',e=>{const b=e.target.closest('[data-buy-fragment]');if(b)redeemFragmentItem(b.dataset.buyFragment)});
    window.addEventListener('vevo:support-membership-changed',()=>{render();});
    refreshMembership();
    renderPayPalButtons();
    setInterval(()=>{render();},60000);
    window.VEVO_SUPPORT_READY=true;
  }
  window.vevoSupportStore={
    TIERS,grantDevMembership,expireDevMembership,clearDevMembership,refreshMembership,
    getCoinMultiplier,getPassXpMultiplier,isAdFree,tierLabel,activeMembership,
    grantAdReward,adFragments,render,renderFragments,
    simulatePurchase:grantDevMembership,
    getCosmetics:tier=>ownedCosmeticsFor(tier),runDiagnostics
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
