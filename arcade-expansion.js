/* THEZVEVO · Órbita, TETRIS y Caída Abisal · juegos originales sin dependencias. */
(() => {
'use strict';
const $=s=>document.querySelector(s), TAU=Math.PI*2, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const number=n=>Math.max(0,Math.floor(Number(n)||0)), fmt=n=>number(n).toLocaleString('es-AR');
const random=(a,b)=>a+Math.random()*(b-a), norm=a=>((a%TAU)+TAU)%TAU;
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const sfx=k=>window.vevoSfx?.(k);
const read=k=>number(localStorage.getItem('vevoNew-'+k));
const el=(id,name)=>$('#'+id+name);
const text=(id,name,v)=>{const node=el(id,name);if(node&&node.textContent!==String(v))node.textContent=String(v)};
const active=id=>$('#room-'+id)?.classList.contains('active') && !document.hidden && !window.__thezArcadePaused?.(id);
const saved=()=>localStorage.getItem('vevoProfileSaved')==='1';
const games={}, held=new Set();
let raf=0,last=0;
function focusCanvas(g){g.canvas.focus({preventScroll:true})}
function clearHeld(){held.clear();if(games.abyss)games.abyss.drag=null;if(games.orbit){games.orbit.pointer=null;games.orbit.trail=[]}}
function updateButtons(g){
  const start=el(g.id,'Start');
  if(start){start.disabled=false;start.textContent=g.running?'REINICIAR NIVEL':'INICIAR / REINICIAR NIVEL';}
  document.querySelectorAll('[data-vevo-control^="'+g.id+'-"]').forEach(b=>b.disabled=!g.running);
}
function awardLevel(g,level=g.level){
  if(g.live&&window.vevoLiveArcade?.levelReward)window.vevoLiveArcade.levelReward(g.live,level,15);
}
function setup(id,methods){
  const canvas=el(id,'Canvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  const g={id,canvas,ctx,running:false,score:0,...methods};
  games[id]=g;g.reset();g.running=false;g.ui();g.draw();updateButtons(g);
  el(id,'Start').addEventListener('click',()=>{
    if(!active(id)||!requireProfileToPlay())return;
    if(g.running){g.restartLevel?.();clearHeld();g.ui();g.draw();updateButtons(g);focusCanvas(g);sfx('start');return;}
    if(g.everStarted){g.live=window.vevoLiveArcade.begin(id,{trackScore:false});const baseline=g.liveStats?.()||{};g.live.score=number(g.score);g.live.totals={...(baseline.totals||{})};g.live.records={...(baseline.records||{})};g.running=true;g.restartLevel?.();}
    else{g.reset();g.live=window.vevoLiveArcade.begin(id,{trackScore:false});g.running=true;g.everStarted=true;}
    clearHeld();g.ui();g.draw();updateButtons(g);focusCanvas(g);sfx('start');kick();
  });
  return g;
}
function progress(id,value){el(id,'Progress').style.width=(clamp(value,0,1)*100).toFixed(1)+'%'}
function scoreUI(g){text(g.id,'Score',fmt(g.score));text(g.id,'Best',fmt(Math.max(read(g.id+'Best'),g.score)))}
function syncLive(g){
  const scored=number(g.score), stats=g.liveStats();
  window.vevoLiveArcade.sync(g.live,{score:scored,entitlement:0,
    totals:stats.totals,records:{['vevoNew-'+g.id+'Best']:scored,...stats.records}});
}
function finish(g,natural){
  if(!g.running)return;
  syncLive(g);
  g.running=false;if(g.id==='orbit')g.stopShot(false);clearHeld();
  const scored=number(g.score),valid=scored>0||natural;
  const paid=window.vevoLiveArcade.finish(g.live,valid);
  text(g.id,'Msg',valid?(natural?'Partida terminada':'Partida finalizada')+' · '+fmt(scored)+' puntos · +'+paid+' fichas ya acreditadas. Récord y logros guardados.':'Partida cancelada sin puntos.');
  sfx(natural?'bad':'win');g.ui();g.draw();updateButtons(g);kick();
}
function frame(now){
  raf=0;
  const g=Object.values(games).find(v=>v.running&&active(v.id));
  if(!g){last=0;return}
  const dt=last?Math.min(.045,(now-last)/1000):0;last=now;
  g.step(dt);syncLive(g);g.draw();g.ui();
  if(g.running&&active(g.id)&&!raf)raf=requestAnimationFrame(frame);
  else last=0;
}
function kick(){
  if(raf){cancelAnimationFrame(raf);raf=0}
  last=0;
  if(Object.values(games).some(g=>g.running&&active(g.id)))raf=requestAnimationFrame(frame);
}
['vevo:arcade-tab','vevo:arcade-resume','vevo:arcade-pause','vevo:arcade-tab-leave'].forEach(e=>window.addEventListener(e,()=>{clearHeld();kick()}));
window.addEventListener('blur',clearHeld);
document.addEventListener('visibilitychange',()=>{clearHeld();kick()});
function canvasPoint(e,c){const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}}
function bg(ctx,w,h,inner='#141f35'){
  const b=ctx.createRadialGradient(w*.5,h*.38,10,w*.5,h*.5,Math.max(w,h)*.75);
  b.addColorStop(0,inner);b.addColorStop(1,'#070912');ctx.fillStyle=b;ctx.fillRect(0,0,w,h);
}
function label(ctx,content,x,y,size=12,color='#a5b4ce',align='left',bold=false){
  ctx.fillStyle=color;ctx.font=(bold?'700 ':'')+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(content,x,y);
}
function circle(ctx,x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
function spark(g,x,y,color,count=8){
  for(let i=0;i<count;i++){const a=random(0,TAU),v=random(22,110);g.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:random(.25,.65),color})}
  if(g.fx.length>100)g.fx.splice(0,g.fx.length-100);
}
function updateFx(g,dt){g.fx=g.fx.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;return p.life>0})}
function drawFx(g){g.ctx.save();g.fx.forEach(p=>{g.ctx.globalAlpha=clamp(p.life*2,0,1);circle(g.ctx,p.x,p.y,2,p.color)});g.ctx.restore()}
function chip(ctx,content,x,y,color='#d3dcec'){label(ctx,content,x,y,11,color,'center',true)}
function idleHint(g,txt){if(g.running||g.score>0)return;label(g.ctx,txt,g.canvas.width/2,g.canvas.height-21,12,'#a6b4d0','center',true)}

