/* THEZVEVO · Black Jack, Busca Minas, Flappy Bird y Crossy Road.
   Se integran con el monedero, las misiones recurrentes y los trofeos del perfil. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const amount = n => Math.max(0, Math.floor(Number(n) || 0));
  const read = key => amount(localStorage.getItem(key));
  const fmt = n => amount(n).toLocaleString('es-AR');
  const sound = kind => { try { window.vevoSfx?.(kind); } catch {} };
  const mission = metrics => window.dispatchEvent(new CustomEvent('thez:casino-progress', { detail: { metrics } }));
  const makeRun = id => window.vevoLiveArcade?.begin(id);
  const syncRun = (run, data) => { if (run) window.vevoLiveArcade?.sync(run, data); };
  const finishRun = (run, valid = true) => { if (run) window.vevoLiveArcade?.finish(run, valid); };
  const stat = (id, value) => { const node = $(id); if (node) node.textContent = String(value); };
  const setDisabled = (id, disabled) => { const node = $(id); if (node) node.disabled = Boolean(disabled); };
  const safeText = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const canPlay = () => {
    if (localStorage.getItem('vevoProfileSaved') === '1') return true;
    if (typeof window.requireProfileToPlay === 'function') window.requireProfileToPlay();
    else {
      const message = $('profileMsg');
      if (message) message.textContent = 'Primero completá y guardá tu perfil para desbloquear el Arcade.';
      document.getElementById('perfil')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return false;
  };

  // ───────────────────────── BLACK JACK ─────────────────────────
  const bjSuits = ['♠', '♥', '♦', '♣'];
  const bjRanks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let bjDeck = [], bjPlayer = [], bjDealer = [], bjRun = null, bjActive = false;
  let bjWinsThisRun = 0, bjHandsThisRun = 0, bjNaturalThisRun = 0;
  let bjSessionWins = 0, bjSessionStreak = 0;

  function bjNewDeck() {
    const cards = [];
    for (const suit of bjSuits) for (const rank of bjRanks) cards.push({ suit, rank });
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }
  function bjDraw() { if (!bjDeck.length) bjDeck = bjNewDeck(); return bjDeck.pop(); }
  function bjTotal(cards) {
    let total = 0, aces = 0;
    cards.forEach(card => {
      if (card.rank === 'A') { total += 11; aces++; }
      else total += ['J','Q','K'].includes(card.rank) ? 10 : Number(card.rank);
    });
    while (total > 21 && aces) { total -= 10; aces--; }
    return total;
  }
  const bjNatural = cards => cards.length === 2 && bjTotal(cards) === 21;
  function bjCardHTML(card, hidden = false) {
    if (hidden) return '<div class="casino-card casino-card-hidden" aria-label="Carta oculta"><span>✦</span></div>';
    const red = card.suit === '♥' || card.suit === '♦';
    return `<div class="casino-card ${red ? 'is-red' : ''}" aria-label="${safeText(card.rank)} ${safeText(card.suit)}"><b>${safeText(card.rank)}</b><span>${safeText(card.suit)}</span><i>${safeText(card.suit)}</i></div>`;
  }
  function bjRender(revealDealer = false) {
    const dealer = $('blackjackDealerCards'), player = $('blackjackPlayerCards');
    if (dealer) dealer.innerHTML = bjDealer.map((c, i) => bjCardHTML(c, !revealDealer && bjActive && i === 1)).join('');
    if (player) player.innerHTML = bjPlayer.map(c => bjCardHTML(c)).join('');
    stat('blackjackPlayerValue', bjPlayer.length ? bjTotal(bjPlayer) : '—');
    stat('blackjackDealerValue', !bjDealer.length ? '—' : revealDealer ? bjTotal(bjDealer) : bjActive ? bjTotal([bjDealer[0], ...[]]) + ' + ?' : bjTotal(bjDealer));
  }
  function bjUpdateTotals() {
    stat('blackjackWins', fmt(read('vevoCasino-blackjackWins')));
    stat('blackjackStreak', fmt(read('vevoCasino-blackjackBestStreak')));
  }
  function bjSettle(result, natural = false) {
    if (!bjActive) return;
    bjActive = false;
    bjHandsThisRun++;
    const won = result === 'win';
    if (won) { bjWinsThisRun++; bjSessionWins++; bjSessionStreak++; }
    else if (result === 'loss') bjSessionStreak = 0;
    if (natural) bjNaturalThisRun++;
    const bestStreak = Math.max(read('vevoCasino-blackjackBestStreak'), bjSessionStreak);
    const score = won ? 100 + (natural ? 50 : 0) : result === 'push' ? 25 : 0;
    const reward = won ? 18 + (natural ? 12 : 0) : result === 'push' ? 4 : 0;
    syncRun(bjRun, {
      score,
      entitlement: reward,
      totals: {
        'vevoCasino-blackjackHands': bjHandsThisRun,
        'vevoCasino-blackjackWins': bjWinsThisRun,
        'vevoCasino-blackjackNaturals': bjNaturalThisRun
      },
      records: { 'vevoCasino-blackjackBestStreak': bestStreak }
    });
    mission({ blackjackHands: 1, blackjackWins: won ? 1 : 0 });
    finishRun(bjRun, true);
    bjRun = null;
    if (won) window.vevoGlobalRanking?.submitScore?.('blackjack', read('vevoCasino-blackjackWins'));
    bjRender(true);
    const text = result === 'win'
      ? (natural ? '¡BLACKJACK! Victoria con 21 en las dos primeras cartas.' : '¡Ganaste la mano!')
      : result === 'push' ? 'Empate. Recuperás el ritmo para la próxima mano.'
      : natural ? 'El crupier también consiguió blackjack. Empate perdido por la banca.' : 'La banca se lleva esta mano. ¡Probá otra vez!';
    if ($('blackjackMessage')) $('blackjackMessage').textContent = `${text} · ${bjTotal(bjPlayer)} vs ${bjTotal(bjDealer)}.`;
    stat('blackjackRoundLabel', 'MANO TERMINADA');
    const earned = Math.max(0, read('vevoCoins') - bjCoinsBefore);
    stat('blackjackEarned', `+${fmt(earned)}`);
    stat('blackjackReward', won ? `+${fmt(score)} puntos · +${fmt(reward)} fichas` : result === 'push' ? 'Empate · +25 puntos' : 'Mano finalizada · seguí practicando.');
    setDisabled('blackjackHit', true);
    setDisabled('blackjackStand', true);
    setDisabled('blackjackDeal', false);
    bjUpdateTotals();
    sound(won ? 'win' : result === 'push' ? 'coin' : 'bad');
  }
  let bjCoinsBefore = read('vevoCoins');
  function bjDeal() {
    if (!canPlay() || bjActive) return;
    bjCoinsBefore = read('vevoCoins');
    bjDeck = bjDeck.length > 12 ? bjDeck : bjNewDeck();
    bjPlayer = [bjDraw(), bjDraw()];
    bjDealer = [bjDraw(), bjDraw()];
    bjRun = makeRun('blackjack');
    bjWinsThisRun = bjHandsThisRun = bjNaturalThisRun = 0;
    bjActive = true;
    stat('blackjackRoundLabel', 'MANO EN CURSO');
    if ($('blackjackMessage')) $('blackjackMessage').textContent = 'Tu turno: pedí otra carta o plantate.';
    bjRender(false);
    setDisabled('blackjackHit', false);
    setDisabled('blackjackStand', false);
    setDisabled('blackjackDeal', true);
    sound('start');
    if (bjNatural(bjPlayer)) {
      const dealerNatural = bjNatural(bjDealer);
      bjSettle(dealerNatural ? 'push' : 'win', true);
    } else if (bjNatural(bjDealer)) {
      bjSettle('loss');
    }
  }
  function bjHit() {
    if (!bjActive) return;
    bjPlayer.push(bjDraw()); sound('pop'); bjRender(false);
    if (bjTotal(bjPlayer) > 21) bjSettle('loss');
    else if (bjTotal(bjPlayer) === 21) bjStand();
  }
  function bjStand() {
    if (!bjActive) return;
    while (bjTotal(bjDealer) < 17) bjDealer.push(bjDraw());
    const p = bjTotal(bjPlayer), d = bjTotal(bjDealer);
    bjSettle(p > 21 || d > p ? 'loss' : d > 21 || p > d ? 'win' : 'push');
  }
  function initBlackjack() {
    if (!$('blackjackDeal')) return;
    $('blackjackDeal').addEventListener('click', bjDeal);
    $('blackjackHit').addEventListener('click', bjHit);
    $('blackjackStand').addEventListener('click', bjStand);
    bjDeck = bjNewDeck(); bjRender(true); bjUpdateTotals();
  }

  // ───────────────────────── BUSCA MINAS ─────────────────────────
  const mineSize = 9, mineCount = 10, mineSafe = mineSize * mineSize - mineCount;
  let mineCells = [], mineRun = null, mineStarted = false, mineOver = false, mineFlagMode = false;
  let mineRevealed = 0, mineFlagged = 0, mineRunCells = 0, mineBoardsThisRun = 0, mineWinsThisRun = 0;
  function mineNeighbors(index) {
    const x = index % mineSize, y = Math.floor(index / mineSize), list = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < mineSize && ny >= 0 && ny < mineSize) list.push(ny * mineSize + nx);
    }
    return list;
  }
  function mineNewRun() {
    if (!canPlay()) return;
    if (mineRun) {
      if (mineStarted && !mineOver) mineFinish(false, false);
      else finishRun(mineRun, false);
    }
    mineCells = Array.from({ length: mineSize * mineSize }, () => ({ mine: false, count: 0, revealed: false, flag: false }));
    mineStarted = false; mineOver = false; mineFlagMode = false;
    mineRevealed = 0; mineFlagged = 0; mineRunCells = 0; mineBoardsThisRun = 0; mineWinsThisRun = 0;
    mineRun = makeRun('mines');
    stat('minesCounter', `${mineCount} MINAS`);
    stat('minesStatus', 'Buscá las casillas seguras.');
    stat('minesRevealed', `0 / ${mineSafe} SEGURAS`);
    stat('minesFlag', '⚑ MARCAR: NO');
    $('minesFlag')?.setAttribute('aria-pressed', 'false');
    $('minesFlag')?.classList.remove('primary');
    $('minesReward') && ($('minesReward').textContent = 'Cada casilla segura suma progreso.');
    stat('minesEarned', '+0');
    mineRender();
    sound('start');
  }
  function minePlace(index) {
    const forbidden = new Set([index, ...mineNeighbors(index)]);
    const candidates = mineCells.map((_, i) => i).filter(i => !forbidden.has(i));
    for (let i = 0; i < mineCount; i++) {
      const pick = Math.floor(Math.random() * candidates.length);
      mineCells[candidates.splice(pick, 1)[0]].mine = true;
    }
    mineCells.forEach((cell, i) => { if (!cell.mine) cell.count = mineNeighbors(i).filter(n => mineCells[n].mine).length; });
    mineStarted = true;
  }
  function mineRender(showAll = false) {
    const board = $('minesBoard'); if (!board) return;
    board.innerHTML = mineCells.map((cell, i) => {
      const shown = cell.revealed || showAll;
      const content = shown ? (cell.mine ? '✹' : cell.count ? String(cell.count) : '') : cell.flag ? '⚑' : '';
      const cls = ['mines-cell', shown ? 'is-revealed' : '', cell.mine && showAll ? 'is-mine' : '', cell.revealed && cell.mine ? 'is-hit' : '', cell.flag && !shown ? 'is-flagged' : '', cell.count && cell.revealed ? `mine-n${cell.count}` : ''].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-mine-cell="${i}" role="gridcell" aria-label="${shown ? (cell.mine ? 'Mina' : `Casilla revelada${cell.count ? `, ${cell.count} cercanas` : ''}`) : cell.flag ? 'Casilla marcada' : 'Casilla sin revelar'}" ${cell.revealed || mineOver ? 'disabled' : ''}>${content}</button>`;
    }).join('');
    stat('minesRevealed', `${mineRevealed} / ${mineSafe} SEGURAS`);
    stat('minesWins', fmt(read('vevoCasino-minesWins')));
    stat('minesBest', fmt(read('vevoCasino-minesBestReveals')));
  }
  function mineReveal(index) {
    if (!canPlay() || mineOver || mineCells[index].revealed || mineCells[index].flag) return;
    if (!mineRun) { mineRun = makeRun('mines'); mineRunCells = 0; mineBoardsThisRun = 0; mineWinsThisRun = 0; }
    if (!mineStarted) minePlace(index);
    const cell = mineCells[index];
    if (cell.mine) {
      cell.revealed = true; mineOver = true; mineBoardsThisRun++;
      mineFinish(false, true); mineRender(true);
      stat('minesStatus', '¡BOOM! Encontraste una mina.'); sound('bad'); return;
    }
    const stack = [index], seen = new Set(); let added = 0;
    while (stack.length) {
      const current = stack.pop();
      if (seen.has(current)) continue; seen.add(current);
      const currentCell = mineCells[current];
      if (!currentCell || currentCell.revealed || currentCell.flag || currentCell.mine) continue;
      currentCell.revealed = true; added++;
      if (currentCell.count === 0) mineNeighbors(current).forEach(n => { if (!seen.has(n)) stack.push(n); });
    }
    if (!added) return;
    mineRevealed += added; mineRunCells += added;
    const win = mineRevealed >= mineSafe;
    const score = mineRevealed * 10 + (win ? 250 : 0);
    const entitlement = Math.floor(mineRevealed / 5) * 2 + (win ? 30 : 0);
    syncRun(mineRun, {
      score,
      entitlement,
      totals: { 'vevoCasino-minesCells': mineRunCells },
      records: { 'vevoCasino-minesBestReveals': mineRevealed }
    });
    mission({ minesCells: added });
    stat('minesReward', `+${fmt(score)} puntos · progreso guardado`);
    stat('minesEarned', `+${fmt(entitlement)}`);
    if (win) {
      mineOver = true; mineBoardsThisRun++; mineWinsThisRun++;
      stat('minesStatus', '¡Campo despejado! No quedó ninguna casilla segura.');
      mineFinish(true, false); sound('win');
    } else {
      stat('minesStatus', `${Math.max(0, mineCount - mineFlagged)} minas sin marcar · seguí con cuidado.`);
      sound('tap');
    }
    mineRender(win);
  }
  function mineToggleFlag(index) {
    if (mineOver || mineCells[index].revealed) return;
    const cell = mineCells[index];
    cell.flag = !cell.flag; mineFlagged += cell.flag ? 1 : -1;
    stat('minesCounter', `${Math.max(0, mineCount - mineFlagged)} MINAS`);
    mineRender(); sound('tick');
  }
  function mineFinish(won, lost) {
    if (!mineRun) return;
    if (lost && mineStarted) mineBoardsThisRun = 1;
    const score = mineRevealed * 10 + (won ? 250 : 0);
    const entitlement = Math.floor(mineRevealed / 5) * 2 + (won ? 30 : 0);
    syncRun(mineRun, {
      score,
      entitlement,
      totals: {
        'vevoCasino-minesCells': mineRunCells,
        'vevoCasino-minesBoards': mineBoardsThisRun,
        'vevoCasino-minesWins': mineWinsThisRun
      },
      records: { 'vevoCasino-minesBestReveals': mineRevealed }
    });
    if (won || lost) mission({ minesBoards: 1, minesWins: won ? 1 : 0 });
    finishRun(mineRun, won || lost);
    mineRun = null;
    if (won) window.vevoGlobalRanking?.submitScore?.('mines', read('vevoCasino-minesWins'));
  }
  function initMines() {
    if (!$('minesBoard')) return;
    $('minesBoard').addEventListener('click', event => {
      const button = event.target.closest('[data-mine-cell]'); if (!button) return;
      const index = Number(button.dataset.mineCell);
      if (mineFlagMode) mineToggleFlag(index); else mineReveal(index);
    });
    $('minesNew').addEventListener('click', mineNewRun);
    $('minesFlag').addEventListener('click', () => {
      if (mineOver) return;
      mineFlagMode = !mineFlagMode;
      stat('minesFlag', mineFlagMode ? '⚑ MARCAR: SÍ' : '⚑ MARCAR: NO');
      $('minesFlag').setAttribute('aria-pressed', String(mineFlagMode));
      $('minesFlag').classList.toggle('primary', mineFlagMode);
    });
    mineCells = Array.from({ length: mineSize * mineSize }, () => ({ mine: false, count: 0, revealed: false, flag: false }));
    mineRender();
  }

  // ───────────────────────── FLAPPY BIRD ─────────────────────────
  const flappyCanvas = $('flappyCanvas'), flappyCtx = flappyCanvas?.getContext('2d');
  const FLAPPY_W = 480, FLAPPY_H = 520, FLAPPY_GROUND = 468;
  let flappyBird = { x: 118, y: 245, vy: 0, r: 15 };
  let flappyPipes = [], flappyRun = null, flappyRAF = 0, flappyLast = 0;
  let flappyRunning = false, flappyOver = false, flappyScore = 0, flappySessionEarned = 0;
  function flappyResetState() {
    flappyBird = { x: 118, y: 245, vy: 0, r: 15 };
    flappyPipes = [{ x: 540, gapY: 250, gap: 158, passed: false }];
    flappyScore = 0; flappySessionEarned = 0; flappyLast = 0;
  }
  function flappyPipe() {
    const gap = 154;
    const gapY = 140 + Math.random() * 205;
    const lastX = flappyPipes.length ? flappyPipes[flappyPipes.length - 1].x : FLAPPY_W;
    flappyPipes.push({ x: Math.max(FLAPPY_W + 20, lastX + 218), gapY, gap, passed: false });
  }
  function flappyDrawPipe(pipe) {
    const c = flappyCtx, pipeW = 68, topH = pipe.gapY - pipe.gap / 2, bottomY = pipe.gapY + pipe.gap / 2;
    const gradient = c.createLinearGradient(pipe.x, 0, pipe.x + pipeW, 0);
    gradient.addColorStop(0, '#247d3f'); gradient.addColorStop(.45, '#61c957'); gradient.addColorStop(1, '#1f7138');
    c.fillStyle = gradient; c.strokeStyle = '#164e2a'; c.lineWidth = 4;
    c.fillRect(pipe.x, 0, pipeW, topH); c.strokeRect(pipe.x + 2, -2, pipeW - 4, topH + 2);
    c.fillRect(pipe.x - 5, topH - 25, pipeW + 10, 25); c.strokeRect(pipe.x - 5, topH - 25, pipeW + 10, 25);
    c.fillRect(pipe.x, bottomY, pipeW, FLAPPY_GROUND - bottomY); c.strokeRect(pipe.x + 2, bottomY, pipeW - 4, FLAPPY_GROUND - bottomY);
    c.fillRect(pipe.x - 5, bottomY, pipeW + 10, 25); c.strokeRect(pipe.x - 5, bottomY, pipeW + 10, 25);
  }
  function flappyDraw() {
    if (!flappyCtx) return;
    const c = flappyCtx;
    c.clearRect(0, 0, FLAPPY_W, FLAPPY_H);
    const sky = c.createLinearGradient(0, 0, 0, FLAPPY_GROUND);
    sky.addColorStop(0, '#72c8e8'); sky.addColorStop(1, '#d6f1e8'); c.fillStyle = sky; c.fillRect(0, 0, FLAPPY_W, FLAPPY_GROUND);
    c.fillStyle = '#fff8d7';
    [[70,85,25],[210,142,18],[370,70,28],[420,210,17]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.arc(x+r*.8,y+5,r*.8,0,Math.PI*2);c.arc(x-r*.75,y+8,r*.7,0,Math.PI*2);c.fill()});
    c.fillStyle = '#9acb84';
    for (let i=0;i<6;i++){const x=i*100-((flappyScore*7)%100);c.beginPath();c.arc(x+25,FLAPPY_GROUND-8,35,Math.PI,Math.PI*2);c.fill()}
    flappyPipes.forEach(flappyDrawPipe);
    c.fillStyle = '#6b4d32'; c.fillRect(0, FLAPPY_GROUND, FLAPPY_W, FLAPPY_H-FLAPPY_GROUND);
    c.fillStyle = '#84cc53'; c.fillRect(0, FLAPPY_GROUND, FLAPPY_W, 12);
    for(let x=-(flappyScore*7%28);x<FLAPPY_W;x+=28){c.fillStyle='#d7ee9b';c.fillRect(x,FLAPPY_GROUND+12,14,4)}
    // Pájaro original: cuerpo dorado, ala, pico y ojo.
    c.save(); c.translate(flappyBird.x, flappyBird.y); c.rotate(Math.max(-.45,Math.min(.72,flappyBird.vy/600)));
    c.fillStyle='rgba(0,0,0,.16)';c.beginPath();c.ellipse(0,17,17,5,0,0,Math.PI*2);c.fill();
    c.fillStyle='#ffd34f';c.strokeStyle='#a86b2a';c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,17,14,0,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle='#f5ae37';c.beginPath();c.ellipse(-5,4,8,6,-.25,0,Math.PI*2);c.fill();
    c.fillStyle='#f18a31';c.beginPath();c.moveTo(13,-2);c.lineTo(27,2);c.lineTo(13,6);c.closePath();c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(6,-7,5,0,Math.PI*2);c.fill();c.fillStyle='#19202b';c.beginPath();c.arc(8,-7,2,0,Math.PI*2);c.fill();
    c.restore();
    c.textAlign='center';c.font='900 34px system-ui';c.lineWidth=5;c.strokeStyle='#19334a';c.strokeText(String(flappyScore),FLAPPY_W/2,52);c.fillStyle='#fff';c.fillText(String(flappyScore),FLAPPY_W/2,52);
    if(!flappyRunning){
      c.fillStyle='rgba(10,22,38,.64)';c.fillRect(0,0,FLAPPY_W,FLAPPY_GROUND);
      c.textAlign='center';c.fillStyle='#fff';c.font='900 29px system-ui';c.fillText(flappyOver?'¡VUELO TERMINADO!':'FLAPPY BIRD VEVO',FLAPPY_W/2,205);
      c.font='600 15px system-ui';c.fillStyle='#e9f5ff';c.fillText(flappyOver?`Superaste ${flappyScore} tuberías`:'Tocá empezar y mantenete en el aire',FLAPPY_W/2,237);
      c.font='700 12px system-ui';c.fillStyle='#ffe09a';c.fillText('TOCÁ · CLIC · ESPACIO',FLAPPY_W/2,268);
    }
  }
  function flappyPassPipe() {
    flappyScore++;
    const score = flappyScore * 100, reward = flappyScore * 2;
    syncRun(flappyRun, {
      score, entitlement: reward,
      totals: { 'vevoCasino-flappyPipes': flappyScore },
      records: { 'vevoCasino-flappyBest': flappyScore }
    });
    mission({ flappyPipes: 1 });
    stat('flappyScore', fmt(flappyScore));
    stat('flappyBest', fmt(Math.max(read('vevoCasino-flappyBest'), flappyScore)));
    stat('flappyReward', `+${fmt(score)} puntos · +${fmt(reward)} fichas`);
    stat('flappyEarned', `+${fmt(reward)}`);
    sound('coin');
  }
  function flappyGameOver() {
    if (!flappyRunning) return;
    flappyRunning = false; flappyOver = true;
    if (flappyRAF) cancelAnimationFrame(flappyRAF); flappyRAF = 0;
    if (flappyRun) {
      syncRun(flappyRun, {
        score: flappyScore * 100, entitlement: flappyScore * 2,
        totals: { 'vevoCasino-flappyRuns': 1, 'vevoCasino-flappyPipes': flappyScore },
        records: { 'vevoCasino-flappyBest': flappyScore }
      });
      finishRun(flappyRun, true); flappyRun = null;
      window.vevoGlobalRanking?.submitScore?.('flappy', flappyScore);
    }
    mission({ flappyRuns: 1 });
    stat('flappyBest', fmt(read('vevoCasino-flappyBest')));
    stat('flappyMsg', `¡Fin del vuelo! Superaste ${flappyScore} tuberías. Intentá superar tu récord.`);
    stat('flappyStart', 'VOLVER A INTENTAR');
    flappyDraw(); sound('bad');
  }
  function flappyUpdate(dt) {
    flappyBird.vy += 980 * dt; flappyBird.y += flappyBird.vy * dt;
    for (const pipe of flappyPipes) pipe.x -= 188 * dt;
    while (flappyPipes.length && flappyPipes[0].x < -90) flappyPipes.shift();
    if (!flappyPipes.length || flappyPipes[flappyPipes.length-1].x < FLAPPY_W-205) flappyPipe();
    for (const pipe of flappyPipes) {
      const pipeW=68, top=pipe.gapY-pipe.gap/2, bottom=pipe.gapY+pipe.gap/2;
      if (!pipe.passed && pipe.x+pipeW < flappyBird.x) { pipe.passed=true; flappyPassPipe(); }
      const overlapX = flappyBird.x+flappyBird.r > pipe.x && flappyBird.x-flappyBird.r < pipe.x+pipeW;
      if (overlapX && (flappyBird.y-flappyBird.r < top || flappyBird.y+flappyBird.r > bottom)) return flappyGameOver();
    }
    if (flappyBird.y-flappyBird.r < 0 || flappyBird.y+flappyBird.r > FLAPPY_GROUND) flappyGameOver();
  }
  function flappyLoop(now) {
    if (!flappyRunning || !flappyCanvas) return;
    if (!$('room-flappy')?.classList.contains('active') || window.__thezArcadePaused?.('flappy')) { flappyRAF=0; return; }
    const dt=Math.min(.04,Math.max(0,(now-(flappyLast||now))/1000));flappyLast=now;
    flappyUpdate(dt);flappyDraw();
    if(flappyRunning)flappyRAF=requestAnimationFrame(flappyLoop);
  }
  function flappyKick(){if(!flappyRunning||flappyRAF||!$('room-flappy')?.classList.contains('active')||window.__thezArcadePaused?.('flappy'))return;flappyLast=0;flappyRAF=requestAnimationFrame(flappyLoop)}
  function flappyStart(){
    if(!canPlay())return;
    if(flappyRAF)cancelAnimationFrame(flappyRAF);
    if(flappyRun)finishRun(flappyRun,false);
    flappyRun=makeRun('flappy');flappyResetState();flappyRunning=true;flappyOver=false;
    stat('flappyScore','0');stat('flappyBest',fmt(read('vevoCasino-flappyBest')));stat('flappyReward','Cada tubería superada suma puntos y fichas.');stat('flappyEarned','+0');
    stat('flappyMsg','¡En vuelo! Aleteá para pasar entre las tuberías.');stat('flappyStart','REINICIAR VUELO');
    sound('start');flappyDraw();flappyKick();
  }
  function flappyFlap(){if(!flappyRunning)return;flappyBird.vy=-365;sound('tap');flappyDraw()}
  function initFlappy(){
    if(!flappyCanvas||!flappyCtx)return;
    flappyResetState();flappyDraw();stat('flappyBest',fmt(read('vevoCasino-flappyBest')));
    $('flappyStart')?.addEventListener('click',flappyStart);
    flappyCanvas.addEventListener('pointerdown',event=>{event.preventDefault();if(!flappyRunning){flappyStart();flappyFlap()}else flappyFlap()});
    document.addEventListener('keydown',event=>{
      if(!$('room-flappy')?.classList.contains('active')||window.__thezArcadePaused?.('flappy'))return;
      if(event.code==='Space'||event.key==='ArrowUp'){event.preventDefault();if(!flappyRunning)flappyStart();flappyFlap()}
    });
    window.addEventListener('vevo:arcade-resume',event=>{if(event.detail?.tab==='flappy')flappyKick()});
    window.addEventListener('vevo:arcade-pause',event=>{if(event.detail?.tab==='flappy'&&flappyRAF){cancelAnimationFrame(flappyRAF);flappyRAF=0}});
    window.addEventListener('blur',()=>{if(flappyRAF){cancelAnimationFrame(flappyRAF);flappyRAF=0}});
  }

  // ───────────────────────── CROSSY ROAD · CHICKEN ROAD ─────────────────────────
  const crossCanvas = $('crossyCanvas'), crossCtx = crossCanvas?.getContext('2d');
  const CROSS_W=960,CROSS_H=400,CROSS_SIDEWALK=150,CROSS_LANE_W=162,CROSS_LANES=5;
  const crossRowsY=[62,131,200,269,338],crossCarColors=['#d83d42','#238bc2','#e2aa37','#8d5ac7','#e9e7dc','#27a17a'];
  const crossDifficultySpeed={easy:.75,medium:1,hard:1.24,hardcore:1.42};
  const CROSS_CHICKEN_HALF_W=17,CROSS_CHICKEN_HALF_H=17;
  let crossLanes=new Map(),crossSeed=1,crossPlayer={lane:-1,row:2},crossMax=0,crossRun=null,crossActive=false,crossOver=false,crossRAF=0,crossLast=0,crossTouch=null,crossDifficulty='easy';
  function crossRandom(seed){let x=Math.sin(seed*127.1+crossSeed*311.7)*43758.5453;return x-Math.floor(x)}
  function crossLane(index){
    if(crossLanes.has(index))return crossLanes.get(index);
    // Primer tramo amable: cinco carriles con un solo vehículo lento y una isla segura.
    const safe=index>=5&&index%8===5;
    const lane={index,safe,cars:[]};
    if(!safe){
      const tier=Math.floor(index/5);
      const direction=index%2===0?1:-1;
      const ramp=1+Math.min(.88,tier*.14);
      const speedBase=38+Math.min(index,28)*2;
      let count=index<5?1:2;
      if(crossDifficulty==='easy'&&tier<2)count=1;
      if((crossDifficulty==='hard'||crossDifficulty==='hardcore')&&tier>=4)count=3;
      if(crossDifficulty==='hardcore'&&tier>=3)count=3;
      const starts=count===1?[index%2===0?68:332]:count===2?[66,334]:[48,200,352];
      for(let i=0;i<count;i++){
        const truck=index>=10&&crossRandom(index*9+i*7)>(crossDifficulty==='easy'?.84:.68);
        const h=truck?116:84,w=truck?76:62;
        const variation=.9+crossRandom(index*23+i*13)*.2;
        const speed=speedBase*crossDifficultySpeed[crossDifficulty]*ramp*variation*direction;
        lane.cars.push({y:starts[i]+crossRandom(index*4+i)*8,speed,h,w,color:crossCarColors[Math.floor(crossRandom(index*13+i*11)*crossCarColors.length)],truck});
      }
    }
    crossLanes.set(index,lane);return lane;
  }
  function crossRoundRect(ctx,x,y,w,h,r){const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,y);ctx.arcTo(x+w,y,x+w,y+h,rr);ctx.arcTo(x+w,y+h,x,y+h,rr);ctx.arcTo(x,y+h,x,y,rr);ctx.arcTo(x,y,x+w,y,rr);ctx.closePath()}
  function crossDrawCar(car,x){
    const c=crossCtx,w=car.w,h=car.h,y=car.y;
    c.fillStyle='rgba(0,0,0,.28)';crossRoundRect(c,x-w/2+4,y-h/2+6,w,h,13);c.fill();
    c.fillStyle=car.color;crossRoundRect(c,x-w/2,y-h/2,w,h,13);c.fill();
    c.strokeStyle='rgba(20,25,32,.8)';c.lineWidth=3;crossRoundRect(c,x-w/2,y-h/2,w,h,13);c.stroke();
    c.fillStyle=car.truck?'#b9d2df':'#bce5ed';crossRoundRect(c,x-w*.34,y-h*.25,w*.68,h*.32,7);c.fill();
    c.fillStyle='#293442';c.fillRect(x-w/2-3,y-h*.31,7,19);c.fillRect(x+w/2-4,y-h*.31,7,19);c.fillRect(x-w/2-3,y+h*.18,7,19);c.fillRect(x+w/2-4,y+h*.18,7,19);
    c.fillStyle='#fff4c5';c.fillRect(x-w*.34,y-h/2+5,12,5);c.fillRect(x+w*.16,y-h/2+5,12,5);
    c.fillStyle='#b72f35';c.fillRect(x-w*.3,y+h/2-9,12,5);c.fillRect(x+w*.12,y+h/2-9,12,5);
    if(car.truck){c.strokeStyle='#d6e1e8';c.lineWidth=4;c.beginPath();c.moveTo(x,y-h*.44);c.lineTo(x,y+h*.44);c.stroke()}
  }
  function crossDraw(){
    if(!crossCtx)return;const c=crossCtx;c.clearRect(0,0,CROSS_W,CROSS_H);
    // Vereda izquierda con baldosas, césped y árboles.
    c.fillStyle='#bfc1bd';c.fillRect(0,0,CROSS_SIDEWALK,CROSS_H);
    c.fillStyle='#d6d4cb';for(let y=0;y<CROSS_H;y+=48){c.fillRect(18,y,112,2);for(let x=18;x<132;x+=38)c.fillRect(x,y,2,48)}
    c.fillStyle='#507b39';c.fillRect(0,0,16,CROSS_H);c.fillStyle='#6f9f4b';for(let y=24;y<CROSS_H;y+=92){c.beginPath();c.arc(7,y,27,0,Math.PI*2);c.fill()}
    c.fillStyle='#7a7b7b';c.fillRect(CROSS_SIDEWALK-5,0,5,CROSS_H);
    // Carretera y divisiones de carriles verticales como en la referencia.
    c.fillStyle='#666869';c.fillRect(CROSS_SIDEWALK,0,CROSS_W-CROSS_SIDEWALK,CROSS_H);
    c.fillStyle='rgba(255,255,255,.055)';for(let x=CROSS_SIDEWALK;x<CROSS_W;x+=CROSS_LANE_W)c.fillRect(x,0,2,CROSS_H);
    const camStart=Math.max(0,crossPlayer.lane-3);
    for(let screen=0;screen<CROSS_LANES;screen++){
      const world=camStart+screen,x=CROSS_SIDEWALK+screen*CROSS_LANE_W,lane=crossLane(world);
      if(world%2===0){c.fillStyle='rgba(255,255,255,.018)';c.fillRect(x,0,CROSS_LANE_W,CROSS_H)}
      c.strokeStyle='rgba(255,255,255,.72)';c.lineWidth=3;c.setLineDash([22,26]);c.beginPath();c.moveTo(x+CROSS_LANE_W,0);c.lineTo(x+CROSS_LANE_W,CROSS_H);c.stroke();c.setLineDash([]);
      // Medallón de progreso dentro de cada carril.
      c.fillStyle='rgba(25,29,32,.48)';c.beginPath();c.arc(x+CROSS_LANE_W/2,275,42,0,Math.PI*2);c.fill();
      c.strokeStyle='rgba(210,218,220,.35)';c.lineWidth=3;c.beginPath();c.arc(x+CROSS_LANE_W/2,275,36,0,Math.PI*2);c.stroke();
      c.fillStyle='#dfe3e4';c.font='900 20px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(`${(1+world*.025).toFixed(2)}x`,x+CROSS_LANE_W/2,275);
      if(lane.safe){c.fillStyle='rgba(103,171,82,.85)';c.fillRect(x,0,CROSS_LANE_W,CROSS_H);c.fillStyle='#e4f3b8';c.font='700 13px system-ui';c.fillText('ISLA SEGURA',x+CROSS_LANE_W/2,28)}
      else lane.cars.forEach(car=>crossDrawCar(car,x+CROSS_LANE_W/2));
    }
    // El pollo se desplaza de izquierda a derecha y puede esquivar hacia arriba o abajo.
    const px=crossPlayer.lane<0?76:CROSS_SIDEWALK+(crossPlayer.lane-camStart+.5)*CROSS_LANE_W,py=crossRowsY[crossPlayer.row];
    c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(px,py+22,29,9,0,0,Math.PI*2);c.fill();
    c.font='58px "Apple Color Emoji","Segoe UI Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('🐔',px,py);
    c.fillStyle='rgba(18,22,26,.78)';crossRoundRect(c,14,12,158,34,9);c.fill();c.fillStyle='#fff';c.font='800 14px system-ui';c.textAlign='left';c.fillText(`CARRILES ${crossMax}`,26,34);
    if(!crossActive||crossOver){c.fillStyle='rgba(8,12,18,.55)';c.fillRect(CROSS_SIDEWALK,0,CROSS_W-CROSS_SIDEWALK,CROSS_H);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='900 30px system-ui';c.fillText(crossOver?'¡FIN DEL CRUCE!':'CHICKEN ROAD',CROSS_SIDEWALK+(CROSS_W-CROSS_SIDEWALK)/2,CROSS_H/2-18);c.font='600 15px system-ui';c.fillStyle='#e7edf1';c.fillText(crossOver?`Cruzaste ${crossMax} carriles`:'Presioná JUGAR para empezar',CROSS_SIDEWALK+(CROSS_W-CROSS_SIDEWALK)/2,CROSS_H/2+20)}
  }
  function crossHasCollision(){
    if(crossPlayer.lane<0)return false;
    const pxLane=crossPlayer.lane,py=crossRowsY[crossPlayer.row];
    // Rectángulos AABB: comprueba ancho Y largo del vehículo, y el carril real del pollo.
    // El pequeño margen interior evita colisiones visuales demasiado estrictas en los bordes.
    for(let laneIndex=Math.max(0,pxLane-1);laneIndex<=pxLane+1;laneIndex++){
      const lane=crossLane(laneIndex);if(lane.safe)continue;
      const dx=Math.abs(laneIndex-pxLane)*CROSS_LANE_W;
      for(const car of lane.cars){
        const halfCarW=Math.max(0,car.w/2-4),halfCarH=Math.max(0,car.h/2-6);
        if(dx < halfCarW+CROSS_CHICKEN_HALF_W && Math.abs(car.y-py) < halfCarH+CROSS_CHICKEN_HALF_H)return true;
      }
    }
    return false;
  }
  function crossUpdate(dt){
    const camStart=Math.max(0,crossPlayer.lane-3);
    for(const oldLane of crossLanes.keys())if(oldLane<camStart-2)crossLanes.delete(oldLane);
    for(let world=camStart;world<camStart+CROSS_LANES+3;world++){
      const lane=crossLane(world);if(lane.safe)continue;
      lane.cars.forEach(car=>{
        car.y+=car.speed*dt;
        if(car.speed>0&&car.y>CROSS_H+car.h/2)car.y=-car.h/2;
        if(car.speed<0&&car.y< -car.h/2)car.y=CROSS_H+car.h/2;
      });
    }
    if(crossHasCollision())crossGameOver();
  }
  function crossLoop(now){
    if(!crossActive||crossOver||!crossCanvas)return;
    if(!$('room-crossy')?.classList.contains('active')||window.__thezArcadePaused?.('crossy')){crossRAF=0;return}
    const dt=Math.min(.04,Math.max(0,(now-(crossLast||now))/1000));crossLast=now;crossUpdate(dt);crossDraw();
    if(crossActive&&!crossOver)crossRAF=requestAnimationFrame(crossLoop);
  }
  function crossKick(){if(!crossActive||crossOver||crossRAF||!$('room-crossy')?.classList.contains('active')||window.__thezArcadePaused?.('crossy'))return;crossLast=0;crossRAF=requestAnimationFrame(crossLoop)}
  function crossRecordProgress(){
    if(crossPlayer.lane+1<=crossMax)return;
    const delta=crossPlayer.lane+1-crossMax;crossMax=crossPlayer.lane+1;
    syncRun(crossRun,{score:crossMax*10,entitlement:Math.floor(crossMax/4)*3,totals:{'vevoCasino-crossyLanes':crossMax},records:{'vevoCasino-crossyBest':crossMax}});
    mission({crossyLanes:delta});stat('crossyScore',fmt(crossMax));stat('crossyBest',fmt(Math.max(read('vevoCasino-crossyBest'),crossMax)));stat('crossyBestTop',fmt(Math.max(read('vevoCasino-crossyBest'),crossMax)));
    stat('crossyReward',`+${fmt(crossMax*10)} puntos · ${fmt(Math.floor(crossMax/4)*3)} fichas`);stat('crossyEarned',`+${fmt(Math.floor(crossMax/4)*3)}`);sound('tick');
  }
  function crossMove(direction){
    if(!crossActive||crossOver)return;
    if(direction==='right')crossPlayer.lane++;
    if(direction==='left')crossPlayer.lane=Math.max(-1,crossPlayer.lane-1);
    if(direction==='up')crossPlayer.row=Math.max(0,crossPlayer.row-1);
    if(direction==='down')crossPlayer.row=Math.min(crossRowsY.length-1,crossPlayer.row+1);
    if(crossPlayer.lane>=0)crossLane(crossPlayer.lane);
    // Primero se resuelve la colisión; un movimiento fatal no cuenta como carril superado.
    if(crossHasCollision()){crossGameOver();return}
    if(crossPlayer.lane>=0)crossRecordProgress();
    stat('crossyStatusBadge',`NIVEL ${Math.floor(crossMax/5)+1} · ${crossDifficulty.toUpperCase()}`);
    sound('tap');crossDraw();crossKick();
  }
  function crossGameOver(){
    if(!crossActive||crossOver)return;crossOver=true;crossActive=false;
    if(crossRAF)cancelAnimationFrame(crossRAF);crossRAF=0;
    syncRun(crossRun,{score:crossMax*10,entitlement:Math.floor(crossMax/4)*3,totals:{'vevoCasino-crossyRuns':1},records:{'vevoCasino-crossyBest':crossMax}});
    finishRun(crossRun,true);crossRun=null;
    window.vevoGlobalRanking?.submitScore?.('crossy',crossMax);
    stat('crossyBest',fmt(read('vevoCasino-crossyBest')));stat('crossyBestTop',fmt(read('vevoCasino-crossyBest')));stat('crossyStatusBadge','CRUCE TERMINADO');stat('crossyMsg',`¡Fin del cruce! Atravesaste ${crossMax} carriles. Elegí otra dificultad o volvé a intentarlo.`);stat('crossyStart','VOLVER A JUGAR');crossDraw();sound('bad');
  }
  function crossSetDifficulty(value){
    if(crossActive)return; if(!crossDifficultySpeed[value])return;crossDifficulty=value;
    document.querySelectorAll('[data-crossy-difficulty]').forEach(button=>{const selected=button.dataset.crossyDifficulty===value;button.setAttribute('aria-pressed',String(selected));button.classList.toggle('is-selected',selected)});
    crossLanes.clear();for(let i=0;i<8;i++)crossLane(i);crossDraw();
  }
  function crossStart(){
    if(!canPlay())return;
    if(crossRun)finishRun(crossRun,false);if(crossRAF)cancelAnimationFrame(crossRAF);
    crossRun=makeRun('crossy');crossLanes=new Map();crossSeed=Math.floor(Math.random()*100000)+1;crossPlayer={lane:-1,row:2};crossMax=0;crossActive=true;crossOver=false;crossLast=0;
    for(let i=0;i<10;i++)crossLane(i);
    stat('crossyScore','0');stat('crossyBest',fmt(read('vevoCasino-crossyBest')));stat('crossyBestTop',fmt(read('vevoCasino-crossyBest')));stat('crossyReward','Cada carril cruzado suma puntos y fichas.');stat('crossyEarned','+0');stat('crossyMsg','¡En marcha! El tránsito arranca lento y acelera a medida que avanzás.');stat('crossyStatusBadge',`NIVEL 1 · ${crossDifficulty.toUpperCase()}`);stat('crossyStart','REINICIAR');
    sound('start');crossDraw();crossKick();
  }
  function initCrossy(){
    if(!crossCanvas||!crossCtx)return;
    $('crossyStart')?.addEventListener('click',crossStart);
    document.querySelectorAll('[data-crossy-dir]').forEach(button=>button.addEventListener('click',()=>crossMove(button.dataset.crossyDir)));
    document.querySelectorAll('[data-crossy-difficulty]').forEach(button=>button.addEventListener('click',()=>crossSetDifficulty(button.dataset.crossyDifficulty)));
    crossCanvas.addEventListener('pointerdown',event=>{crossTouch={x:event.clientX,y:event.clientY};crossCanvas.setPointerCapture?.(event.pointerId)});
    crossCanvas.addEventListener('pointerup',event=>{if(!crossTouch)return;const dx=event.clientX-crossTouch.x,dy=event.clientY-crossTouch.y;crossTouch=null;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;if(Math.abs(dx)>Math.abs(dy))crossMove(dx>0?'right':'left');else crossMove(dy<0?'up':'down')});
    document.addEventListener('keydown',event=>{
      if(!$('room-crossy')?.classList.contains('active')||!crossActive||window.__thezArcadePaused?.('crossy'))return;
      const directions={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};const direction=directions[event.key];if(direction){event.preventDefault();crossMove(direction)}
    });
    window.addEventListener('vevo:arcade-resume',event=>{if(event.detail?.tab==='crossy')crossKick()});
    window.addEventListener('vevo:arcade-pause',event=>{if(event.detail?.tab==='crossy'&&crossRAF){cancelAnimationFrame(crossRAF);crossRAF=0}});
    window.addEventListener('blur',()=>{if(crossRAF){cancelAnimationFrame(crossRAF);crossRAF=0}});
    crossSetDifficulty('easy');stat('crossyBest',fmt(read('vevoCasino-crossyBest')));stat('crossyBestTop',fmt(read('vevoCasino-crossyBest')));crossDraw();
  }

  function boot() {
    initBlackjack();
    initMines();
    initFlappy();
    initCrossy();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
