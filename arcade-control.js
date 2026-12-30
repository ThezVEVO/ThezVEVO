/* THEZVEVO · Pausa por minijuego y cambio de pestaña */
(()=>{'use strict';
 const $=s=>document.querySelector(s), paused=new Set();
 let currentTab=$('.arcade-tab.active')?.dataset.tab||'catch';
 const ids=['catch','simon','suika','invaders','breakout','orbit','prisma','abyss','blackjack','mines','flappy','crossy'];
 window.__thezArcadePaused=id=>paused.has(id);
 function active(){return $('.arcade-tab.active')?.dataset.tab||'catch'}
 function paint(){ids.forEach(id=>{const room=$('#room-'+id);if(!room)return;const b=room.querySelector('.arcade-pause-btn');if(!b)return;const isPaused=paused.has(id);room.classList.toggle('arcade-is-paused',isPaused);b.textContent=isPaused?'▶ REANUDAR':'Ⅱ PAUSAR';b.setAttribute('aria-pressed',String(isPaused));b.classList.toggle('is-paused',isPaused);const status=room.querySelector('.arcade-pause-status');if(status){status.textContent=isPaused?'PARTIDA EN PAUSA':'PARTIDA ACTIVA';status.hidden=!isPaused;}})}
 function pause(id){if(!id)return;paused.add(id);window.dispatchEvent(new CustomEvent('vevo:arcade-pause',{detail:{tab:id}}));if(id==='invaders'||id==='breakout')window.dispatchEvent(new Event('vevo:arcade-clear-keys'));paint()}
 function resume(id){if(!id)return;paused.delete(id);window.dispatchEvent(new CustomEvent('vevo:arcade-resume',{detail:{tab:id}}));paint()}
 ids.forEach(id=>{const room=$('#room-'+id);if(!room)return;const info=room.querySelector('.game-info');if(!info)return;const bar=document.createElement('div');bar.className='arcade-pause-tools';bar.innerHTML='<span class="arcade-pause-status" hidden>PARTIDA EN PAUSA</span><button class="btn arcade-pause-btn" type="button" aria-pressed="false">Ⅱ PAUSAR</button>';info.insertBefore(bar,info.firstChild);bar.querySelector('button').addEventListener('click',()=>paused.has(id)?resume(id):pause(id));});
 document.addEventListener('click',e=>{const room=e.target.closest('.game-room');if(room&&paused.has(room.id.replace('room-',''))&&!e.target.closest('.arcade-pause-btn')){e.preventDefault();e.stopImmediatePropagation();return;}const tab=e.target.closest('.arcade-tab');if(!tab)return;const old=$('.arcade-tab.active')?.dataset.tab;if(old&&old!==tab.dataset.tab)pause(old);},true);
 window.addEventListener('vevo:arcade-tab-leave',e=>pause(e.detail?.tab));
 window.addEventListener('vevo:arcade-tab',e=>{const id=e.detail?.tab;if(!id)return; if(id!==currentTab){paused.delete(id);window.dispatchEvent(new CustomEvent('vevo:arcade-resume',{detail:{tab:id}}));} currentTab=id;paint()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(active())});
 window.addEventListener('vevo:arcade-clear-keys',()=>{document.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowLeft'}));});
 paint();
})();
