/* THEZVEVO · Acreditación incremental de partidas. Sin cobros al terminar. */
(() => {
  'use strict';
  const amount = n => Math.max(0, Math.floor(Number(n) || 0));
  const fmt = n => n.toLocaleString('es-AR');
  const legacy = {invaders:'space-invaders', breakout:'breakout'};
  const read = key => amount(localStorage.getItem(key));
  const text = (id, value) => {
    const el = document.getElementById(id);
    if (el && el.textContent !== value) el.textContent = value;
  };
  function begin(id, options={}) {
    const run = {id, missionId:legacy[id] || 'room-'+id, score:0, entitlement:0,
      bonus:0, paid:0, totals:{}, records:{}, levels:[], trackScore:options.trackScore!==false, closed:false};
    text(id+'Earned','+0');
    text(id+'Reward','Puntos y fichas se guardan al jugar.');
    return run;
  }
  function sync(run, {score, entitlement, bonus=0, totals={}, records={}}) {
    if (!run || run.closed) return;
    const old = run.score;
    const delta = Math.max(0, amount(score)-old);
    const due = Math.max(0, amount(entitlement)-run.entitlement);
    const bonusDelta = Math.max(0, amount(bonus)-run.bonus);
    run.score += delta;
    run.entitlement += due;
    run.bonus += bonusDelta;
    let statsChanged = false;
    for (const [key, value] of Object.entries(totals)) {
      const inc = Math.max(0, amount(value)-(run.totals[key]||0));
      if (inc) {
        run.totals[key] = amount(value);
        localStorage.setItem(key,String(read(key)+inc));
        statsChanged = true;
      }
    }
    for (const [key, value] of Object.entries(records)) {
      const v = amount(value);
      if (v <= (run.records[key]||0)) continue;
      run.records[key] = v;
      if (v > read(key)) {
        localStorage.setItem(key,String(v));
        statsChanged = true;
      }
    }
    if (!delta && !due && !bonusDelta && !statsChanged) return;
    // Farming libre: no existe tope diario ni por sesión para las fichas.
    const paid = due + bonusDelta;
    if (paid) {
      run.paid += paid;
      window.setCoins(Math.max(0,Number(localStorage.getItem('vevoCoins')??50)||0)+paid);
      text(run.id+'Earned','+'+fmt(run.paid));
    }
    // Acreditar solo el incremento; los récords ya están guardados para el perfil.
    if (delta && run.trackScore) window.addScore(delta,run.missionId,{liveRun:true,previousScore:old});
    else if (delta) window.dispatchEvent(new CustomEvent('thez:game-progress',{detail:{id:run.missionId,score:delta}}));
    else if (statsChanged) window.addScore(0,undefined,{liveRun:true,previousScore:old});
    if (delta || paid) {
      text(run.id+'Reward',(delta?'+'+fmt(delta)+' puntos':'')+
        (paid?(delta?' · ':'')+'+'+fmt(paid)+' fichas':'')+
        ' · guardado');
    }
  }
  function levelReward(run, level, reward=15) {
    if(!run||run.closed)return 0;
    const n=amount(level);if(!n||run.levels.includes(n))return 0;run.levels.push(n);
    // Cada nivel terminado paga su recompensa completa; reiniciar permite volver a farmearlo.
    const paid=amount(reward);
    if(paid){run.paid+=paid;window.setCoins(Math.max(0,Number(localStorage.getItem('vevoCoins')??50)||0)+paid);}
    text(run.id+'Earned','+'+fmt(run.paid));
    text(run.id+'Reward','Nivel '+n+' completado · +'+fmt(paid)+' fichas · guardado');
    return paid;
  }
  function finish(run, valid=true) {
    if (!run || run.closed) return run?.paid||0;
    run.closed = true;
    if (valid) window.dispatchEvent(new CustomEvent('thez:game-complete',{
      detail:{id:run.missionId,score:0,completedRun:true}
    }));
    return run.paid;
  }
  window.vevoLiveArcade = {begin,sync,levelReward,finish};
})();