// ÓRBITA · aim, launch, coast and bounce; no steering during a shot.
// Only a complete pass through a rotating opening clears a ring.
const OC={x:310,y:238}, ORBIT_RADIUS=7, ORBIT_STROKE=8, ORBIT_CLEARANCE=ORBIT_RADIUS+ORBIT_STROKE/2+.9;
const ringColors=['#68e0ce','#f4c86c','#8ca8f7','#d79cf2','#7da7bc','#ed997c','#75d4b4'];
function orbitWallContact(r,x,y){
  const dx=x-OC.x,dy=y-OC.y,dist=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  const offset=angleDiff(a,r.gap),half=r.width/2;
  // Closest point of the continuous solid arc, including its rounded endcaps.
  const angle=Math.abs(offset)>=half?a:r.gap+(offset<0?-half:half);
  const ex=dx-r.r*Math.cos(angle),ey=dy-r.r*Math.sin(angle),distance=Math.hypot(ex,ey);
  // The normal points away from the nearest solid arc point (or endcap).
  return {distance,nx:distance>1e-6?ex/distance:-Math.cos(angle),ny:distance>1e-6?ey/distance:-Math.sin(angle)};
}
const orbitWallDistance=(r,x,y)=>orbitWallContact(r,x,y).distance;
const orbit=setup('orbit',{
  reset(){
    this.score=0;this.level=1;this.cleared=0;this.total=0;this.energy=0;this.force=1;this.income=1;this.cool=0;this.slow=0;this.bump=0;this.fx=[];this.trail=[];this.transition=0;this.pointer=null;this.makeSector();
    text('orbit','Msg','Apuntá y soltá para lanzar. La pelota rebotará hasta perder el impulso.');
  },
  restartLevel(){this.transition=0;this.makeSector();text('orbit','Msg','Sector '+this.level+' reiniciado. Apuntá y lanzá.');},
  makeSector(){
    const count=Math.min(7,4+Math.floor((this.level-1)/2)),spacing=150/Math.max(1,count-1);
    this.rings=Array.from({length:count},(_,i)=>({
      r:54+i*spacing,gap:norm(random(0,TAU)),width:Math.max(.69,1.18-Math.min(this.level-1,14)*.035-i*.017),
      spin:(i%2?-.31:.29)*(1+Math.min(this.level-1,18)*.055),color:ringColors[i%ringColors.length]
    }));
    this.count=count;this.ball={x:OC.x,y:OC.y,vx:0,vy:0};this.aim=-Math.PI/2;this.flying=false;this.flightTime=0;this.trail=[];this.pointer=null;
  },
  ready(){return this.running&&!this.flying&&this.transition<=0&&this.rings.length>0},
  aimAt(x,y){
    if(!this.ready())return false;
    const dx=x-this.ball.x,dy=y-this.ball.y;
    if(Math.hypot(dx,dy)<4)return false;
    this.aim=Math.atan2(dy,dx);return true;
  },
  turnAim(angle){if(this.ready())this.aim=norm(this.aim+angle)},
  launch(){
    if(!this.ready()||!active(this.id)||!saved())return false;
    const speed=Math.min(480,300+this.force*15);
    this.ball.vx=Math.cos(this.aim)*speed;this.ball.vy=Math.sin(this.aim)*speed;
    this.flying=true;this.flightTime=0;this.pointer=null;this.trail=[];
    held.delete('orbit-left');held.delete('orbit-right');
    spark(this,this.ball.x,this.ball.y,'#91efe1',5);sfx('start');
    text('orbit','Msg','¡Lanzamiento! Esperá a que se detenga para volver a apuntar.');
    this.ui();return true;
  },
  stopShot(message=true){
    this.ball.vx=0;this.ball.vy=0;this.flying=false;
    if(message&&this.rings.length)text('orbit','Msg','Pelota detenida. Apuntá y realizá otro lanzamiento.');
  },
  escapeRing(r){
    // The whole ball must be outside the arc; impacts never award anything.
    if(!this.flying||this.rings[0]!==r||Math.hypot(this.ball.x-OC.x,this.ball.y-OC.y)<r.r+ORBIT_CLEARANCE)return;
    this.rings.shift();this.total++;this.score+=40+this.level*10;this.energy+=3+this.income*2;
    this.trail=[];spark(this,this.ball.x,this.ball.y,r.color,18);sfx('coin');
    text('orbit','Msg','¡Abertura atravesada! +'+(3+this.income*2)+' cristales.');
    if(!this.rings.length){this.stopShot(false);this.cleared++;this.score+=70*this.level;this.energy+=7+this.level*2;awardLevel(this,this.level);this.transition=.85;text('orbit','Msg','¡Sector '+this.level+' liberado! Preparando el siguiente.');sfx('win')}
    syncLive(this);
  },
  hit(r){
    if(this.bump<=0){this.bump=.10;spark(this,this.ball.x,this.ball.y,r.color,3);sfx('bounce')}
  },
  reflect(nx,ny){
    const b=this.ball,dot=b.vx*nx+b.vy*ny;
    if(dot<0){b.vx=(b.vx-1.86*dot*nx)*.985;b.vy=(b.vy-1.86*dot*ny)*.985}
  },
  move(r,d){
    const b=this.ball,dx=b.vx*d,dy=b.vy*d,nx=b.x+dx,ny=b.y+dy;
    const hit=orbitWallContact(r,nx,ny);
    if(hit.distance>=ORBIT_CLEARANCE){
      b.x=nx;b.y=ny;
      if(Math.hypot(b.x-OC.x,b.y-OC.y)>=r.r+ORBIT_CLEARANCE)this.escapeRing(r);
      return;
    }
    // Find the last clear point on the short travelled segment; reflect at
    // the closest piece of solid wall, including the two rounded endcaps.
    let lo=0,hi=1;
    for(let i=0;i<9;i++){
      const m=(lo+hi)/2;
      if(orbitWallDistance(r,b.x+dx*m,b.y+dy*m)>=ORBIT_CLEARANCE)lo=m;
      else hi=m;
    }
    b.x+=dx*lo;b.y+=dy*lo;
    const normal=orbitWallContact(r,b.x,b.y);
    this.reflect(normal.nx,normal.ny);this.hit(r);
  },
  step(dt){
    updateFx(this,dt);
    this.cool=Math.max(0,this.cool-dt);this.bump=Math.max(0,this.bump-dt);
    if(this.transition>0){
      this.transition-=dt;
      if(this.transition<=0){this.level++;this.makeSector();text('orbit','Msg','Sector '+this.level+' · apuntá y lanzá por las nuevas aberturas.')}
      return;
    }
    // Direction buttons rotate the aim only while the ball is at rest.
    if(this.ready()){
      const direction=Number(held.has('orbit-right'))-Number(held.has('orbit-left'));
      if(direction)this.turnAim(direction*2.65*dt);
    }
    const steps=Math.max(1,Math.ceil(dt/.0025)),d=dt/steps;
    for(let i=0;i<steps;i++){
      const r=this.rings[0];if(!r)break;
      const slow=this.slow>0?.28:1;
      this.slow=Math.max(0,this.slow-d);
      this.rings.forEach(ring=>ring.gap=norm(ring.gap+ring.spin*d*slow));
      const b=this.ball;
      // A moving endcap can catch a ball midway through the gap. Resolve
      // toward the interior rather than teleporting it through the barrier.
      if(orbitWallDistance(r,b.x,b.y)<ORBIT_CLEARANCE){
        const a=Math.atan2(b.y-OC.y,b.x-OC.x),limit=r.r-ORBIT_CLEARANCE-.05;
        b.x=OC.x+Math.cos(a)*limit;b.y=OC.y+Math.sin(a)*limit;
        if(this.flying){this.reflect(-Math.cos(a),-Math.sin(a));this.hit(r)}
      }
      if(!this.flying)continue;
      this.flightTime+=d;
      this.move(r,d);
      if(!this.flying)continue;
      const friction=Math.exp(-.82*d);
      b.vx*=friction;b.vy*=friction;
      if(Math.hypot(b.vx,b.vy)<27||this.flightTime>=3.25)this.stopShot();
    }
    const b=this.ball,prev=this.trail[this.trail.length-1];
    if(this.flying&&(!prev||Math.hypot(b.x-prev.x,b.y-prev.y)>1)){this.trail.push({x:b.x,y:b.y});if(this.trail.length>12)this.trail.shift()}
    else if(this.trail.length)this.trail.shift();
  },
  pulse(){
    if(!this.running||!active(this.id)||this.cool>0||this.transition>0||!this.rings.length)return;
    this.cool=5;this.slow=1.5;
    spark(this,this.ball.x,this.ball.y,'#fff1b0',12);sfx('powerup');
    text('orbit','Msg','Pulso: anillos ralentizados durante 1,5 s.');
    this.ui();this.draw();
  },
  cost(kind){return Math.floor((kind==='force'?12:18)*Math.pow(1.55,(kind==='force'?this.force:this.income)-1))},
  buy(kind){
    const price=this.cost(kind);
    if(!this.running||!active(this.id)||this.energy<price||this[kind]>=15)return;
    this.energy-=price;this[kind]++;sfx('coin');text('orbit','Msg',(kind==='force'?'Fuerza · potencia':'Generador · cristales')+' mejorado a nivel '+this[kind]+'.');syncLive(this);this.ui();focusCanvas(this);
  },
  liveStats(){return {totals:{'vevoNew-orbitRings':this.total},records:{'vevoNew-orbitStages':this.cleared,'vevoNew-orbitForce':this.force}}},
  ui(){
    scoreUI(this);text('orbit','Level',this.level);text('orbit','Energy',fmt(this.energy));
    text('orbit','DamageLevel','Nivel '+this.force);text('orbit','DamageCost',this.force>=15?'Máximo':fmt(this.cost('force'))+' cristales');
    text('orbit','IncomeLevel','Nivel '+this.income);text('orbit','IncomeCost',this.income>=15?'Máximo':fmt(this.cost('income'))+' cristales');
    el('orbit','Damage').disabled=!this.running||this.force>=15||this.energy<this.cost('force');el('orbit','Income').disabled=!this.running||this.income>=15||this.energy<this.cost('income');
    ['left','right','launch'].forEach(cmd=>{$('[data-vevo-control="orbit-'+cmd+'"]').disabled=!this.ready()});
    const fire=$('[data-vevo-control="orbit-launch"]');const fireText=this.flying?'EN VUELO…':'▶ LANZAR';if(fire.textContent!==fireText)fire.textContent=fireText;
    const pulse=$('[data-vevo-control="orbit-pulse"]');pulse.disabled=!this.running||this.cool>0||this.transition>0;
    const pulseText=this.slow>0?'✦ PULSO ACTIVO':this.cool>0?'✦ PULSO · '+Math.ceil(this.cool)+' s':'✦ PULSO';if(pulse.textContent!==pulseText)pulse.textContent=pulseText;
    progress('orbit',(this.count-this.rings.length)/this.count);
  },
  draw(){
    const c=this.ctx,w=620,h=480;bg(c,w,h,'#122638');
    c.strokeStyle='#b5cfef13';c.lineWidth=1;
    for(let i=0;i<8;i++){const a=i*TAU/8;c.beginPath();c.moveTo(OC.x+Math.cos(a)*24,OC.y+Math.sin(a)*24);c.lineTo(OC.x+Math.cos(a)*215,OC.y+Math.sin(a)*215);c.stroke()}
    c.strokeStyle='#a8d6ee22';c.setLineDash([3,7]);c.beginPath();c.arc(OC.x,OC.y,224,0,TAU);c.stroke();c.setLineDash([]);
    this.rings.forEach((r,i)=>{
      c.strokeStyle=i===0?r.color:r.color+'8c';c.lineWidth=i===0?ORBIT_STROKE:5;c.lineCap='round';
      c.beginPath();c.arc(OC.x,OC.y,r.r,r.gap+r.width/2,r.gap+TAU-r.width/2);c.stroke();
      for(const k of [-1,1]){const a=r.gap+k*r.width/2;circle(c,OC.x+r.r*Math.cos(a),OC.y+r.r*Math.sin(a),3,r.color)}
      if(i===0){
        // Small chevron inside the opening; no line closes the actual gap.
        c.save();c.translate(OC.x+Math.cos(r.gap)*(r.r-17),OC.y+Math.sin(r.gap)*(r.r-17));c.rotate(r.gap);
        c.strokeStyle=r.color;c.lineWidth=2;c.beginPath();c.moveTo(-4,-5);c.lineTo(2,0);c.lineTo(-4,5);c.stroke();c.restore();
      }
    });
    if(this.ready()){
      const b=this.ball,r=this.rings[0],ux=Math.cos(this.aim),uy=Math.sin(this.aim);
      const dx=b.x-OC.x,dy=b.y-OC.y,projection=dx*ux+dy*uy;
      const reach=r.r+ORBIT_CLEARANCE+5;
      const length=clamp(-projection+Math.sqrt(Math.max(0,projection*projection+reach*reach-dx*dx-dy*dy)),23,200);
      c.save();c.translate(b.x,b.y);c.rotate(this.aim);
      c.strokeStyle='#c9fff5a8';c.lineWidth=1.5;c.setLineDash([3,5]);c.beginPath();c.moveTo(13,0);c.lineTo(length-7,0);c.stroke();c.setLineDash([]);
      c.strokeStyle='#c9fff5';c.beginPath();c.moveTo(length-7,-5);c.lineTo(length,0);c.lineTo(length-7,5);c.stroke();c.restore();
    }
    this.trail.forEach((p,i)=>{c.globalAlpha=(i+1)/this.trail.length*.30;circle(c,p.x,p.y,2+i*.35,'#91efe1')});c.globalAlpha=1;
    const b=this.ball;c.save();c.shadowColor=this.slow>0?'#fff1b0':'#83fff0';c.shadowBlur=18;circle(c,b.x,b.y,ORBIT_RADIUS,this.slow>0?'#fff1b0':'#c9fff5');c.restore();circle(c,b.x-2,b.y-2,2,'#fff');
    drawFx(this);
    label(c,'SECTOR '+String(this.level).padStart(2,'0'),22,25,12,'#bcd3df','left',true);
    label(c,this.rings.length+' ANILLOS',598,25,12,'#c4d7e2','right',true);
    if(this.rings[0])label(c,this.slow>0?'PULSO · TIEMPO LENTO':this.flying?'EN VUELO · ESPERÁ EL PRÓXIMO TIRO':'APUNTÁ Y LANZÁ',310,468,11,this.slow>0?'#fff1b0':this.rings[0].color,'center',true);
    if(this.transition>0){label(c,'SECTOR LIBERADO',310,218,23,'#f7d681','center',true);label(c,'+'+70*this.level+' PTS',310,248,13,'#b5fbe8','center',true)}
    if(!this.running&&this.score===0){label(c,'LISTO PARA SALIR',310,213,11,'#c4ddec','center',true)}
  }
});
el('orbit','Damage').addEventListener('click',()=>orbit.buy('force'));
el('orbit','Income').addEventListener('click',()=>orbit.buy('income'));
orbit.canvas.addEventListener('pointerdown',e=>{
  if(!orbit.ready()||!active('orbit')||!saved()||e.button!==0||orbit.pointer)return;
  e.preventDefault();const p=canvasPoint(e,orbit.canvas);
  orbit.aimAt(p.x,p.y);orbit.pointer={id:e.pointerId};
  orbit.canvas.setPointerCapture?.(e.pointerId);focusCanvas(orbit);
});
orbit.canvas.addEventListener('pointermove',e=>{
  if(!orbit.ready()||!active('orbit')||!saved())return;
  if(orbit.pointer&&orbit.pointer.id!==e.pointerId)return;
  if(!orbit.pointer&&e.pointerType!=='mouse')return;
  const p=canvasPoint(e,orbit.canvas);orbit.aimAt(p.x,p.y);
});
orbit.canvas.addEventListener('pointerup',e=>{
  if(orbit.pointer?.id!==e.pointerId)return;
  const p=canvasPoint(e,orbit.canvas);
  const valid=orbit.aimAt(p.x,p.y);
  orbit.pointer=null;
  if(valid)orbit.launch();
});
['pointercancel','lostpointercapture'].forEach(name=>orbit.canvas.addEventListener(name,e=>{
  if(orbit.pointer?.id===e.pointerId)orbit.pointer=null;
}));

