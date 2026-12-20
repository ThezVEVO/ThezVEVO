/* THEZVEVO · Arcade polish: shared feedback, accessibility and responsive behavior. */
(()=>{'use strict';
 const $=s=>document.querySelector(s);
 const arcade=$('#arcade'); if(!arcade)return;
 const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Sound is unlocked by the first user gesture, respecting the site's global audio switch.
 let audio=null,lastTone=0;
 function tone(freq=520,duration=.07,wave='sine',gain=.018){
   if($('#soundToggle')?.classList.contains('on')===false)return;
   try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio=audio||new C();if(audio.state==='suspended')audio.resume();
     const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=wave;o.frequency.setValueAtTime(freq,now);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(gain,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(g);g.connect(audio.destination);o.start(now);o.stop(now+duration+.02);
   }catch{}
 }
 window.addEventListener('pointerdown',()=>{if(!audio){try{const C=window.AudioContext||window.webkitAudioContext;if(C){audio=new C();audio.resume()}}catch{}}},{once:true});
 // A small common visual response for actions in the arcade.
 arcade.addEventListener('click',e=>{
   const control=e.target.closest('button');if(!control||control.disabled)return;
   if(!control.classList.contains('simon-pad')&&!control.matches('[data-inv-key]'))tone(510,.045);
   control.classList.remove('arcade-pressed');void control.offsetWidth;control.classList.add('arcade-pressed');
   window.setTimeout(()=>control.classList.remove('arcade-pressed'),180);
 });
 const canvases=arcade.querySelectorAll('canvas');
 canvases.forEach(canvas=>{canvas.setAttribute('aria-describedby',canvas.getAttribute('aria-describedby')||'');canvas.addEventListener('pointerdown',()=>{canvas.classList.add('canvas-active');tone(660,.045,'triangle',.012)});canvas.addEventListener('pointerup',()=>canvas.classList.remove('canvas-active'));canvas.addEventListener('pointercancel',()=>canvas.classList.remove('canvas-active'));});
 // Pause active loops naturally when the tab is hidden by clearing held movement keys.
 document.addEventListener('visibilitychange',()=>{if(document.hidden){window.dispatchEvent(new Event('vevo:arcade-blur'));document.activeElement?.blur?.()}});
 // Mobile navigation/game controls: minimum tap targets and no accidental page zoom while playing.
 arcade.querySelectorAll('button').forEach(b=>{if(!b.getAttribute('aria-label')&&!b.textContent.trim())b.setAttribute('aria-label','Control de juego')});
})();
