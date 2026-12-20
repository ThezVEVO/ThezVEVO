(()=>{
  'use strict';
  const $=s=>document.querySelector(s);
  const hub=$('#missionsHub');
  if(!hub)return;

  // Keep the dialog outside #misiones so legacy section/carousel styles cannot
  // leak into it (those rules were causing clipped tabs and nested scrollbars).
  document.body.appendChild(hub);
  const dialog=hub.querySelector('.missions-hub');
  const openers=[$('#openMissionsHub'),$('#openMissionsHubArcade')].filter(Boolean);
  let lastOpener=null;

  function setTab(tab){
    const valid=['pass','daily','weekly'];
    if(!valid.includes(tab)) tab='pass';
    hub.querySelectorAll('[data-hub-tab]').forEach(b=>{
      const active=b.dataset.hubTab===tab;
      b.classList.toggle('active',active);
      b.setAttribute('aria-selected',String(active));
      b.setAttribute('aria-pressed',String(active));
      b.setAttribute('tabindex',active?'0':'-1');
    });
    hub.querySelectorAll('[data-mission-page-content]').forEach(p=>{
      const active=p.dataset.missionPageContent===tab;
      p.classList.toggle('hub-active',active);
      p.hidden=!active;
      // Explicit display avoids legacy CSS rules overriding the HTML hidden state.
      p.style.setProperty('display',active?'block':'none','important');
      p.setAttribute('aria-hidden',String(!active));
    });
    const content=hub.querySelector('.missions-hub-content');
    if(content) content.scrollTop=0;
  }
  function open(e){
    lastOpener=e?.currentTarget||document.activeElement;
    hub.hidden=false;
    document.body.classList.add('missions-hub-open');
    setTab('pass');
    $('#closeMissionsHub')?.focus();
  }
  function close(){
    if(hub.hidden)return;
    hub.hidden=true;
    document.body.classList.remove('missions-hub-open');
    (lastOpener?.isConnected?lastOpener:openers[0])?.focus();
  }
  openers.forEach(b=>b.addEventListener('click',open));
  $('#closeMissionsHub')?.addEventListener('click',close);
  hub.addEventListener('click',e=>{ if(e.target===hub) close(); });
  hub.querySelectorAll('[data-hub-tab]').forEach(b=>{
    b.addEventListener('click',e=>{ e.preventDefault(); e.stopPropagation(); setTab(b.dataset.hubTab); });
  });
  document.addEventListener('keydown',e=>{
    if(hub.hidden)return;
    if(e.key==='Escape'){e.preventDefault();close();return;}
    if(e.key==='Tab'&&dialog){
      const items=[...dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null);
      if(!items.length)return;
      const first=items[0],last=items[items.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  document.querySelectorAll('a[href="#misiones"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open(e);}));
  setTab('pass');
})();