// TETRIS · original mixed-size polyomino puzzle, 9 × 16 grid.
const COLS=9,ROWS=16,CELL=28,BX=24,BY=36;
const SHAPES=[
  {cells:[[0,0],[1,0],[2,0]],color:'#edba69'},
  {cells:[[0,0],[0,1],[1,1]],color:'#65dac8'},
  {cells:[[0,0],[1,0],[0,1],[1,1]],color:'#bd9aef'},
  {cells:[[0,0],[1,0],[2,0],[1,1]],color:'#6b9fe9'},
  {cells:[[0,0],[1,0],[2,0],[2,1]],color:'#ed887e'},
  {cells:[[0,0],[1,0],[2,0],[0,1],[2,1]],color:'#a2d67f'},
  {cells:[[0,0],[0,1],[0,2],[1,2],[2,2]],color:'#8bb6c9'},
  {cells:[[1,0],[0,1],[1,1],[2,1],[1,2]],color:'#df94ba'},
  {cells:[[0,0],[1,0],[1,1],[2,1],[3,1]],color:'#d7d975'}
];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function block(c,x,y,size,color,ghost=false){
  if(ghost){c.strokeStyle=color+'88';c.lineWidth=1.4;c.strokeRect(x+3,y+3,size-6,size-6);return}
  c.fillStyle=color;c.fillRect(x+1,y+1,size-2,size-2);
  c.fillStyle='#ffffff37';c.beginPath();c.moveTo(x+2,y+2);c.lineTo(x+size-2,y+2);c.lineTo(x+size-7,y+7);c.lineTo(x+7,y+7);c.lineTo(x+7,y+size-7);c.lineTo(x+2,y+size-2);c.closePath();c.fill();
  c.fillStyle='#00000043';c.beginPath();c.moveTo(x+size-2,y+2);c.lineTo(x+size-2,y+size-2);c.lineTo(x+2,y+size-2);c.lineTo(x+7,y+size-7);c.lineTo(x+size-7,y+size-7);c.closePath();c.fill();
}
const prisma=setup('prisma',{
  reset(){
    this.score=0;this.lines=0;this.level=1;this.streak=0;this.multi=0;this.bag=[];this.board=Array.from({length:ROWS},()=>Array(COLS).fill(null));this.gravity=0;this.lock=0;this.repeat=0;this.flash=0;this.fx=[];
    this.next=this.take();this.spawn();text('prisma','Msg','Completá filas. Limpiá varias juntas para ganar un bonus.');
  },
  restartLevel(){this.board=Array.from({length:ROWS},()=>Array(COLS).fill(null));this.bag=[];this.next=this.take();this.gravity=0;this.lock=0;this.repeat=0;this.streak=0;this.fx=[];this.flash=0;this.spawn();text('prisma','Msg','Nivel '+this.level+' reiniciado. ¡Volvé a completar filas!');},
  take(){if(!this.bag.length)this.bag=shuffle([...SHAPES]);const p=this.bag.pop();return {cells:p.cells.map(c=>[...c]),color:p.color}},
  spawn(){
    const p=this.next;this.next=this.take();this.piece={...p,x:Math.floor((COLS-1-Math.max(...p.cells.map(v=>v[0])))/2),y:0};this.gravity=0;this.lock=0;
    if(!this.fits(this.piece.x,this.piece.y,this.piece.cells)&&this.running)finish(this,true);
  },
  fits(x,y,cells){return cells.every(([dx,dy])=>{const a=x+dx,b=y+dy;return a>=0&&a<COLS&&b>=0&&b<ROWS&&!this.board[b][a]})},
  move(dx,dy){const p=this.piece;if(!p||!this.fits(p.x+dx,p.y+dy,p.cells))return false;p.x+=dx;p.y+=dy;this.lock=0;return true},
  rotate(){
    const p=this.piece,m=Math.max(...p.cells.map(v=>v[1])),rot=p.cells.map(([x,y])=>[m-y,x]),minX=Math.min(...rot.map(v=>v[0])),minY=Math.min(...rot.map(v=>v[1]));
    const cells=rot.map(([x,y])=>[x-minX,y-minY]);
    for(const [dx,dy] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1]])if(this.fits(p.x+dx,p.y+dy,cells)){p.x+=dx;p.y+=dy;p.cells=cells;this.lock=0;sfx('tap');return}
  },
  down(manual=false){if(this.move(0,1)){if(manual){this.score+=1;syncLive(this)}return true}if(manual)this.lock=0.4;return false},
  hardDrop(){if(!this.running)return;let d=0;while(this.move(0,1))d++;this.score+=d*2;this.place()},
  place(){
    const p=this.piece;
    p.cells.forEach(([x,y])=>this.board[p.y+y][p.x+x]=p.color);this.score+=5;
    const complete=this.board.map((r,i)=>r.every(Boolean)?i:-1).filter(i=>i>=0),n=complete.length;
    if(n){
      complete.forEach(y=>{for(let x=0;x<COLS;x++)spark(this,BX+x*CELL+CELL/2,BY+y*CELL+CELL/2,this.board[y][x],3)});
      this.board=this.board.filter((_,i)=>!complete.includes(i));while(this.board.length<ROWS)this.board.unshift(Array(COLS).fill(null));
      const previousLevel=this.level;this.streak++;this.multi=Math.max(this.multi,n);this.lines+=n;this.score+=(n*n*60+n*30)*this.level+Math.max(0,this.streak-1)*45;this.flash=.6;
      text('prisma','Msg',n+' fila'+(n===1?'':'s')+' liberada'+(n===1?'':'s')+' · racha '+this.streak+'.');sfx(n>=2?'powerup':'coin');
      this.level=1+Math.floor(this.lines/6);
      for(let completed=previousLevel;completed<this.level;completed++)awardLevel(this,completed);
    }else this.streak=0;
    syncLive(this);this.spawn();
  },
  command(cmd){
    if(!this.running||!active(this.id))return;
    if(cmd==='left')this.move(-1,0);if(cmd==='right')this.move(1,0);if(cmd==='rotate')this.rotate();if(cmd==='down')this.down(true);if(cmd==='drop')this.hardDrop();this.ui();this.draw();
  },
  step(dt){
    if(!this.running)return;
    updateFx(this,dt);this.flash=Math.max(0,this.flash-dt);
    this.repeat-=dt;
    if(this.repeat<=0){const dx=(held.has('prisma-right')?1:0)-(held.has('prisma-left')?1:0);if(dx)this.move(dx,0);this.repeat=.085}
    const interval=held.has('prisma-down')?.045:Math.max(.12,.83*Math.pow(.82,this.level-1));
    this.gravity+=dt;
    if(this.gravity>=interval){this.gravity-=interval;this.down(held.has('prisma-down'))}
    if(!this.fits(this.piece.x,this.piece.y+1,this.piece.cells)){this.lock+=dt;if(this.lock>=.38)this.place()}else this.lock=0;
  },
  liveStats(){return {records:{'vevoNew-prismaLines':this.lines,'vevoNew-prismaMulti':this.multi}}},
  ui(){scoreUI(this);text('prisma','Lines',fmt(this.lines));text('prisma','Level',this.level)},
  draw(){
    const c=this.ctx;bg(c,480,520,'#1a1d34');
    c.fillStyle='#080c18';c.fillRect(BX-3,BY-3,COLS*CELL+6,ROWS*CELL+6);
    c.strokeStyle='#35405b';c.strokeRect(BX-3,BY-3,COLS*CELL+6,ROWS*CELL+6);
    c.strokeStyle='#a9b8ef10';c.lineWidth=1;
    for(let x=0;x<=COLS;x++){c.beginPath();c.moveTo(BX+x*CELL,BY);c.lineTo(BX+x*CELL,BY+ROWS*CELL);c.stroke()}
    for(let y=0;y<=ROWS;y++){c.beginPath();c.moveTo(BX,BY+y*CELL);c.lineTo(BX+COLS*CELL,BY+y*CELL);c.stroke()}
    this.board.forEach((r,y)=>r.forEach((col,x)=>{if(col)block(c,BX+x*CELL,BY+y*CELL,CELL,col)}));
    const p=this.piece;
    if(this.running&&p){let gy=p.y;while(this.fits(p.x,gy+1,p.cells))gy++;p.cells.forEach(([x,y])=>block(c,BX+(p.x+x)*CELL,BY+(gy+y)*CELL,CELL,p.color,true));p.cells.forEach(([x,y])=>block(c,BX+(p.x+x)*CELL,BY+(p.y+y)*CELL,CELL,p.color))}
    label(c,'TETRIS / MATRIZ',BX,18,12,'#c0d2f3','left',true);
    c.fillStyle='#0b1222';c.fillRect(296,36,162,121);
    label(c,'SIGUIENTE',377,51,11,'#aab7d4','center',true);
    const n=this.next,ww=(Math.max(...n.cells.map(a=>a[0]))+1)*23,hh=(Math.max(...n.cells.map(a=>a[1]))+1)*23;
    n.cells.forEach(([x,y])=>block(c,377-ww/2+x*23,103-hh/2+y*23,23,n.color));
    label(c,'NIVEL',306,193,11,'#aab7d4','left',true);label(c,String(this.level).padStart(2,'0'),306,222,29,'#f1cf8b','left',true);
    label(c,'FILAS',306,269,11,'#aab7d4','left',true);label(c,fmt(this.lines),306,298,29,'#d7e9f5','left',true);
    label(c,'RACHA',306,345,11,'#aab7d4','left',true);label(c,'×'+this.streak,306,374,29,'#65dac8','left',true);
    if(this.flash>0){label(c,'¡FILA LIBRE!',377,429,13,'#f3cc83','center',true)}
    drawFx(this);
    if(!this.running&&this.score===0){label(c,'PREPARADO',BX+COLS*CELL/2,244,17,'#dfe8fe','center',true);label(c,'Iniciá para jugar',BX+COLS*CELL/2,270,11,'#a0b3d2','center')}
    label(c,'9 × 16  /  CRISTALES',24,503,10,'#889bbd','left',true);
  }
});

