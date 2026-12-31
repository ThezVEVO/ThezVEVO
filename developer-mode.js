/* THEZVEVO · herramientas locales de desarrollo. Se activa solo en el navegador actual. */
(() => {
  'use strict';
  const HASH_KEY='vevoDevPinHashV1', SALT_KEY='vevoDevPinSaltV1', SESSION_KEY='vevoDevUnlockedSessionV1';
  const $=s=>document.querySelector(s);
  const sessionGet=key=>{try{return sessionStorage.getItem(key)}catch{return null}};
  const sessionSet=(key,value)=>{try{sessionStorage.setItem(key,value);return true}catch{return false}};
  const sessionRemove=key=>{try{sessionStorage.removeItem(key)}catch{}};
  let opened=false;
  const panel=document.createElement('aside');
  panel.id='vevoDevDock';
  panel.className='vevo-dev-dock';
  panel.hidden=true;
  panel.innerHTML=`
    <div class="vevo-dev-top" data-dev-drag-handle title="Arrastrá para mover el panel"><div><span class="vevo-dev-led"></span><strong>VEVO DEV</strong><small>HERRAMIENTAS LOCALES</small></div><button type="button" data-dev="close" aria-label="Cerrar panel">×</button></div>
    <div class="vevo-dev-grid">
      <button type="button" data-dev="coins-1000">+1.000 fichas</button>
      <button type="button" data-dev="coins-10000">+10.000 fichas</button>
      <button type="button" data-dev="thezos-100">+100 THEZOS</button>
      <button type="button" data-dev="thezos-1000">+1.000 THEZOS</button>
      <button type="button" data-dev="score-10000">+10.000 Score</button>
      <button type="button" data-dev="xp-5000">+5.000 XP pase</button>
      <button type="button" data-dev="support-normal">Simular compra NORMAL (30 d)</button>
      <button type="button" data-dev="support-elite">Simular compra ÉLITE (30 d)</button>
      <button type="button" data-dev="support-supreme">Simular compra SUPREMA (30 d)</button>
      <button type="button" data-dev="support-expire">Vencer membresía de prueba</button>
      <button type="button" data-dev="support-reset">Quitar membresía de prueba</button>
      <button type="button" data-dev="support-ad">Simular anuncio +10 fragmentos</button>
      <button type="button" data-dev="support-check">Comprobar Supabase / PayPal</button>
      <button type="button" data-dev="daily">Completar progreso diario</button>
      <button type="button" data-dev="weekly">Completar progreso semanal</button>
      <button type="button" data-dev="badges">Desbloquear 11 insignias</button>
      <button type="button" data-dev="all-items">Conseguir TODOS los objetos</button>
      <button type="button" data-dev="pull">Simular sobre x10</button>
      <button type="button" data-dev="reset-missions">Reiniciar misiones</button>
      <button type="button" data-dev="reset-pass" class="danger">Reiniciar pase VEVO</button>
      <button type="button" data-dev="reset-all" class="danger">BORRAR TODOS MIS DATOS</button>
      <button type="button" data-dev="lock">Bloquear modo desarrollador</button>
    </div>
    <p>Los cambios afectan únicamente los datos locales de este navegador. No se sincronizan con otros usuarios.</p>`;
  document.body.append(panel);

  function notify(message){if(typeof window.showToast==='function')window.showToast(message);else alert(message)}
  function randomSalt(){const data=new Uint8Array(16);crypto.getRandomValues(data);return Array.from(data,b=>b.toString(16).padStart(2,'0')).join('')}
  async function hash(value,salt){
    if(!window.crypto?.subtle)throw new Error('Se necesita un navegador moderno y una conexión segura (HTTPS) para proteger el PIN.');
    const bytes=new TextEncoder().encode(`${salt}|${value}`);
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function authenticate(){
    let savedHash=localStorage.getItem(HASH_KEY),salt=localStorage.getItem(SALT_KEY);
    if(!savedHash){
      const first=prompt('PRIMER USO · Creá un PIN privado de al menos 6 caracteres para este navegador.');
      if(first===null)return false;
      if(first.trim().length<6){notify('El PIN debe tener al menos 6 caracteres.');return false;}
      const again=prompt('Repetí el PIN para confirmar.');
      if(again!==first){notify('Los PIN no coinciden.');return false;}
      salt=randomSalt();savedHash=await hash(first,salt);
      localStorage.setItem(SALT_KEY,salt);localStorage.setItem(HASH_KEY,savedHash);
    }else{
      const pin=prompt('Ingresá tu PIN de desarrollador.');
      if(pin===null)return false;
      if(await hash(pin,salt)!==savedHash){notify('PIN incorrecto.');return false;}
    }
    sessionSet(SESSION_KEY,'1');return true;
  }
  function restorePosition(){
    try{const p=JSON.parse(localStorage.getItem('vevoDevPanelPositionV1')||'null');if(p&&Number.isFinite(p.left)&&Number.isFinite(p.top)){panel.style.left=`${Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,p.left))}px`;panel.style.top=`${Math.max(8,Math.min(innerHeight-panel.offsetHeight-8,p.top))}px`;panel.style.right='auto';panel.style.bottom='auto';}}catch{}
  }
  function open(){panel.hidden=false;opened=true;panel.classList.add('is-open');requestAnimationFrame(restorePosition)}
  function close(){panel.classList.remove('is-open');panel.hidden=true;opened=false}
  const dragHandle=panel.querySelector('[data-dev-drag-handle]');
  let drag=null;
  dragHandle?.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('button'))return;
    const rect=panel.getBoundingClientRect();
    panel.style.left=`${rect.left}px`;panel.style.top=`${rect.top}px`;panel.style.right='auto';panel.style.bottom='auto';
    drag={pointerId:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top};
    dragHandle.setPointerCapture?.(e.pointerId);panel.classList.add('is-dragging');e.preventDefault();
  });
  dragHandle?.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.pointerId)return;
    const left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,drag.left+e.clientX-drag.x));
    const top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-8,drag.top+e.clientY-drag.y));
    panel.style.left=`${left}px`;panel.style.top=`${top}px`;
  });
  const endDrag=e=>{
    if(!drag||e.pointerId!==drag.pointerId)return;
    drag=null;panel.classList.remove('is-dragging');
    const r=panel.getBoundingClientRect();try{localStorage.setItem('vevoDevPanelPositionV1',JSON.stringify({left:Math.round(r.left),top:Math.round(r.top)}))}catch{}
  };
  dragHandle?.addEventListener('pointerup',endDrag);
  dragHandle?.addEventListener('pointercancel',endDrag);
  window.addEventListener('resize',()=>{if(panel.hidden||!panel.style.left)return;const r=panel.getBoundingClientRect();const left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,r.left));const top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-8,r.top));panel.style.left=`${left}px`;panel.style.top=`${top}px`;try{localStorage.setItem('vevoDevPanelPositionV1',JSON.stringify({left:Math.round(left),top:Math.round(top)}))}catch{}});
  function coins(amount){const current=Math.max(0,Number(localStorage.getItem('vevoCoins')??50)||0);if(typeof window.setCoins==='function')window.setCoins(current+amount);else localStorage.setItem('vevoCoins',String(current+amount));}
  function doAction(action){
    if(action==='close'){close();return}
    if(action==='lock'){sessionRemove(SESSION_KEY);close();notify('Modo desarrollador bloqueado.');return}
    if(action.startsWith('coins-')){const n=Number(action.split('-')[1]);coins(n);notify(`+${n.toLocaleString('es-AR')} fichas agregadas.`);return}
    if(action.startsWith('thezos-')){const n=Number(action.split('-')[1]);if(typeof window.vevoSetThezos==='function')window.vevoSetThezos(Number(localStorage.getItem('vevoThezos')||0)+n);notify(`+${n.toLocaleString('es-AR')} THEZOS agregados.`);return}
    if(action.startsWith('support-')&&action!=='support-expire'&&action!=='support-reset'&&action!=='support-ad'&&action!=='support-check'){
      const tier=action.replace('support-','');
      const result=window.vevoSupportStore?.simulatePurchase?.(tier);
      notify(result?`SIMULACIÓN DEV: ${tier.toUpperCase()} activa por 30 días. x${window.vevoSupportStore.getCoinMultiplier()} fichas · x${window.vevoSupportStore.getPassXpMultiplier().toFixed(2)} XP.`:'No se pudo simular la membresía.');return;
    }
    if(action==='support-expire'){window.vevoSupportStore?.expireDevMembership?.();notify('La membresía de prueba venció. Los cosméticos permanentes se conservan.');return;}
    if(action==='support-reset'){window.vevoSupportStore?.clearDevMembership?.();notify('Se quitó la membresía simulada. Las compras reales no se modifican.');return;}
    if(action==='support-ad'){const n=window.vevoSupportStore?.grantAdReward?.({dev:true})||0;notify(`Anuncio simulado: +${n} fragmentos de señal. No se llamó a ningún proveedor.`);return;}
    if(action==='support-check'){const run=window.vevoSupportStore?.runDiagnostics;if(!run){notify('La tienda de apoyo todavía no se inicializó.');return;}run().then(r=>notify(`${r.ok?'PRUEBA CORRECTA':'REVISAR CONFIGURACIÓN'} · ${r.message}`)).catch(err=>notify(`No se pudo completar la prueba: ${err.message}`));return;}
    if(action==='score-10000'){window.addScore?.(10000);notify('Score de prueba agregado.');return}
    if(action==='xp-5000'){window.vevoMissionsDev?.addXP(5000);notify('XP de prueba agregados al pase.');return}
    if(action==='daily'||action==='weekly'){window.vevoMissionsDev?.completeMissions(action);notify(`Progreso de misiones ${action==='daily'?'diarias':'semanales'} completado para pruebas. Ahora podés reclamarlas.`);return}
    if(action==='badges'){window.vevoMissionsDev?.unlockBadges();notify('Las 11 insignias fueron agregadas al inventario.');return}
    if(action==='all-items'){const total=window.vevoMissionsDev?.grantAllCosmetics?.()||0;notify(`Objetos de prueba desbloqueados: ${total}. Las placas de tienda son temporales y aparecen directamente en el banner.`);return}
    if(action==='pull'){window.dispatchEvent(new CustomEvent('thez:gacha-pull',{detail:{count:10}}));notify('Se simuló una tirada de 10 cartas para probar misiones.');return}
    if(action==='reset-missions'){if(confirm('¿Reiniciar el progreso diario y semanal de este navegador? El pase y los objetos no se borran.')){window.vevoMissionsDev?.resetMissions();notify('Misiones reiniciadas.');}return}
    if(action==='reset-pass'){if(confirm('¿Reiniciar el Pase VEVO? Se perderán sus XP, recompensas reclamadas y cosméticos de esta temporada. Las fichas, cartas y demás objetos ajenos al pase se conservarán.')){window.vevoMissionsDev?.resetPass();notify('Pase VEVO reiniciado desde el nivel 0.');}return}
    if(action==='reset-all'){
      if(!confirm('ATENCIÓN: se borrarán perfil, fichas, THEZOS, cartas, logros, trofeos, inventario, pase, historial y récords de este navegador. El PIN de desarrollador y las preferencias visuales se conservarán. ¿Continuar?'))return;
      const keep=new Set([HASH_KEY,SALT_KEY,'vevoDevPanelPositionV1','vevoTheme','vevoMusicVolume','vevoSoundEnabled']);
      const remove=[];for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&!keep.has(key))remove.push(key)}
      remove.forEach(key=>localStorage.removeItem(key));
      sessionRemove(SESSION_KEY);notify('Todos los datos de usuario fueron borrados. Se recargará el sitio.');setTimeout(()=>location.reload(),650);return;
    }
  }
  panel.addEventListener('click',e=>{const button=e.target.closest('[data-dev]');if(button)doAction(button.dataset.dev)});
  document.addEventListener('keydown',async e=>{
    if(!(e.ctrlKey&&e.altKey&&e.shiftKey&&e.key.toLowerCase()==='v'))return;
    e.preventDefault();
    if(sessionGet(SESSION_KEY)==='1'){if(opened)close();else open();return;}
    try{if(await authenticate())open()}catch(err){notify(err.message||'No se pudo validar el PIN.');}
  });
  if(sessionGet(SESSION_KEY)==='1')open();
})();