// CAÍDA ABISAL · projected rotating segmented column with bouncing ball.
const AX=310,AR=146,AI=47,FLAT=.285,GAP=91;
function sectorKind(p,a){
  const local=norm(a-p.gap+ p.width/2);
  if(local<p.width)return 'gap';
  const d=norm(a-p.hazard+p.hazardWidth/2);
  return d<p.hazardWidth?'hazard':'safe';
}
function platformSegments(p,rotation){
  const edges=[0,Math.PI,TAU];
  for(const [a,w] of [[p.gap,p.width],[p.hazard,p.hazardWidth]]){edges.push(norm(a+rotation-w/2),norm(a+rotation+w/2))}
  edges.sort((a,b)=>a-b);const out=[];
  for(let i=0;i<edges.length-1;i++){
    const a=edges[i],b=edges[i+1];if(b-a<.0001)continue;
    const kind=sectorKind(p,(a+b)/2-rotation);if(kind!=='gap')out.push({a,b,kind,front:Math.cos((a+b)/2)>0});
  }
  // Split where sin projection changes depth (near/far half).
  return out.flatMap(s=>{
    const cuts=[s.a,...[Math.PI/2,3*Math.PI/2].filter(a=>a>s.a&&a<s.b),s.b];
    return cuts.slice(0,-1).map((a,i)=>({a,b:cuts[i+1],kind:s.kind,front:Math.cos((a+cuts[i+1])/2)>0}));
  });
}
function arcSurface(c,y,a,b,fill,stroke,depth=0){
  const pts=[],steps=Math.max(2,Math.ceil((b-a)*18));
  for(let i=0;i<=steps;i++){const t=a+(b-a)*i/steps;pts.push([AX+AR*Math.sin(t),y+FLAT*AR*Math.cos(t)+depth])}
  for(let i=steps;i>=0;i--){const t=a+(b-a)*i/steps;pts.push([AX+AI*Math.sin(t),y+FLAT*AI*Math.cos(t)+depth])}
  c.beginPath();pts.forEach(([x,yy],i)=>i?c.lineTo(x,yy):c.moveTo(x,yy));c.closePath();c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}
}
function drawPlatform(c,p,y,rotation,front){
  platformSegments(p,rotation).filter(s=>s.front===front).forEach(s=>{
    const danger=s.kind==='hazard',color=danger?'#ed786e':p.color;
    for(let depth=9;depth>=1;depth-=2)arcSurface(c,y,s.a,s.b,danger?'#833d48':'#1c666e',null,depth);
    arcSurface(c,y,s.a,s.b,color,front?'#d4f9e55e':'#e1ffff32');
    if(danger){
      for(let a=s.a+.08;a<s.b-.05;a+=.22){
        c.strokeStyle='#6e203b99';c.lineWidth=2;c.beginPath();c.moveTo(AX+(AI+10)*Math.sin(a),y+FLAT*(AI+10)*Math.cos(a));c.lineTo(AX+(AR-9)*Math.sin(a+.08),y+FLAT*(AR-9)*Math.cos(a+.08));c.stroke();
      }
    }
  });
}
const abyss=setup('abyss',{
  reset(){
    this.score=0;this.level=1;this.cleared=0;this.total=0;this.combo=0;this.bestCombo=0;this.rotation=0;this.fx=[];this.drag=null;this.transition=0;this.makeSector();
    text('abyss','Msg','Girá la torre hasta que una abertura quede debajo de la esfera.');
  },
  restartLevel(){this.transition=0;this.makeSector();text('abyss','Msg','Sector '+this.level+' reiniciado. Girá la torre y buscá los huecos.');},
  makeSector(){
    this.count=Math.min(17,9+this.level);
    this.platforms=Array.from({length:this.count},(_,i)=>{
      const width=Math.max(.76,1.48-(this.level-1)*.055),gap=i===0?norm(-this.rotation+1.30):random(0,TAU),
        hazardWidth=Math.min(1.15,.62+(this.level-1)*.055),hazard=norm(gap+Math.PI+random(-.4,.4));
      return {y:72+i*GAP,gap,width,hazard,hazardWidth,color:i%2?'#65b9be':'#78d4c1'};
    });
    this.ballY=0;this.v=30;this.camera=0;this.index=0;this.combo=0;
  },
  rotate(delta){this.rotation=norm(this.rotation+delta)},
  step(dt){
    updateFx(this,dt);
    if(held.has('abyss-left'))this.rotate(-2.65*dt);if(held.has('abyss-right'))this.rotate(2.65*dt);
    if(this.transition>0){this.transition-=dt;if(this.transition<=0){this.level++;this.makeSector();text('abyss','Msg','Sector '+this.level+' · los huecos se estrechan.')}return}
    const old=this.ballY;this.v=Math.min(680,this.v+780*dt);this.ballY+=this.v*dt;
    const p=this.platforms[this.index];
    if(p&&old<=p.y&&this.ballY>=p.y&&this.v>0){
      const type=sectorKind(p,norm(-this.rotation));
      if(type==='gap'||this.combo>=3){
        this.index++;this.total++;
        if(type==='gap'){this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo)}else{this.combo=0}
        this.score+=45+this.level*4+(type==='gap'?Math.max(0,this.combo-1)*12:50);
        spark(this,AX,173,type==='gap'?'#c9fff1':'#f4c86c',12);sfx(type==='gap'?'coin':'powerup');
        if(type!=='gap')text('abyss','Msg','¡Descenso imparable! Plataforma destruida.');
        else if(this.combo>=3)text('abyss','Msg','¡Racha de '+this.combo+'! La próxima plataforma se rompe.');
        if(this.index===this.count){this.cleared++;this.score+=100*this.level;awardLevel(this,this.level);this.transition=.85;text('abyss','Msg','¡Sector '+this.level+' superado!');sfx('win')}
        syncLive(this);
      }else if(type==='hazard'){
        this.ballY=p.y;finish(this,true);return;
      }else{
        this.combo=0;this.ballY=p.y-.01;this.v=-270;this.score+=0;sfx('bounce');
      }
    }
    const target=Math.max(0,this.ballY-15);this.camera+=(target-this.camera)*Math.min(1,dt*8);
  },
  liveStats(){return {totals:{'vevoNew-abyssFloors':this.total},records:{'vevoNew-abyssCombo':this.bestCombo,'vevoNew-abyssStages':this.cleared}}},
  ui(){scoreUI(this);text('abyss','Level',this.level);text('abyss','Combo',this.combo);progress('abyss',this.index/this.count)},
  draw(){
    const c=this.ctx;bg(c,620,520,'#1b3442');
    for(let i=0;i<30;i++){const y=norm(i*1.72+this.camera*.006)/TAU*520;circle(c,(i*113+29)%620,y,i%4===0?1.8:1,'#a3e3cd35')}
    const visible=this.platforms.map((p,i)=>({...p,i,sy:150+p.y-this.camera})).filter(p=>p.i>=this.index&&p.sy>-70&&p.sy<575);
    // Draw far half, column, front half of each visible tier.
    visible.slice().reverse().forEach(p=>drawPlatform(c,p,p.sy,this.rotation,false));
    const pillar=c.createLinearGradient(AX-AI,0,AX+AI,0);pillar.addColorStop(0,'#213546');pillar.addColorStop(.38,'#9ab5c0');pillar.addColorStop(.61,'#627f97');pillar.addColorStop(1,'#25394b');
    c.fillStyle=pillar;c.fillRect(AX-AI,0,AI*2,520);
    c.strokeStyle='#c2f0eb24';c.beginPath();c.moveTo(AX-13,0);c.lineTo(AX-13,520);c.stroke();
    visible.slice().reverse().forEach(p=>drawPlatform(c,p,p.sy,this.rotation,true));
    const ballY=150+this.ballY-this.camera+FLAT*(AR*.78)-13;
    c.save();c.shadowBlur=this.combo>=3?24:14;c.shadowColor=this.combo>=3?'#ffd785':'#c9fff2';
    if(this.combo>=3){c.strokeStyle='#f9d27b';c.lineWidth=3;c.beginPath();c.moveTo(AX,ballY-32);c.lineTo(AX,ballY-11);c.stroke()}
    const orb=c.createRadialGradient(AX-5,ballY-5,1,AX,ballY,13);orb.addColorStop(0,'#fff');orb.addColorStop(.5,this.combo>=3?'#f5d483':'#c7f4ec');orb.addColorStop(1,this.combo>=3?'#cf9c45':'#418f9e');circle(c,AX,ballY,13,orb);c.restore();
    drawFx(this);
    c.fillStyle='#070c18d9';c.fillRect(0,0,620,48);
    label(c,'SECTOR '+String(this.level).padStart(2,'0'),20,24,12,'#b6cedb','left',true);
    label(c,this.index+' / '+this.count,600,24,12,'#b6cedb','right',true);
    label(c,this.combo>=3?'IMPARABLE ✦':'CAÍDA ABISAL',310,24,13,this.combo>=3?'#f5d483':'#ddf9ee','center',true);
    c.fillStyle='#070c18dd';c.fillRect(0,486,620,34);
    circle(c,148,503,4,'#78d4c1');chip(c,'REBOTE',185,503);
    circle(c,283,503,4,'#ed786e');chip(c,'PELIGRO',326,503);
    label(c,'↔ GIRÁ LA TORRE',469,503,11,'#c7d3ea','center',true);
    if(this.transition>0)label(c,'SECTOR SUPERADO',310,94,19,'#f6d37d','center',true);
  }
});
abyss.canvas.addEventListener('pointerdown',e=>{if(!abyss.running||!active('abyss'))return;abyss.drag={id:e.pointerId,x:e.clientX};abyss.canvas.setPointerCapture?.(e.pointerId);focusCanvas(abyss)});
abyss.canvas.addEventListener('pointermove',e=>{if(!abyss.drag||abyss.drag.id!==e.pointerId||!abyss.running||!active('abyss'))return;const dx=e.clientX-abyss.drag.x;abyss.drag.x=e.clientX;abyss.rotate(dx*.012)});
['pointerup','pointercancel','lostpointercapture'].forEach(e=>abyss.canvas.addEventListener(e,()=>abyss.drag=null));

// Shared keyboard and mobile input. Don't capture page keys outside the active game.
const keymap={
 orbit:{ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',' ':'launch',p:'pulse'},
 prisma:{ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'rotate',w:'rotate',x:'rotate',ArrowDown:'down',s:'down',' ':'drop'},
 abyss:{ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'}
};
function command(id,cmd,repeat=false){
  const g=games[id];if(!g||!g.running||!active(id)||!saved())return;
  if(id==='orbit'){
    if(cmd==='pulse'){if(!repeat)g.pulse()}
    else if(cmd==='launch'){if(!repeat)g.launch()}
    else if(g.ready()&&!repeat){g.turnAim(cmd==='left'?-.10:.10);held.add(id+'-'+cmd)}
    return;
  }
  if(id==='prisma'){if(!repeat){g.command(cmd);if(['left','right','down'].includes(cmd)){held.add(id+'-'+cmd);g.repeat=.17}}return}
  if(id==='abyss'&&!repeat){held.add(id+'-'+cmd);g.rotate(cmd==='left'?-.12:.12)}
}
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select,[contenteditable="true"]')||($('#missionsHub')&&!$('#missionsHub').hidden)||e.ctrlKey||e.metaKey||e.altKey)return;
  const g=Object.values(games).find(g=>g.running&&active(g.id));if(!g)return;
  const cmd=keymap[g.id][e.key.length===1?e.key.toLowerCase():e.key];if(!cmd)return;
  // Keep Space usable on focused buttons, and don't move the page when the canvas has focus.
  if(e.key===' '&&e.target.closest('button'))return;
  e.preventDefault();command(g.id,cmd,e.repeat);
});
document.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;Object.entries(keymap).forEach(([id,map])=>{if(map[k])held.delete(id+'-'+map[k])})});
document.querySelectorAll('[data-vevo-control]').forEach(b=>{
  const [id,cmd]=b.dataset.vevoControl.split('-');
  const continuous=(id==='abyss'||id==='prisma'&&['left','right','down'].includes(cmd)||id==='orbit'&&['left','right'].includes(cmd));
  if(continuous){
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);command(id,cmd)});
    ['pointerup','pointercancel','lostpointercapture','pointerleave'].forEach(event=>b.addEventListener(event,()=>held.delete(id+'-'+cmd)));
    b.addEventListener('click',e=>{if(e.detail===0){if(id==='orbit'&&games.orbit.running&&active('orbit')&&saved())games.orbit.turnAim(cmd==='left'?-.13:.13);else{command(id,cmd);held.delete(id+'-'+cmd)}}});
  }else b.addEventListener('click',()=>{command(id,cmd);focusCanvas(games[id])});
});
// Preserve profile trophies and backwards-compatible localStorage keys; arcade earnings are uncapped.
})();
