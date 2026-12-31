const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
let toastTimer = null;
function showToast(msg) {
  const el = $('#vevoToast');
  if (!el || !msg) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

(() => {
  const splash = $('#introSplash');
  const skipBtn = $('#introSkipBtn');
  if (!splash) return;
  const dismissIntro = () => {
    splash.classList.add('hide');
    setTimeout(() => { splash.style.display = 'none'; }, 750);
  };
  if (skipBtn) skipBtn.onclick = dismissIntro;
  splash.addEventListener('click', e => {
    if (e.target === splash) dismissIntro();
  });
  setTimeout(dismissIntro, 1950);
})();

/* --- MENÚ MÓVIL --- */
$('#menuBtn').onclick = () => $('#navlinks').classList.toggle('show');
$$('#navlinks a').forEach(a => a.onclick = () => $('#navlinks').classList.remove('show'));

/* --- MODO CLARO / OSCURO --- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.vevoTheme = theme;
  const isLight = theme === 'light';
  const tIcon = $('#themeIcon');
  if (tIcon) {
    if (tIcon.tagName === 'IMG') {
      tIcon.src = isLight ? 'assets/icons/moon.svg' : 'assets/icons/sun.svg';
    } else {
      tIcon.textContent = isLight ? '🌙' : '☀️';
    }
  }
  $('#themeText').textContent = isLight ? 'OSCURO' : 'CLARO';
}
applyTheme(localStorage.vevoTheme || 'dark');
$('#themeToggle').onclick = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
/* --- AUDIO (EFECTOS DE SONIDO + TU MÚSICA PERSONALIZADA) --- */
const CUSTOM_MUSIC_URL = ""; // Ej: "assets/mi-cancion.mp3" o "https://tusitio.com/tema.mp3"
const CUSTOM_MUSIC_VOLUME = 0.25; // Volumen entre 0.0 (silencio) y 1.0 (máximo)

const bgMusicEl = $('#bgMusic');
if (bgMusicEl) {
  if (CUSTOM_MUSIC_URL.trim()) bgMusicEl.src = CUSTOM_MUSIC_URL.trim();
  const savedMusicVolume = localStorage.getItem('vevoMusicVolume');
  const initialMusicVolume = savedMusicVolume === null
    ? CUSTOM_MUSIC_VOLUME
    : Math.max(0, Math.min(100, Number(savedMusicVolume) || 0)) / 100;
  bgMusicEl.volume = Math.max(0, Math.min(1, initialMusicVolume));
  bgMusicEl.muted = initialMusicVolume === 0;
}

/* --- CONTROL DE VOLUMEN INTEGRADO EN EL HEADER --- */
(() => {
  const slider = $('#vevoVolumeSlider');
  const value = $('#vevoVolumeValue');
  const trigger = $('#volumePanelToggle');
  const panel = $('#volumePanel');
  if (!bgMusicEl || !slider || !value || !trigger || !panel) return;

  const stored = localStorage.getItem('vevoMusicVolume');
  let volume = stored === null
    ? Math.round(CUSTOM_MUSIC_VOLUME * 100)
    : Math.max(0, Math.min(100, Number(stored) || 0));

  const renderVolume = () => {
    slider.value = String(volume);
    value.value = `${volume}%`;
    value.textContent = `${volume}%`;
    slider.style.setProperty('--volume-progress', `${volume}%`);
  };
  const setVolume = next => {
    volume = Math.max(0, Math.min(100, Number(next) || 0));
    bgMusicEl.volume = volume / 100;
    bgMusicEl.muted = volume === 0;
    localStorage.setItem('vevoMusicVolume', String(volume));
    renderVolume();
  };

  renderVolume();
  slider.addEventListener('input', () => setVolume(slider.value));
  trigger.addEventListener('click', () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    trigger.setAttribute('aria-expanded', String(opening));
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !$('#volumeMenu').contains(event.target)) {
      panel.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      panel.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.focus();
    }
  });
})();

let audioCtx = null, musicOn = true;

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function playTone(freq, dur = 0.14, type = 'sine', vol = 0.025, delay = 0) {
  if (!audioCtx || !musicOn) return;
  const now = audioCtx.currentTime + delay;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(vol, now + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(now);
  o.stop(now + dur + 0.04);
}

function sfx(kind = 'tap') {
  if (!musicOn) return;
  ensureAudio();
  const map = {
    tap:  [[520, 0.06, 'sine', 0.018]],
    coin: [[587.33, 0.1, 'sine', 0.025], [880, 0.18, 'sine', 0.022, 0.07]],
    win:  [[523.25, 0.16, 'sine', 0.028], [659.25, 0.16, 'sine', 0.028, 0.11], [783.99, 0.28, 'sine', 0.03, 0.22]],
    bad:  [[261.63, 0.18, 'triangle', 0.02], [220.00, 0.26, 'triangle', 0.018, 0.12]],
    pop:  [[520, 0.09, 'sine', 0.022]],
    tick: [[920, 0.04, 'triangle', 0.018]],
    start:[[392.00, 0.1, 'triangle', 0.022], [523.25, 0.14, 'triangle', 0.024, 0.09]],
    merge:[[440, 0.09, 'sine', 0.024], [659.25, 0.14, 'triangle', 0.024, 0.06], [880, 0.18, 'sine', 0.02, 0.12]],
    flip: [[640, 0.07, 'sine', 0.02], [760, 0.07, 'sine', 0.018, 0.08], [900, 0.08, 'sine', 0.016, 0.16]],
    jackpot:[[523.25, 0.14, 'triangle', 0.032], [659.25, 0.14, 'triangle', 0.032, 0.1], [783.99, 0.16, 'triangle', 0.032, 0.2], [1046.5, 0.36, 'sine', 0.035, 0.31]],
    shoot: [[740, 0.045, 'square', 0.012], [520, 0.055, 'triangle', 0.008, 0.025]],
    explosion: [[180, 0.16, 'sawtooth', 0.026], [110, 0.22, 'triangle', 0.022, 0.045], [65, 0.19, 'sine', 0.018, 0.12]],
    powerup: [[660, 0.09, 'sine', 0.022], [880, 0.11, 'triangle', 0.024, 0.07], [1320, 0.16, 'sine', 0.02, 0.14]],
    bounce: [[310, 0.055, 'triangle', 0.015]],
    paddle: [[440, 0.07, 'triangle', 0.018], [620, 0.045, 'sine', 0.012, 0.025]]
  };
  (map[kind] || map.tap).forEach(args => playTone(...args));
}

// API compartida para los minijuegos cargados en módulos independientes.
window.vevoSfx = sfx;

function playBgMusic() {
  if (!musicOn || !bgMusicEl || !bgMusicEl.getAttribute('src')) return;
  bgMusicEl.play().catch(() => {});
}

function pauseBgMusic() {
  if (bgMusicEl) bgMusicEl.pause();
}

/* --- MONEDA VIRTUAL Y SCORE GLOBAL --- */
let coins = Number(localStorage.vevoCoins ?? 50);
let globalScore = Number(localStorage.vevoGlobalScore ?? 0);
var profileStore;
function setCoins(n) {
  const requested = Math.max(0, Math.round(Number(n) * 100) / 100);
  const delta = requested - coins;
  // Las membresías multiplican ganancias positivas, nunca costos ni canjes.
  const multiplier = delta > 0 ? Math.max(1, Number(window.vevoSupportStore?.getCoinMultiplier?.() || 1)) : 1;
  coins = Math.max(0, Math.round((coins + (delta > 0 ? delta * multiplier : delta)) * 100) / 100);
  localStorage.vevoCoins = coins;
  const setText = (sel, val) => {
    const el = $(sel);
    if (el) el.textContent = val;
  };
  setText('#walletCoins', coins);
  setText('#cardCoins', coins);
  setText('#betBalance', coins);
  setText('#shopCoins', coins);
  setText('#missionsCoinBalance', coins);
  setText('#profileCoinsCount', coins.toLocaleString('es-AR'));
}
function addScore(pts, completedGameId, options = {}) {
  pts = Number(pts) || 0;
  globalScore += pts;
  const activeRoom = [...document.querySelectorAll('[id^="room-"]')].find(el => el.offsetParent !== null && getComputedStyle(el).display !== 'none');
  if (options.liveRun && pts > 0) window.dispatchEvent(new CustomEvent('thez:game-progress', { detail: { id: completedGameId, score: pts } }));
  else if (Number(pts) > 0 || completedGameId) window.dispatchEvent(new CustomEvent('thez:game-complete', { detail: { id: completedGameId || activeRoom?.id || 'arcade-general', score: Number(pts) || 0, completedRun: Boolean(completedGameId) } }));
  localStorage.vevoGlobalScore = globalScore;
  // Sincroniza el puntaje acumulado en el ranking global anónimo (si está configurado).
  window.vevoGlobalRanking?.submitScore?.('overall', globalScore);
  const gs = $('#globalScore');
  if (gs) gs.textContent = globalScore;
  const arcadeScore = $('#arcadeGlobalScore');
  if (arcadeScore) arcadeScore.textContent = globalScore;
  if (profileStore && Array.isArray(profileStore.profiles) && profileStore.profiles.length && typeof syncActiveProfileProgress === 'function') {
    syncActiveProfileProgress(options.liveRun === true);
  }
}
setCoins(coins);
addScore(0);

/* --- EASTER EGG: 100 CLICS AL AVATAR --- */
(() => {
  const avatar = document.querySelector('.hero-avatar img');
  const avatarWrap = document.querySelector('.hero-avatar');
  if (!avatar || !avatarWrap) return;

  const TARGET_CLICKS = 100;
  const REWARD = 1000;
  const COUNT_KEY = 'vevoAvatarSecretClicks';
  const CLAIMED_KEY = 'vevoAvatarSecretClaimed';
  let clicks = Math.min(TARGET_CLICKS, Math.max(0, Number(localStorage.getItem(COUNT_KEY)) || 0));
  let claimed = localStorage.getItem(CLAIMED_KEY) === 'true';

  avatar.style.cursor = claimed ? 'default' : 'pointer';
  avatar.style.webkitTapHighlightColor = 'transparent';
  avatar.draggable = false;
  avatar.setAttribute('title', claimed ? 'Easter egg descubierto' : '¿Y si tocás acá...?');

  // El progreso permanece oculto: el contador arruinaba el easter egg.

  avatar.addEventListener('click', (event) => {
    if (claimed || clicks >= TARGET_CLICKS) return;
    event.preventDefault();

    clicks = Math.min(TARGET_CLICKS, clicks + 1);
    localStorage.setItem(COUNT_KEY, String(clicks));


    // Reacción visual + indicador flotante por cada toque.
    avatar.classList.remove('avatar-secret-tap');
    void avatar.offsetWidth;
    avatar.classList.add('avatar-secret-tap');
    setTimeout(() => avatar.classList.remove('avatar-secret-tap'), 190);

    const pop = document.createElement('span');
    pop.className = 'avatar-secret-pop';
    pop.textContent = '+1';
    pop.style.left = `${35 + Math.random() * 30}%`;
    pop.style.top = `${25 + Math.random() * 35}%`;
    avatarWrap.appendChild(pop);
    setTimeout(() => pop.remove(), 850);

    sfx('tick');

    if (clicks === TARGET_CLICKS) {
      claimed = true;
      localStorage.setItem(CLAIMED_KEY, 'true');
      setCoins(coins + REWARD);
      window.vevoGrantEasterEggCosmetics?.();
      window.dispatchEvent(new CustomEvent('thez:easter-egg-unlocked'));
      avatar.style.cursor = 'default';

      avatar.classList.add('avatar-secret-unlocked');
      sfx('jackpot');
      showToast('🏆 ¡LOGRO SECRETO DESBLOQUEADO: FANÁTICO DE THEZ! +1.000 FICHAS');
      if (typeof renderProfileUI === 'function') renderProfileUI();
    }
  });
})();



/* --- PERFILES SIN CUENTA, BANNER, FOTO Y TROFEOS --- */
const BANNER_PRESETS = {
  crimson: 'linear-gradient(120deg, #2b0d15, #14121a 55%, #3d1624)',
  gold: 'linear-gradient(120deg, #3b2b0d, #151318 55%, #5c4012)',
  emerald: 'linear-gradient(120deg, #0d2b22, #121518 55%, #174737)',
  midnight: 'linear-gradient(120deg, #161836, #0d0c12 55%, #2a183b)'
};

const TROPHIES = [
  { id: 'mate_pro', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-mate.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Matero Nocturno', desc: 'Sumá 90+ puntos en Atrapá el Mate.', reward: 120, check: p => (p.stats.catchBest || 0) >= 90 },
  { id: 'simon_mind', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-brain.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Memoria VEVO', desc: 'Alcanzá la ronda 12 en Simón VEVO.', reward: 160, check: p => (p.stats.simonBest || 0) >= 12 },
  { id: 'suika_chef', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Maestro Suika', desc: 'Llegá a 350+ puntos en Suika VEVO.', reward: 220, check: p => (p.stats.suikaBest || 0) >= 350 },
  { id: 'card_hunter', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cards.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Coleccionista', desc: 'Desbloqueá 15 o más cartas únicas.', reward: 240, check: p => (p.stats.uniqueCards || 0) >= 15 },
  { id: 'card_vault', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-vault.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Archivo VEVO', desc: 'Desbloqueá 35 o más cartas únicas.', reward: 450, check: p => (p.stats.uniqueCards || 0) >= 35 },
  { id: 'simon_master', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Reflejo After Dark', desc: 'Alcanzá la ronda 20 en Simón VEVO.', reward: 400, check: p => (p.stats.simonBest || 0) >= 20 },
  { id: 'suika_legend', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-melon.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Titán de la Fusión', desc: 'Llegá a 800+ puntos en Suika VEVO.', reward: 520, check: p => (p.stats.suikaBest || 0) >= 800 },
  { id: 'score_1k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cup.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Leyenda After Dark', desc: 'Alcanzá 3.500 de Score Global.', reward: 650, check: p => (p.stats.globalScore || 0) >= 3500 },
  { id: 'mate_titan', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-mate.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Termo Eterno', desc: 'Sumá 180+ puntos en Atrapá el Mate.', reward: 320, check: p => (p.stats.catchBest || 0) >= 180 },
  { id: 'mate_god', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-crown.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Señor del Mate', desc: 'Sumá 320+ puntos en Atrapá el Mate.', reward: 580, check: p => (p.stats.catchBest || 0) >= 320 },
  { id: 'simon_god', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Orquesta VEVO', desc: 'Alcanzá la ronda 30 en Simón VEVO.', reward: 700, check: p => (p.stats.simonBest || 0) >= 30 },
  { id: 'suika_god', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Rey de la Sandía', desc: 'Llegá a 1.500+ puntos en Suika VEVO.', reward: 900, check: p => (p.stats.suikaBest || 0) >= 1500 },
  { id: 'card_master', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-star.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Curador Supremo', desc: 'Desbloqueá 45 o más cartas únicas.', reward: 780, check: p => (p.stats.uniqueCards || 0) >= 45 },
  { id: 'card_full', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-galaxy.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Álbum Completo', desc: 'Desbloqueá las 50 cartas del archivo.', reward: 1200, check: p => (p.stats.uniqueCards || 0) >= 50 },
  { id: 'score_8k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-fire.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Inmortal del Club', desc: 'Alcanzá 8.000 de Score Global.', reward: 1100, check: p => (p.stats.globalScore || 0) >= 8000 },
  { id: 'score_15k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cup.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Fuera de Órbita', desc: 'Alcanzá 15.000 de Score Global.', reward: 1600, check: p => (p.stats.globalScore || 0) >= 15000 },
  { id: 'mate_legend', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-mate.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Caldera Infinita', desc: 'Sumá 500+ puntos en Atrapá el Mate.', reward: 950, check: p => (p.stats.catchBest || 0) >= 500 },
  { id: 'simon_legend', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Virtuoso del Beat', desc: 'Alcanzá la ronda 40 en Simón VEVO.', reward: 1050, check: p => (p.stats.simonBest || 0) >= 40 },
  { id: 'suika_mythic', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Cosmos Frutal', desc: 'Llegá a 2.500+ puntos en Suika VEVO.', reward: 1350, check: p => (p.stats.suikaBest || 0) >= 2500 },
  { id: 'card_vets', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cards.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Guardián del Lore', desc: 'Desbloqueá 25 o más cartas únicas.', reward: 340, check: p => (p.stats.uniqueCards || 0) >= 25 },
  { id: 'score_25k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-star.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Soberano Nocturno', desc: 'Alcanzá 25.000 de Score Global.', reward: 2200, check: p => (p.stats.globalScore || 0) >= 25000 },
  { id: 'score_40k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-crown.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Mito del After Dark', desc: 'Alcanzá 40.000 de Score Global.', reward: 3000, check: p => (p.stats.globalScore || 0) >= 40000 },
  { id: 'mate_astral', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-mate.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Mate Astral', desc: 'Sumá 750+ puntos en Atrapá el Mate.', reward: 1400, check: p => (p.stats.catchBest || 0) >= 750 },
  { id: 'simon_astral', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Sintetizador VEVO', desc: 'Alcanzá la ronda 50 en Simón VEVO.', reward: 1500, check: p => (p.stats.simonBest || 0) >= 50 },
  { id: 'suika_eternal', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-melon.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Cosecha Eterna', desc: 'Llegá a 4.000+ puntos en Suika VEVO.', reward: 1900, check: p => (p.stats.suikaBest || 0) >= 4000 },
  { id: 'card_epic_club', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-vault.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Círculo Épico', desc: 'Desbloqueá 40 o más cartas únicas.', reward: 600, check: p => (p.stats.uniqueCards || 0) >= 40 },
  { id: 'score_60k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-galaxy.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Eco de Medianoche', desc: 'Alcanzá 60.000 de Score Global.', reward: 3800, check: p => (p.stats.globalScore || 0) >= 60000 },
  { id: 'score_85k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cup.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Amanecer VEVO', desc: 'Alcanzá 85.000 de Score Global.', reward: 4800, check: p => (p.stats.globalScore || 0) >= 85000 },
  { id: 'mate_omega', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-crown.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Omega del Mate', desc: 'Sumá 1.100+ puntos en Atrapá el Mate.', reward: 2100, check: p => (p.stats.catchBest || 0) >= 1100 },
  { id: 'suika_omega', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Singularity Suika', desc: 'Llegá a 6.500+ puntos en Suika VEVO.', reward: 2600, check: p => (p.stats.suikaBest || 0) >= 6500 },
  { id: 'score_120k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-fire.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Deidad del Archivo', desc: 'Alcanzá 120.000 de Score Global.', reward: 6500, check: p => (p.stats.globalScore || 0) >= 120000 },
  { id: 'fanatico_thez', ico: '🕵️', name: 'Fanático de Thez', desc: 'Encontraste el secreto. Algunos hacen clic; vos no sabés cuándo parar.', reward: 0, hidden: true, check: () => localStorage.getItem('vevoAvatarSecretClaimed') === 'true' },
  { id: 'invaders-clear', ico: '🚀', name: 'Defensor de la órbita', desc: 'Destruí 20 invasores en una partida de Space Invaders.', reward: 0, check: () => { try { return JSON.parse(localStorage.getItem('thezExtraAchievements') || '[]').includes('invaders-clear'); } catch { return false; } } },
  { id: 'invaders-score', ico: '✦', name: 'Piloto de élite', desc: 'Conseguí 1.000 puntos en Space Invaders.', reward: 0, check: () => { try { return JSON.parse(localStorage.getItem('thezExtraAchievements') || '[]').includes('invaders-score'); } catch { return false; } } },
  { id: 'breakout-first', ico: '🧱', name: 'Primer impacto', desc: 'Destruí 10 bloques en Rompé Bloques VEVO.', reward: 100, check: p => (p.stats.breakoutBricks || 0) >= 10 },
  { id: 'breakout-score', ico: '🏓', name: 'Rompeparedes', desc: 'Conseguí 1.000 puntos en Rompé Bloques VEVO.', reward: 180, check: p => (p.stats.breakoutBest || 0) >= 1000 },
  { id: 'breakout-levels', ico: '🏆', name: 'Arquitecto del caos', desc: 'Superá 5 niveles en Rompé Bloques VEVO.', reward: 350, check: p => (p.stats.breakoutLevel || 0) >= 5 },
  { id: 'breakout-powerups', ico: '⚡', name: 'Coleccionista de energía', desc: 'Recolectá 10 mejoras en Rompé Bloques VEVO.', reward: 220, check: p => (p.stats.breakoutPowerups || 0) >= 10 },
  { id: "orbit-first", ico: "◉", name: "Rompeórbitas", desc: "Atravesá 10 escudos en total en Órbita VEVO.", reward: 100, check: p => (p.stats.orbitRings || 0) >= 10 },
  { id: "orbit-sectors", ico: "◎", name: "Núcleo libre", desc: "Superá 3 sectores en una expedición de Órbita VEVO.", reward: 200, check: p => (p.stats.orbitStages || 0) >= 3 },
  { id: "orbit-force", ico: "✦", name: "Reactor de plasma", desc: "Alcanzá Fuerza nivel 5 en Órbita VEVO.", reward: 300, check: p => (p.stats.orbitForce || 0) >= 5 },
  { id: "orbit-master", ico: "☄", name: "Singularidad VEVO", desc: "Superá 8 sectores en una expedición de Órbita VEVO.", reward: 650, check: p => (p.stats.orbitStages || 0) >= 8 },
  { id: "prisma-first", ico: "▦", name: "Luz prismática", desc: "Completá 5 filas en una partida de TETRIS.", reward: 100, check: p => (p.stats.prismaLines || 0) >= 5 },
  { id: "prisma-combo", ico: "◆", name: "Cadena de cristal", desc: "Eliminá 3 filas de una sola vez en TETRIS.", reward: 200, check: p => (p.stats.prismaMulti || 0) >= 3 },
  { id: "prisma-score", ico: "✧", name: "Mente geométrica", desc: "Conseguí 1.500 puntos en TETRIS.", reward: 350, check: p => (p.stats.prismaBest || 0) >= 1500 },
  { id: "prisma-master", ico: "♛", name: "Arquitecto TETRIS", desc: "Completá 30 filas en una partida de TETRIS.", reward: 650, check: p => (p.stats.prismaLines || 0) >= 30 },
  { id: "abyss-first", ico: "↧", name: "Al fondo del pozo", desc: "Atravesá 15 plataformas en total en Caída Abisal.", reward: 100, check: p => (p.stats.abyssFloors || 0) >= 15 },
  { id: "abyss-combo", ico: "⚡", name: "Caída meteórica", desc: "Atravesá 3 huecos seguidos en Caída Abisal.", reward: 180, check: p => (p.stats.abyssCombo || 0) >= 3 },
  { id: "abyss-sectors", ico: "◈", name: "Explorador del abismo", desc: "Superá 3 sectores en una partida de Caída Abisal.", reward: 350, check: p => (p.stats.abyssStages || 0) >= 3 },
  { id: "abyss-master", ico: "✷", name: "Horizonte infinito", desc: "Conseguí 2.500 puntos en Caída Abisal.", reward: 650, check: p => (p.stats.abyssBest || 0) >= 2500 },
  { id: "blackjack-first", ico: "🂡", name: "Primera veintiuna", desc: "Ganaste una mano de Black Jack.", reward: 100, check: () => Number(localStorage.getItem('vevoCasino-blackjackWins') || 0) >= 1 },
  { id: "blackjack-natural", ico: "♠", name: "As bajo la manga", desc: "Conseguí un blackjack natural con tus dos primeras cartas.", reward: 180, check: () => Number(localStorage.getItem('vevoCasino-blackjackNaturals') || 0) >= 1 },
  { id: "blackjack-streak", ico: "♛", name: "La mesa es tuya", desc: "Ganaste 5 manos seguidas de Black Jack.", reward: 320, check: () => Number(localStorage.getItem('vevoCasino-blackjackBestStreak') || 0) >= 5 },
  { id: "mines-first", ico: "💣", name: "Desactivador", desc: "Despejá un campo completo en Busca Minas.", reward: 120, check: () => Number(localStorage.getItem('vevoCasino-minesWins') || 0) >= 1 },
  { id: "mines-scout", ico: "🔎", name: "Ojo de detector", desc: "Revelá 100 casillas seguras en total.", reward: 180, check: () => Number(localStorage.getItem('vevoCasino-minesCells') || 0) >= 100 },
  { id: "mines-veteran", ico: "🧠", name: "Campo impecable", desc: "Despejá 5 campos completos en Busca Minas.", reward: 420, check: () => Number(localStorage.getItem('vevoCasino-minesWins') || 0) >= 5 },
  { id: "flappy-first", ico: "🐤", name: "Primer aleteo", desc: "Superá tu primera tubería en Flappy Bird VEVO.", reward: 100, check: () => Number(localStorage.getItem('vevoCasino-flappyBest') || 0) >= 1 },
  { id: "flappy-10", ico: "🪽", name: "Alas de acero", desc: "Superá 10 tuberías en una partida de Flappy Bird VEVO.", reward: 240, check: () => Number(localStorage.getItem('vevoCasino-flappyBest') || 0) >= 10 },
  { id: "flappy-25", ico: "🏆", name: "Dueño del cielo", desc: "Superá 25 tuberías en una partida de Flappy Bird VEVO.", reward: 450, check: () => Number(localStorage.getItem('vevoCasino-flappyBest') || 0) >= 25 },
  { id: "crossy-10", ico: "🐔", name: "Primer cruce", desc: "Cruzá 10 carriles en una partida de Crossy Road.", reward: 100, check: () => Number(localStorage.getItem('vevoCasino-crossyBest') || 0) >= 10 },
  { id: "crossy-30", ico: "🚦", name: "Entre el tránsito", desc: "Cruzá 30 carriles en una partida de Crossy Road.", reward: 250, check: () => Number(localStorage.getItem('vevoCasino-crossyBest') || 0) >= 30 },
  { id: "crossy-50", ico: "🏆", name: "Leyenda del asfalto", desc: "Cruzá 50 carriles en una partida de Crossy Road.", reward: 500, check: () => Number(localStorage.getItem('vevoCasino-crossyBest') || 0) >= 50 }
];

const PROFILE_STORE_KEY = 'vevoProfilesV1';
const CLAIMED_TROPHIES_KEY = 'vevoClaimedTrophiesV1';
const FAVORITE_CARD_KEY = 'vevoFavoriteCardV1';
const SHOP_THEZOS_KEY = 'vevoThezos';
const SHOP_HISTORY_KEY = 'vevoShopHistoryV1';
let thezos = Number(localStorage.getItem(SHOP_THEZOS_KEY) || 0);
let shopHistory = [];
try {
  shopHistory = JSON.parse(localStorage.getItem(SHOP_HISTORY_KEY) || '[]') || [];
  shopHistory = shopHistory.map(h => ({...h, expiresAt: Number(h.expiresAt) || Date.now()+86400000}));
} catch {
  shopHistory = [];
}
try { localStorage.setItem(SHOP_HISTORY_KEY, JSON.stringify(shopHistory)); } catch {}
const VEVO_SHOP_ITEMS = [
  { id: 'saludo_directo', ico: '🎙️', name: 'Elegir el próximo título del stream', price: 150, badge: 'COMUNIDAD', profileBadge: '', desc: 'Elegí el próximo título del stream.' },
  { id: 'rol_discord', ico: '🛡️', name: 'Rol Exclusivo Discord', price: 250, badge: 'CLUB', profileBadge: 'GUARDIÁN VEVO', desc: 'Rango especial dentro del servidor de Discord.' },
  { id: 'revisar_clip', ico: '🎬', name: 'Reacción a lo que Quieras', price: 350, badge: 'STREAM', profileBadge: 'DIRECTOR DE CLIPS', desc: 'Thez reacciona en directo a un video que elijas.' },
  { id: 'cofre_cartas', ico: '🃏', name: 'Bono x10 Tiradas Gacha', price: 400, badge: 'ARCADE', profileBadge: 'MAESTRO GACHA', desc: 'Recibí al instante +1600 fichas para hacer una Multi x10.' },
  { id: 'vip_twitch', ico: '💎', name: 'VIP en Twitch', price: 500, badge: 'DESTACADO', profileBadge: 'VIP TWITCH', desc: 'Obtené el emblema VIP en el canal de Twitch de ThezVEVO.' },
  { id: 'alerta_custom', ico: '🔊', name: 'Alerta Personalizada', price: 700, badge: 'AUDIO', profileBadge: 'DJ DEL STREAM', desc: 'Elegís una frase o sonido corto aprobado para sonar en los directos.' },
  { id: 'elegir_juego', ico: '🎮', name: 'Mod por 1 Día', price: 900, badge: 'STREAM', profileBadge: 'CURADOR GAMER', desc: 'Te volvés Mods durante 1 Día completo.' },
  { id: 'sub_twitch', ico: '⭐', name: 'Suscripción Twitch', price: 1600, badge: 'PREMIUM', profileBadge: 'SUB LEYENDA', desc: 'Canjeá una sub al canal para disfrutar emotes y sin anuncios.' }
];
let claimedTrophies = {};
try {
  claimedTrophies = JSON.parse(localStorage.getItem(CLAIMED_TROPHIES_KEY) || '{}') || {};
} catch {}
// V12: elimina del historial de logros las recompensas del minijuego de apuestas retirado.
let removedOldBetTrophies = false;
for (const trophyId of Object.keys(claimedTrophies)) {
  if (/^(roulette|bet|coinflip|highlow)[_-]/i.test(trophyId)) {
    delete claimedTrophies[trophyId];
    removedOldBetTrophies = true;
  }
}
if (removedOldBetTrophies) {
  try { localStorage.setItem(CLAIMED_TROPHIES_KEY, JSON.stringify(claimedTrophies)); } catch {}
}
let favoriteCardId = localStorage.getItem(FAVORITE_CARD_KEY) || '';
let isEditingProfile = localStorage.getItem('vevoProfileSaved') !== '1';
let profileViewTab = 'main';
let trophiesPage = 0;
const TROPHIES_PER_PAGE = 6;

const CARDS_DATA = [
  { id: 'c01', name: 'Thez After', rarity: 'common', stars: 3, img: 'assets/cards/c01.png', desc: 'La pose clásica de medianoche cuando arranca el stream.', sell: 12 },
  { id: 'c02', name: 'Mate de Medianoche', rarity: 'common', stars: 3, img: 'assets/cards/c02.png', desc: 'Combustible oficial para aguantar hasta las 4 AM.', sell: 12 },
  { id: 'c03', name: 'Saiyajín', rarity: 'common', stars: 3, img: 'assets/cards/c03.png', desc: 'UwU.', sell: 12 },
  { id: 'c04', name: 'Chat en Llamas', rarity: 'common', stars: 3, img: 'assets/cards/c04.png', desc: 'El chat spameando emotes sin ningún tipo de piedad.', sell: 12 },
  { id: 'c05', name: 'DiabeThez VEVO', rarity: 'common', stars: 3, img: 'assets/cards/c05.png', desc: 'Su masa es superior a la de un agujero negro.', sell: 14 },
  { id: 'c06', name: 'Fem VEVO', rarity: 'common', stars: 3, img: 'assets/cards/c06.png', desc: 'Quedó olvidada desde el primer día que salió.', sell: 14 },
  { id: 'c07', name: 'Viejo Viagrero', rarity: 'common', stars: 3, img: 'assets/cards/c07.png', desc: 'Carrea como un Toro sin pastillas.', sell: 14 },
  { id: 'c08', name: 'Pantalla de Espera', rarity: 'common', stars: 3, img: 'assets/cards/c08.png', desc: 'Música mientras se acomoda el audio.', sell: 14 },
  { id: 'c09', name: 'Soy frágil', rarity: 'common', stars: 3, img: 'assets/cards/c09.png', desc: 'Eu basta no seas malo porfa eso no es de dios.', sell: 14 },
  { id: 'c10', name: 'ASADO', rarity: 'common', stars: 3, img: 'assets/cards/c10.png', desc: 'Asado.', sell: 14 },
  { id: 'c11', name: 'AR - GEN - TINA', rarity: 'common', stars: 3, img: 'assets/cards/c11.png', desc: 'Meme de mierda lo odio ojalá se muera.', sell: 16 },
  { id: 'c12', name: 'Basta eu', rarity: 'common', stars: 3, img: 'assets/cards/c12.png', desc: 'Tipo cortala eu, onda, ya fue.', sell: 16 },
  { id: 'c13', name: 'Silla Gamer Crujiente', rarity: 'common', stars: 3, img: 'assets/cards/c13.png', desc: 'Reclinarla atrás ya es una decisión de riesgo.', sell: 16 },
  { id: 'c14', name: ':D', rarity: 'common', stars: 3, img: 'assets/cards/c14.png', desc: ':D.', sell: 16 },
  { id: 'c15', name: 'Mates', rarity: 'common', stars: 3, img: 'assets/cards/c15.png', desc: '*Ruido de Mate*.', sell: 16 },

  { id: 'c16', name: 'Milanesa', rarity: 'rare', stars: 4, img: 'assets/cards/c16.png', desc: 'TSSSSZZLKSKDPP SSSJKKFFFSSDFKD.', sell: 28 },
  { id: 'c17', name: '¡DALE!', rarity: 'rare', stars: 4, img: 'assets/cards/c17.png', desc: 'Mr Worldwide: Ese culo bota KK.', sell: 28 },
  { id: 'c18', name: 'Carrera de Caballas', rarity: 'rare', stars: 4, img: 'assets/cards/c18.png', desc: 'Carrera de KaliCorps clandestinas.', sell: 28 },
  { id: 'c19', name: 'IRL VEVO', rarity: 'rare', stars: 4, img: 'assets/cards/c19.png', desc: 'Foto en el espejo que PARA NADA es IA.', sell: 30 },
  { id: 'c20', name: 'When Cuando But', rarity: 'rare', stars: 4, img: 'assets/cards/c20.png', desc: 'When cuando te duermes :v.', sell: 30 },
  { id: 'c21', name: 'Silence', rarity: 'rare', stars: 4, img: 'assets/cards/c21.png', desc: 'Cerrá el orto.', sell: 30 },
  { id: 'c22', name: 'K9KURO ARG', rarity: 'rare', stars: 4, img: 'assets/cards/c22.png', desc: 'Kuro Argentinizado contra su propia voluntad.', sell: 30 },
  { id: 'c23', name: 'Aura Farming', rarity: 'rare', stars: 4, img: 'assets/cards/c23.png', desc: 'Cultivando aura con el Flow de Piccolo.', sell: 32 },
  { id: 'c24', name: 'Con la Wacha en el Súper', rarity: 'rare', stars: 4, img: 'assets/cards/c24.png', desc: 'No se, acá ya me quedé sin ideas de cartas.', sell: 32 },
  { id: 'c25', name: 'LOVE', rarity: 'rare', stars: 4, img: 'assets/cards/c25.png', desc: 'Love for you Loba.', sell: 32 },
  { id: 'c26', name: 'KHoshino Lon', rarity: 'rare', stars: 4, img: 'assets/cards/c26.png', desc: 'Vtuber Femboy detrás de Cámaras.', sell: 32 },
  { id: 'c27', name: 'YO', rarity: 'rare', stars: 4, img: 'assets/cards/c27.png', desc: 'YO.', sell: 34 },
  { id: 'c28', name: 'Fernet con Hielo', rarity: 'rare', stars: 4, img: 'assets/cards/c28.png', desc: 'Elixir perfecto para quedar en pedo.', sell: 34 },
  { id: 'c29', name: 'Yamcha Pose', rarity: 'rare', stars: 4, img: 'assets/cards/c29.png', desc: '¿Cómo quedó la moto ultra?.', sell: 34 },
  { id: 'c30', name: 'Piernas VEVO', rarity: 'rare', stars: 4, img: 'assets/cards/c30.png', desc: '3km de pierna para más placer.', sell: 34 },

  { id: 'c31', name: 'Chiqui Thez', rarity: 'epic', stars: 4, img: 'assets/cards/c31.png', desc: 'Thez de bolsillo.', sell: 55 },
  { id: 'c32', name: '¿Daxter?', rarity: 'epic', stars: 4, img: 'assets/cards/c32.png', desc: 'Diseño en etapa tempranas de la mascota del canal.', sell: 55 },
  { id: 'c33', name: 'OUTFIT', rarity: 'epic', stars: 4, img: 'assets/cards/c33.png', desc: 'Ropa para usar en fiestas, cumpleaños o navidad.', sell: 58 },
  { id: 'c34', name: 'Ya empezó', rarity: 'epic', stars: 4, img: 'assets/cards/c34.png', desc: 'Basta Bauti no empieces.', sell: 58 },
  { id: 'c35', name: '¿Thez Fucsia?', rarity: 'epic', stars: 4, img: 'assets/cards/c35.png', desc: 'Thez con un fondo fucsia.', sell: 60 },
  { id: 'c36', name: 'AAAAUUUUHHH', rarity: 'epic', stars: 4, img: 'assets/cards/c36.png', desc: 'Saca la loba de tu interior.', sell: 60 },
  { id: 'c37', name: 'Frase reflexiba', rarity: 'epic', stars: 4, img: 'assets/cards/c37.png', desc: 'Una frase que probablemente no dijo, pero podría.', sell: 62 },
  { id: 'c38', name: 'Brazos VEVO', rarity: 'epic', stars: 4, img: 'assets/cards/c38.png', desc: 'No entiendo por qué existe esta captura.', sell: 62 },
  { id: 'c39', name: 'ARTE', rarity: 'epic', stars: 4, img: 'assets/cards/c39.png', desc: 'Ilustración que muestra un futuro alternativo.', sell: 65 },
  { id: 'c40', name: 'ThiaraVEVO', rarity: 'epic', stars: 4, img: 'assets/cards/c40.png', desc: 'La versión femenina de ThezVEVO.', sell: 65 },

  { id: 'c41', name: 'Thez Luche', rarity: 'legendary', stars: 5, img: 'assets/cards/c41.png', desc: 'Edición conmemorativa de máxima rareza.', sell: 140 },
  { id: 'c42', name: 'Anemic Pirate', rarity: 'legendary', stars: 5, img: 'assets/cards/c42.png', desc: 'Pirata anémico que le encanta la plata.', sell: 145 },
  { id: 'c43', name: 'Thez Note', rarity: 'legendary', stars: 5, img: 'assets/cards/c43.png', desc: 'Cosplay de Kira de Death Note.', sell: 150 },
  { id: 'c44', name: 'Hallowen', rarity: 'legendary', stars: 5, img: 'assets/cards/c44.png', desc: 'Imágen de Hallowen que nunca fue usada.', sell: 155 },
  { id: 'c45', name: 'AMENO DORIME', rarity: 'legendary', stars: 5, img: 'assets/cards/c45.png', desc: 'Momento de comenzar la misa del día.', sell: 160 },
  { id: 'c46', name: 'TAFFY', rarity: 'legendary', stars: 5, img: 'assets/cards/c46.png', desc: 'IA que Thez abondonó hace mucho tiempo, quizas algún día vuelva.', sell: 165 },
  { id: 'c47', name: '._.', rarity: 'legendary', stars: 5, img: 'assets/cards/c47.png', desc: 'Seriedad muchachos.', sell: 170 },
  { id: 'c48', name: 'THEZ 4K', rarity: 'legendary', stars: 5, img: 'assets/cards/c48.png', desc: 'Imágen para nada generada por IA en 4K.', sell: 175 },
  { id: 'c49', name: 'Curi VEVO', rarity: 'legendary', stars: 5, img: 'assets/cards/c49.png', desc: 'Un Curi que había guardado por ahí.', sell: 180 },
  { id: 'c50', name: 'Legado VEVO 5★', rarity: 'legendary', stars: 5, img: 'assets/cards/c50.png', desc: 'La pieza final para completar la leyenda.', sell: 200 }
];
let ownedCards = {};
try {
  ownedCards = JSON.parse(localStorage.vevoCards || '{}') || {};
} catch {
  ownedCards = {};
}

function renderCardImg(card, locked = false, className = '') {
  const starsText = '★'.repeat(Number(card.stars) || 3);
  if (locked) {
    return `<div class="tcard-placeholder ${className}">BLOQUEADA<br>${starsText}</div>`;
  }

  // Carga WebP liviano primero; conserva el PNG original como respaldo.
  const original = String(card.img || '').replace(/"/g, '');
  const optimized = original
    .replace(/^assets\/cards\//, 'assets/cards/optimized/')
    .replace(/\.png$/i, '.webp');
  const isGachaReveal = className.includes('gacha-eager');
  const fallbackText = String(card.name || 'Carta').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const fallback = `<div class="tcard-placeholder">${fallbackText}<br>${starsText}</div>`
    .replace(/"/g, '&quot;');

  return `<img src="${optimized}" data-original="${original}" alt="${fallbackText}"
    class="${className}" width="900" height="1200"
    loading="${isGachaReveal ? 'eager' : 'lazy'}" decoding="async"
    ${isGachaReveal ? 'fetchpriority="high"' : ''}
    onerror="if(this.dataset.original && this.src.indexOf(this.dataset.original)===-1){this.src=this.dataset.original;this.dataset.original='';}else{this.outerHTML='${fallback}'}">`;
}

function getValidFavoriteCard() {
  const unlockedIds = new Set(CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0).map(c => c.id));
  if (!unlockedIds.size) {
    if (favoriteCardId) {
      favoriteCardId = '';
      localStorage.removeItem(FAVORITE_CARD_KEY);
    }
    return null;
  }
  if (!favoriteCardId || !unlockedIds.has(favoriteCardId)) {
    if (favoriteCardId) {
      favoriteCardId = '';
      localStorage.removeItem(FAVORITE_CARD_KEY);
    }
    return null;
  }
  return CARDS_DATA.find(c => c.id === favoriteCardId) || null;
}

function hasSavedProfile() {
  try {
    return localStorage.getItem('vevoProfileSaved') === '1';
  } catch {
    return false;
  }
}

function updateArcadeLockUI() {
  const overlay = $('#arcadeLockOverlay');
  if (!overlay) return;
  const unlocked = hasSavedProfile();
  overlay.classList.toggle('hidden', unlocked);
  overlay.hidden = unlocked;
  overlay.setAttribute('aria-hidden', String(unlocked));
  overlay.style.display = unlocked ? 'none' : '';
  overlay.style.pointerEvents = unlocked ? 'none' : '';
  document.querySelectorAll('.arcade-tab').forEach(tab => {
    tab.setAttribute('aria-disabled', String(!unlocked));
  });
}

function requireProfileToPlay() {
  if (hasSavedProfile()) return true;
  sfx('bad');
  showToast('🔒 Primero guardá tu perfil para jugar.');
  const sec = $('#perfil');
  if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => { if ($('#profileNameInput')) $('#profileNameInput').focus(); }, 350);
  return false;
}
window.requireProfileToPlay = requireProfileToPlay;

if ($('#arcadeGoProfileBtn')) {
  $('#arcadeGoProfileBtn').onclick = () => {
    profileViewTab = 'main';
    isEditingProfile = true;
    renderProfileUI();
    sfx('tap');
    const sec = $('#perfil');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => { if ($('#profileNameInput')) $('#profileNameInput').focus(); }, 350);
  };
}

function handleProfileSubmit(e) {
  e.preventDefault();
  const form = $('#profileForm');
  const msg = $('#profileMsg');
  const saveButton = form?.querySelector('button[type="submit"]');
  const prof = getActiveProfile();
  if (!prof) {
    if (msg) msg.textContent = 'No se pudo cargar el perfil. Recargá la página e intentá de nuevo.';
    return;
  }

  const name = ($('#profileNameInput')?.value || '').trim().slice(0, 24) || 'Invitado';
  const bio = ($('#profileBioInput')?.value || '').trim().slice(0, 180);
  const avatarUrl = ($('#profileAvatarUrl')?.value || '').trim();
  const bannerUrl = ($('#profileBannerUrl')?.value || '').trim();
  const validImageUrl = value => {
    if (!value) return true;
    try {
      const parsed = new URL(value, window.location.href);
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch { return false; }
  };
  if (!validImageUrl(avatarUrl) || !validImageUrl(bannerUrl)) {
    if (msg) msg.textContent = 'La URL de la foto o del banner no es válida. Usá una dirección http o https.';
    showToast('Revisá las direcciones de las imágenes.');
    return;
  }

  const previous = { name: prof.name, bio: prof.bio, avatarUrl: prof.avatarUrl, bannerUrl: prof.bannerUrl };
  prof.name = name;
  prof.emoji = '🦇';
  prof.bio = bio;
  if (avatarUrl) prof.avatarUrl = avatarUrl;
  if (bannerUrl) prof.bannerUrl = bannerUrl;

  if (saveButton) saveButton.disabled = true;
  try {
    localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(profileStore));
    localStorage.setItem('vevoProfileSaved', '1');
  } catch (error) {
    Object.assign(prof, previous);
    if (msg) msg.textContent = 'No se pudo guardar en este navegador. Liberá espacio o quitá una imagen muy pesada e intentá de nuevo.';
    console.error('[ThezVEVO] No se pudo guardar el perfil:', error);
    if (saveButton) saveButton.disabled = false;
    return;
  }

  isEditingProfile = false;
  profileViewTab = 'main';
  // Desbloquear primero, para que un fallo visual no deje bloqueados los minijuegos.
  updateArcadeLockUI();
  try { renderProfileUI(); }
  catch (error) { console.error('[ThezVEVO] Error al actualizar la vista del perfil:', error); }
  if (saveButton) saveButton.disabled = false;
  const success = `Perfil "${formatVevoName(prof.name)}" guardado. ¡Ya podés jugar en el Arcade!`;
  if (msg) msg.textContent = success;
  showToast('✅ ' + success);
  try { sfx('win'); } catch {}
  window.dispatchEvent(new CustomEvent('vevo:profile-saved', { detail: { name: prof.name } }));
}

const DEFAULT_PROFILE_STORE = {
  activeId: 'default',
  profiles: [
    {
      id: 'default',
      name: 'Invitado VEVO',
      emoji: '🦇',
      bio: '',
      avatarUrl: '',
      bannerUrl: '',
      preset: 'crimson',
      stats: {
        catchBest: 0,
        simonBest: 0,
        suikaBest: 0,
        uniqueCards: 0,
        globalScore: 0,
        abyssBest: 0,
        abyssCombo: 0,
        abyssFloors: 0,
        abyssStages: 0,
        orbitBest: 0,
        orbitForce: 0,
        orbitRings: 0,
        orbitStages: 0,
        prismaBest: 0,
        prismaLines: 0,
        prismaMulti: 0
      }
    }
  ]
};

try {
  const parsedStore = JSON.parse(localStorage.getItem(PROFILE_STORE_KEY) || 'null');
  if (parsedStore && Array.isArray(parsedStore.profiles) && parsedStore.profiles.length) {
    profileStore = {
      activeId: parsedStore.activeId || parsedStore.profiles[0].id || 'default',
      profiles: parsedStore.profiles.map(p => ({
        id: p.id || 'default',
        name: p.name || 'Invitado VEVO',
        emoji: p.emoji || '🦇',
        bio: p.bio || '',
        avatarUrl: p.avatarUrl || '',
        bannerUrl: p.bannerUrl || '',
        preset: p.preset || 'crimson',
        stats: {
          catchBest: Number(p.stats?.catchBest || 0),
          simonBest: Number(p.stats?.simonBest || 0),
          suikaBest: Number(p.stats?.suikaBest || 0),
          uniqueCards: Number(p.stats?.uniqueCards || 0),
          globalScore: Number(p.stats?.globalScore || 0),
          abyssBest: Math.max(Number(p.stats?.abyssBest || 0), Number(localStorage.getItem('vevoNew-abyssBest') || 0)),
          abyssCombo: Math.max(Number(p.stats?.abyssCombo || 0), Number(localStorage.getItem('vevoNew-abyssCombo') || 0)),
          abyssFloors: Math.max(Number(p.stats?.abyssFloors || 0), Number(localStorage.getItem('vevoNew-abyssFloors') || 0)),
          abyssStages: Math.max(Number(p.stats?.abyssStages || 0), Number(localStorage.getItem('vevoNew-abyssStages') || 0)),
          orbitBest: Math.max(Number(p.stats?.orbitBest || 0), Number(localStorage.getItem('vevoNew-orbitBest') || 0)),
          orbitForce: Math.max(Number(p.stats?.orbitForce || 0), Number(localStorage.getItem('vevoNew-orbitForce') || 0)),
          orbitRings: Math.max(Number(p.stats?.orbitRings || 0), Number(localStorage.getItem('vevoNew-orbitRings') || 0)),
          orbitStages: Math.max(Number(p.stats?.orbitStages || 0), Number(localStorage.getItem('vevoNew-orbitStages') || 0)),
          prismaBest: Math.max(Number(p.stats?.prismaBest || 0), Number(localStorage.getItem('vevoNew-prismaBest') || 0)),
          prismaLines: Math.max(Number(p.stats?.prismaLines || 0), Number(localStorage.getItem('vevoNew-prismaLines') || 0)),
          prismaMulti: Math.max(Number(p.stats?.prismaMulti || 0), Number(localStorage.getItem('vevoNew-prismaMulti') || 0))
        }
      }))
    };
  } else {
    profileStore = JSON.parse(JSON.stringify(DEFAULT_PROFILE_STORE));
  }
} catch {
  profileStore = JSON.parse(JSON.stringify(DEFAULT_PROFILE_STORE));
}

// Forzar un único perfil local
profileStore.profiles = [profileStore.profiles[0]];
profileStore.activeId = profileStore.profiles[0].id;
saveProfileStore();

function getActiveProfile() {
  return profileStore.profiles[0];
}

function formatVevoName(rawName) {
  const clean = (rawName || '').trim() || 'Invitado';
  return /\bVEVO$/i.test(clean) ? clean : `${clean} VEVO`;
}

function saveProfileStore() {
  try {
    localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(profileStore));
    return true;
  } catch (error) {
    console.error('[ThezVEVO] No se pudo persistir el perfil:', error);
    return false;
  }
}

function claimUnlockedTrophyRewards(prof) {
  let grantedTotal = 0;
  const grantedNames = [];
  TROPHIES.forEach(t => {
    if (t.check(prof) && !claimedTrophies[t.id]) {
      claimedTrophies[t.id] = true;
      grantedTotal += t.reward;
      grantedNames.push(`${t.name} (+${t.reward}F)`);
    }
  });
  if (grantedTotal > 0) {
    try { localStorage.setItem(CLAIMED_TROPHIES_KEY, JSON.stringify(claimedTrophies)); } catch {}
    setCoins(coins + grantedTotal);
    sfx('win');
    showToast(`🏆 +${grantedTotal} fichas por logros desbloqueados`);
    if ($('#profileMsg')) {
      $('#profileMsg').textContent = `¡Logro desbloqueado! Recibiste +${grantedTotal} fichas por: ${grantedNames.join(', ')}.`;
    }
  }
}

let liveProfileRenderTimer = 0;
function syncActiveProfileProgress(deferRender = false) {
  const prof = getActiveProfile();
  if (!prof) return;
  const uniqueCards = typeof CARDS_DATA !== 'undefined' && typeof ownedCards !== 'undefined'
    ? CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0).length
    : 0;
  prof.stats = {
    catchBest: Math.max(prof.stats?.catchBest || 0, typeof catchScore !== 'undefined' ? catchScore : 0),
    simonBest: Math.max(prof.stats?.simonBest || 0, typeof simonBest !== 'undefined' ? simonBest : 0),
    suikaBest: Math.max(prof.stats?.suikaBest || 0, typeof suikaScore !== 'undefined' ? suikaScore : 0),
    breakoutBest: Math.max(prof.stats?.breakoutBest || 0, Number(localStorage.getItem('vevoBreakoutBest') || 0)),
    breakoutBricks: Math.max(prof.stats?.breakoutBricks || 0, Number(localStorage.getItem('vevoBreakoutBricks') || 0)),
    breakoutLevel: Math.max(prof.stats?.breakoutLevel || 0, Number(localStorage.getItem('vevoBreakoutLevel') || 0)),
    breakoutPowerups: Math.max(prof.stats?.breakoutPowerups || 0, Number(localStorage.getItem('vevoBreakoutPowerups') || 0)),
    abyssBest: Math.max(prof.stats?.abyssBest || 0, Number(localStorage.getItem('vevoNew-abyssBest') || 0)),
    abyssCombo: Math.max(prof.stats?.abyssCombo || 0, Number(localStorage.getItem('vevoNew-abyssCombo') || 0)),
    abyssFloors: Math.max(prof.stats?.abyssFloors || 0, Number(localStorage.getItem('vevoNew-abyssFloors') || 0)),
    abyssStages: Math.max(prof.stats?.abyssStages || 0, Number(localStorage.getItem('vevoNew-abyssStages') || 0)),
    orbitBest: Math.max(prof.stats?.orbitBest || 0, Number(localStorage.getItem('vevoNew-orbitBest') || 0)),
    orbitForce: Math.max(prof.stats?.orbitForce || 0, Number(localStorage.getItem('vevoNew-orbitForce') || 0)),
    orbitRings: Math.max(prof.stats?.orbitRings || 0, Number(localStorage.getItem('vevoNew-orbitRings') || 0)),
    orbitStages: Math.max(prof.stats?.orbitStages || 0, Number(localStorage.getItem('vevoNew-orbitStages') || 0)),
    prismaBest: Math.max(prof.stats?.prismaBest || 0, Number(localStorage.getItem('vevoNew-prismaBest') || 0)),
    prismaLines: Math.max(prof.stats?.prismaLines || 0, Number(localStorage.getItem('vevoNew-prismaLines') || 0)),
    prismaMulti: Math.max(prof.stats?.prismaMulti || 0, Number(localStorage.getItem('vevoNew-prismaMulti') || 0)),
    flappyBest: Math.max(prof.stats?.flappyBest || 0, Number(localStorage.getItem('vevoCasino-flappyBest') || 0)),
    crossyBest: Math.max(prof.stats?.crossyBest || 0, Number(localStorage.getItem('vevoCasino-crossyBest') || 0)),
    uniqueCards,
    globalScore: Math.max(prof.stats?.globalScore || 0, globalScore)
  };
  saveProfileStore();
  claimUnlockedTrophyRewards(prof);
  // Guardado y logros inmediatos; agrupar solo el repintado del perfil.
  if (deferRender === true) {
    if (!liveProfileRenderTimer) liveProfileRenderTimer = setTimeout(() => {liveProfileRenderTimer = 0; renderProfileUI();}, 150);
  } else {
    clearTimeout(liveProfileRenderTimer);liveProfileRenderTimer = 0;renderProfileUI();
  }
}

function renderProfileUI() {
  const prof = getActiveProfile();
  if (!prof) return;

  const bannerEl = $('#profileBanner');
  if (bannerEl) {
    if (prof.bannerUrl) {
      bannerEl.style.backgroundImage = `url("${prof.bannerUrl.replace(/"/g, '')}")`;
    } else {
      bannerEl.style.backgroundImage = BANNER_PRESETS[prof.preset] || BANNER_PRESETS.crimson;
    }
  }

  const avatarEl = $('#profileAvatar');
  if (avatarEl) {
    avatarEl.innerHTML = '';
    if (prof.avatarUrl) {
      const img = document.createElement('img');
      img.src = prof.avatarUrl;
      img.alt = prof.name;
      img.onerror = () => { avatarEl.innerHTML = '<img class="ui-svg-icon xl" src="assets/icons/bat.svg" alt="Avatar" onerror="this.style.display=\'none\'">'; };
      avatarEl.appendChild(img);
    } else {
      avatarEl.innerHTML = '<img class="ui-svg-icon xl" src="assets/icons/bat.svg" alt="Avatar" onerror="this.style.display=\'none\'">';
    }
  }
  if ($('#profileDisplayName')) {
    const isSavedName = localStorage.getItem('vevoProfileSaved') === '1';
    $('#profileDisplayName').textContent = isSavedName ? formatVevoName(prof.name) : (prof.name || 'Invitado VEVO');
  }
  if ($('#profileDisplayBio')) $('#profileDisplayBio').textContent = prof.bio || 'Sin descripción.';
  const isSavedHeader = localStorage.getItem('vevoProfileSaved') === '1';
  if ($('#headerProfileIcon')) {
    if ($('#headerProfileIcon').tagName === 'IMG') {
      $('#headerProfileIcon').src = 'assets/icons/bat.svg';
    } else {
      $('#headerProfileIcon').textContent = prof.emoji || '🦇';
    }
  }
  if ($('#headerProfileText')) $('#headerProfileText').textContent = isSavedHeader ? formatVevoName(prof.name) : 'CREAR PERFIL';
  renderProfileShopBadges();
  renderFavoriteCardShowcase();
  if ($('#profileNameInput')) $('#profileNameInput').value = prof.name || '';
  if ($('#profileAvatarUrl')) $('#profileAvatarUrl').value = prof.avatarUrl?.startsWith('data:') ? '' : (prof.avatarUrl || '');
  if ($('#profileBannerUrl')) $('#profileBannerUrl').value = prof.bannerUrl?.startsWith('data:') ? '' : (prof.bannerUrl || '');

  const hasCustomBanner = Boolean((prof.bannerUrl || '').trim());
  $$('#bannerPresets .preset-chip').forEach(btn => {
    btn.disabled = hasCustomBanner;
    btn.style.opacity = hasCustomBanner ? '0.45' : '';
    btn.style.cursor = hasCustomBanner ? 'not-allowed' : '';
    btn.classList.toggle('active', !hasCustomBanner && btn.dataset.preset === (prof.preset || 'crimson'));
  });
  const presetsLabel = $('#bannerPresetsLabel');
  if (presetsLabel) {
    presetsLabel.textContent = hasCustomBanner
      ? 'Presets de banner (bloqueados por imagen propia)'
      : 'Presets de banner';
  }

  if ($('#profileCardsCount')) $('#profileCardsCount').textContent = prof.stats?.uniqueCards || 0;
  if ($('#profileCoinsCount')) $('#profileCoinsCount').textContent = coins.toLocaleString('es-AR');

  const isSaved = localStorage.getItem('vevoProfileSaved') === '1';
  const formEl = $('#profileForm');
  const editBtn = $('#editProfileBtn');
  const cancelBtn = $('#cancelEditBtn');
  const gridEl = $('#profileGrid');
  const galleryPanel = $('#profileGalleryPanel');
  const galleryBtn = $('#profileTabGalleryBtn');
  const isGallery = profileViewTab === 'gallery';
  const isInventory = profileViewTab === 'inventory';
  const inventoryPanel = $('#profileInventoryPanel');
  const inventoryBtn = $('#profileInventoryBtn');

  if (galleryPanel) galleryPanel.style.display = isGallery ? '' : 'none';
  if (inventoryPanel) inventoryPanel.style.display = isInventory ? '' : 'none';
  if (inventoryBtn) inventoryBtn.classList.toggle('primary', isInventory);
  if (gridEl) gridEl.style.display = (isGallery || isInventory) ? 'none' : '';
  if (galleryBtn) galleryBtn.classList.toggle('primary', isGallery);
  if (galleryBtn) galleryBtn.classList.toggle('primary', isGallery);
  if (formEl) formEl.style.display = (!isGallery && !isInventory && isEditingProfile) ? '' : 'none';
  if (editBtn) editBtn.style.display = (!isGallery && !isInventory && isSaved && !isEditingProfile) ? '' : 'none';
  if (cancelBtn) cancelBtn.style.display = isSaved ? '' : 'none';
  if (gridEl) gridEl.style.gridTemplateColumns = isEditingProfile ? '' : '1fr';

  if (isGallery) renderProfileGallery();

  const grid = $('#trophiesGrid');
  if (grid) {
    let unlockedCount = 0;
    // Los logros secretos no existen visualmente para el usuario hasta desbloquearlos.
    const visibleTrophies = TROPHIES.filter(t => !t.hidden || t.check(prof));
    const statuses = visibleTrophies.map(t => {
      const ok = Boolean(t.check(prof));
      if (ok) unlockedCount++;
      return { trophy: t, ok };
    });

    const totalPages = Math.max(1, Math.ceil(statuses.length / TROPHIES_PER_PAGE));
    if (trophiesPage >= totalPages) trophiesPage = totalPages - 1;
    const slice = statuses.slice(trophiesPage * TROPHIES_PER_PAGE, (trophiesPage + 1) * TROPHIES_PER_PAGE);

    grid.innerHTML = slice.map(({ trophy: t, ok }) => {
      const statusText = ok ? (claimedTrophies[t.id] ? '✓ Reclamado' : '✓ Desbloqueado') : 'Bloqueado';
      const rewardText = t.reward > 0 ? ` · +${t.reward}F` : '';
      return `<div class="trophy-card ${ok ? 'unlocked' : ''}">
        <div class="t-ico">${t.ico}</div>
        <b>${t.name}</b>
        <small>${t.desc}</small>
        <span class="t-tag">${statusText}${rewardText}</span>
      </div>`;
    }).join('');
    if ($('#trophyCounter')) $('#trophyCounter').textContent = `${unlockedCount} / ${visibleTrophies.length}`;

    const tabsEl = $('#trophiesTabs');
    if (tabsEl) {
      const pagesHtml = Array.from({ length: totalPages }, (_, i) =>
        `<button class="cards-tab ${i === trophiesPage ? 'active' : ''}" type="button" data-tpage="${i}" aria-current="${i === trophiesPage ? 'page' : 'false'}">${i + 1}</button>`
      ).join('');
      const nextHtml = `<button class="cards-tab next-btn" type="button" data-tnext="1" ${trophiesPage >= totalPages - 1 ? 'disabled' : ''}>Siguiente &rsaquo;</button>`;
      tabsEl.innerHTML = pagesHtml + nextHtml;

      tabsEl.querySelectorAll('[data-tpage]').forEach(btn => {
        btn.onclick = () => {
          trophiesPage = Number(btn.dataset.tpage);
          sfx('tap');
          renderProfileUI();
        };
      });
      const nextBtn = tabsEl.querySelector('[data-tnext]');
      if (nextBtn) {
        nextBtn.onclick = () => {
          if (trophiesPage < totalPages - 1) {
            trophiesPage++;
            sfx('tap');
            renderProfileUI();
          }
        };
      }
    }
  }
}

function readFileAsDataUrl(inputEl, cb) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => cb(String(reader.result || ''));
  reader.readAsDataURL(file);
}

$$('#bannerPresets .preset-chip').forEach(btn => {
  btn.onclick = () => {
    const prof = getActiveProfile();
    if ((prof.bannerUrl || '').trim()) return;
    prof.preset = btn.dataset.preset;
    prof.bannerUrl = '';
    saveProfileStore();
    renderProfileUI();
    sfx('tap');
  };
});

if ($('#profileAvatarFile')) {
  $('#profileAvatarFile').onchange = () => {
    readFileAsDataUrl($('#profileAvatarFile'), dataUrl => {
      const prof = getActiveProfile();
      prof.avatarUrl = dataUrl;
      saveProfileStore();
      renderProfileUI();
      sfx('pop');
    });
  };
}

if ($('#profileBannerFile')) {
  $('#profileBannerFile').onchange = () => {
    readFileAsDataUrl($('#profileBannerFile'), dataUrl => {
      const prof = getActiveProfile();
      prof.bannerUrl = dataUrl;
      saveProfileStore();
      renderProfileUI();
      sfx('pop');
    });
  };
}

if ($('#clearMediaBtn')) {
  $('#clearMediaBtn').onclick = () => {
    const prof = getActiveProfile();
    prof.avatarUrl = '';
    prof.bannerUrl = '';
    if ($('#profileAvatarFile')) $('#profileAvatarFile').value = '';
    if ($('#profileBannerFile')) $('#profileBannerFile').value = '';
    if ($('#profileAvatarUrl')) $('#profileAvatarUrl').value = '';
    if ($('#profileBannerUrl')) $('#profileBannerUrl').value = '';
    saveProfileStore();
    renderProfileUI();
    sfx('tap');
    if ($('#profileMsg')) $('#profileMsg').textContent = 'Foto y banner limpiados.';
  };
}

if ($('#profileBannerUrl')) {
  $('#profileBannerUrl').oninput = () => {
    const prof = getActiveProfile();
    prof.bannerUrl = ($('#profileBannerUrl').value || '').trim();
    saveProfileStore();
    renderProfileUI();
  };
}

// Un único manejador centralizado evita que el formulario guarde dos veces
// y que el bloqueo del Arcade quede desincronizado.
if ($('#profileForm')) {
  $('#profileForm').addEventListener('submit', handleProfileSubmit);
}

if ($('#editProfileBtn')) {
  $('#editProfileBtn').onclick = () => {
    isEditingProfile = true;
    renderProfileUI();
    sfx('tap');
  };
}

if ($('#cancelEditBtn')) {
  $('#cancelEditBtn').onclick = () => {
    isEditingProfile = false;
    renderProfileUI();
    sfx('tap');
  };
}


function renderProfileGallery() {
  const galleryGrid = $('#profileGalleryGrid');
  const galleryCount = $('#profileGalleryCount');
  if (!galleryGrid || typeof CARDS_DATA === 'undefined' || typeof ownedCards === 'undefined') return;

  const unlocked = CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0);
  if (galleryCount) {
    galleryCount.textContent = `${unlocked.length} / ${CARDS_DATA.length} cartas conseguidas`;
  }

  if (!unlocked.length) {
    galleryGrid.innerHTML = `<div class="game-msg" style="grid-column:1/-1">Todavía no conseguiste cartas en el gacha. ¡Pasá por <a href="#cartas" style="text-decoration:underline">Cartas</a> para abrir sobres!</div>`;
    return;
  }

  galleryGrid.innerHTML = unlocked.map(c => {
    const qty = ownedCards[c.id] || 0;
    const starsText = '★'.repeat(Number(c.stars) || 3);
    const isNew=lastNewCardIds.has(c.id);
    return `<div class="tcard ${c.rarity} owned ${isNew?'is-new-card':''}" data-card-id="${c.id}">
      ${isNew?'<span class="card-new-pill">NUEVO</span>':''}<div class="tcard-meta"><span>${starsText} ${c.rarity.toUpperCase()}</span><span>x${qty}</span></div>
      <div class="tcard-art">${renderCardImg(c, false)}</div>
      <h4>${c.name}</h4>
      <p class="tcard-desc">${c.desc}</p>
    </div>`;
  }).join('');
}

if ($('#profileTabGalleryBtn')) {
  $('#profileTabGalleryBtn').onclick = () => {
    profileViewTab = profileViewTab === 'gallery' ? 'main' : 'gallery';
    renderProfileUI();
    sfx('tap');
  };
}

if ($('#profileBackMainBtn')) {
  $('#profileBackMainBtn').onclick = () => {
    profileViewTab = 'main';
    renderProfileUI();
    sfx('tap');
  };
}

if ($('#profileInventoryBtn')) {
  $('#profileInventoryBtn').onclick = () => { profileViewTab = profileViewTab === 'inventory' ? 'main' : 'inventory'; renderProfileUI(); sfx('tap'); };
}
if ($('#profileInventoryBackBtn')) {
  $('#profileInventoryBackBtn').onclick = () => { profileViewTab = 'main'; renderProfileUI(); sfx('tap'); };
}

if ($('#headerProfileBtn')) {
  $('#headerProfileBtn').onclick = () => {
    profileViewTab = 'main';
    isEditingProfile = true;
    renderProfileUI();
    sfx('tap');
    const sec = $('#perfil');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => { if ($('#profileNameInput')) $('#profileNameInput').focus(); }, 350);
  };
}

renderProfileUI();
updateArcadeLockUI();

/* --- OVERLAY ANIMADO DE GAME OVER --- */
function showGameOver(stageEl, text, onRetry) {
  hideGameOver(stageEl);
  const ov = document.createElement('div');
  ov.className = 'gameover-overlay';
  ov.innerHTML = `<h4>GAME OVER</h4><p>${text}</p>${onRetry ? '<button class="btn primary" type="button">JUGAR DE NUEVO</button>' : ''}`;
  const btn = ov.querySelector('button');
  if (btn && onRetry) btn.onclick = () => { hideGameOver(stageEl); onRetry(); };
  stageEl.appendChild(ov);
}
function hideGameOver(stageEl) {
  const old = stageEl.querySelector('.gameover-overlay');
  if (old) old.remove();
}

const unlockAudioOnce = () => {
  ensureAudio();
  playBgMusic();
  document.removeEventListener('pointerdown', unlockAudioOnce);
};
document.addEventListener('pointerdown', unlockAudioOnce);

$('#soundToggle').onclick = () => {
  musicOn = !musicOn;
  const sIcon = $('#soundIcon');
  if (musicOn) {
    ensureAudio();
    playBgMusic();
    if (sIcon) {
      if (sIcon.tagName === 'IMG') sIcon.src = 'assets/icons/audio-on.svg';
      else sIcon.textContent = '🔊';
    }
    $('#soundText').textContent = 'AUDIO ON';
    $('#soundToggle').classList.add('on');
    sfx('win');
  } else {
    pauseBgMusic();
    if (sIcon) {
      if (sIcon.tagName === 'IMG') sIcon.src = 'assets/icons/audio-off.svg';
      else sIcon.textContent = '🔇';
    }
    $('#soundText').textContent = 'AUDIO OFF';
    $('#soundToggle').classList.remove('on');
  }
};

/* --- PESTAÑAS DEL ARCADE --- */
$$('.arcade-tab').forEach(btn => {
  btn.onclick = () => {
    const previous = document.querySelector('.arcade-tab.active')?.dataset.tab;
    if (previous && previous !== btn.dataset.tab) window.dispatchEvent(new CustomEvent('vevo:arcade-tab-leave', {detail:{tab:previous}}));
    $$('.arcade-tab').forEach(b => b.classList.remove('active'));
    $$('.game-room').forEach(r => r.classList.remove('active'));
    btn.classList.add('active');
    $('#room-' + btn.dataset.tab).classList.add('active');
    window.dispatchEvent(new CustomEvent('vevo:arcade-tab', {detail:{tab:btn.dataset.tab}}));
    sfx('tap');
    if (btn.dataset.tab === 'catch') resizeCatchCanvas();
    if (btn.dataset.tab === 'suika') resizeSuikaCanvas();
  };
});

/* --- JUEGO 1: ATRAPÁ EL MATE --- */
const catchCanvas = $('#catchCanvas');
const catchCtx = catchCanvas ? catchCanvas.getContext('2d') : null;
let catchRunning = false, catchScore = 0, catchLives = 3, catchItems = [], catchBasketX = 0.5, catchSpawn = 0;

function resizeCatchCanvas() {
  if (!catchCanvas || !catchCanvas.parentElement) return;
  const rect = catchCanvas.parentElement.getBoundingClientRect();
  if (rect.width > 0) {
    catchCanvas.width = rect.width;
    catchCanvas.height = 340;
  }
}
window.addEventListener('resize', resizeCatchCanvas);
resizeCatchCanvas();

function moveBasket(clientX) {
  if (!catchCanvas) return;
  const rect = catchCanvas.getBoundingClientRect();
  catchBasketX = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
}
if (catchCanvas) {
  catchCanvas.addEventListener('mousemove', e => moveBasket(e.clientX));
  catchCanvas.addEventListener('touchmove', e => { e.preventDefault(); moveBasket(e.touches[0].clientX); }, { passive: false });
}

$('#catchStart').onclick = () => {
  if (!requireProfileToPlay()) return;
  if (!catchCanvas || !catchCtx) return;
  hideGameOver(catchCanvas.parentElement);
  resizeCatchCanvas();
  catchRunning = true; catchScore = 0; catchLives = 3; catchItems = []; catchSpawn = 0;
  $('#catchScore').textContent = 0;
  $('#catchLives').textContent = 3;
  $('#catchMsg').textContent = '¡Atrapá los mates y evitá las bombas!';
  sfx('start');
  requestAnimationFrame(catchLoop);
};

function catchLoop() {
  if (window.__thezArcadePaused?.('catch')) return;
  if (!catchRunning || !catchCanvas || !catchCtx) return;
  const w = catchCanvas.width, h = catchCanvas.height;
  catchCtx.clearRect(0, 0, w, h);

  catchSpawn++;
  if (catchSpawn > 34) {
    catchSpawn = 0;
    const r = Math.random();
    const type = r < 0.16 ? 'bomb' : r < 0.30 ? 'star' : 'mate';
    catchItems.push({ x: Math.random() * (w - 40) + 20, y: -20, vy: 2.8 + Math.random() * 2 + catchScore * 0.04, type });
  }

  const bx = catchBasketX * w;
  catchCtx.fillStyle = '#e13b50';
  catchCtx.fillRect(bx - 36, h - 28, 72, 12);
  catchCtx.fillStyle = '#f3f0f3';
  catchCtx.font = '20px sans-serif';
  catchCtx.textAlign = 'center';

  for (let i = catchItems.length - 1; i >= 0; i--) {
    const it = catchItems[i];
    it.y += it.vy;
    catchCtx.fillText(it.type === 'mate' ? '🧉' : it.type === 'star' ? '⭐' : '💣', it.x, it.y);

    if (it.y > h - 38 && it.y < h - 10 && Math.abs(it.x - bx) < 42) {
      catchItems.splice(i, 1);
      if (it.type === 'bomb') {
        catchLives = 0; sfx('bad');
      } else {
        const pts = it.type === 'star' ? 3 : 1;
        catchScore += pts; setCoins(coins + pts); addScore(pts * 10); sfx('coin');
      }
    } else if (it.y > h + 10) {
      catchItems.splice(i, 1);
      if (it.type === 'mate') { catchLives--; sfx('bad'); }
    }
  }

  $('#catchScore').textContent = catchScore;
  $('#catchLives').textContent = catchLives;

  if (catchLives <= 0) {
    catchRunning = false;
    $('#catchMsg').textContent = `¡GAME OVER! Puntos finales: ${catchScore}.`;
    showGameOver(
      catchCanvas.parentElement,
      `Puntos finales: ${catchScore}`,
      () => $('#catchStart').click()
    );
    return;
  }

  requestAnimationFrame(catchLoop);
}

/* --- JUEGO 2: SIMÓN VEVO --- */
const simonPads = $$('.simon-pad');
let simonSeq = [], simonStep = 0, simonPlaying = false, simonRound = 0;
let simonBest = Number(localStorage.vevoSimonBest || 0);
const simonBestEl = $('#simonBest');
if (simonBestEl) simonBestEl.textContent = simonBest;

function lightPad(idx, ms = 320) {
  const pad = simonPads[idx];
  if (!pad) return;
  const freqs = [329.63, 392.00, 493.88, 587.33];
  pad.classList.add('lit');
  if (musicOn) {
    ensureAudio();
    playTone(freqs[idx] || 440, ms / 1000, 'triangle', 0.028);
  }
  setTimeout(() => pad.classList.remove('lit'), ms);
}

let simonSeqToken = 0;
function playSimonSeq() {
  const token = ++simonSeqToken;
  simonPlaying = true;
  simonStep = 0;
  $('#simonMsg').textContent = 'Observá la secuencia...';
  simonSeq.forEach((idx, i) => {
    setTimeout(() => { if (token === simonSeqToken && !window.__thezArcadePaused?.('simon')) lightPad(idx, 280); }, i * 520 + 250);
  });
  setTimeout(() => {
    if (token !== simonSeqToken || window.__thezArcadePaused?.('simon')) return;
    simonPlaying = false;
    $('#simonMsg').textContent = 'Tu turno: repetí la secuencia.';
  }, simonSeq.length * 520 + 350);
}

const simonStartBtn = $('#simonStart');
if (simonStartBtn) {
  simonStartBtn.onclick = () => {
    if (!requireProfileToPlay()) return;
    simonSeq = [Math.floor(Math.random() * 4)];
    simonRound = 1;
    $('#simonRound').textContent = simonRound;
    playSimonSeq();
  };
}

simonPads.forEach(pad => {
  pad.onclick = () => {
    if (simonPlaying || !simonSeq.length) return;
    const idx = Number(pad.dataset.idx);
    lightPad(idx, 180);
    if (idx === simonSeq[simonStep]) {
      simonStep++;
      if (simonStep === simonSeq.length) {
        const reward = 3 + simonRound;
        setCoins(coins + reward);
        addScore(simonRound * 15);
        if (simonRound > simonBest) {
          simonBest = simonRound;
          localStorage.vevoSimonBest = simonBest;
          if (simonBestEl) simonBestEl.textContent = simonBest;
        }
        sfx('win');
        $('#simonMsg').textContent = `¡Ronda ${simonRound} superada! +${reward} fichas.`;
        simonRound++;
        $('#simonRound').textContent = simonRound;
        simonSeq.push(Math.floor(Math.random() * 4));
        setTimeout(playSimonSeq, 650);
      }
    } else {
      sfx('bad');
      simonPlaying = false;
      $('#simonMsg').textContent = `¡GAME OVER! Llegaste a la ronda ${simonRound}.`;
      showGameOver(
        $('#room-simon .game-stage'),
        `Llegaste a la ronda ${simonRound}`,
        () => { if (simonStartBtn) simonStartBtn.click(); }
      );
      simonSeq = [];
    }
  };
});

/* --- JUEGO 3: RULETA VEVO --- */
/* Ruleta VEVO retirada en V11. */
/* --- JUEGO 4: SUIKA VEVO (FUSIÓN) --- */
const suikaCanvas = $('#suikaCanvas');
const suikaCtx = suikaCanvas ? suikaCanvas.getContext('2d') : null;
const FRUITS = [
  { e: '🍒', r: 14, pts: 2, color: '#e13b50' },
  { e: '🍓', r: 19, pts: 4, color: '#f05d79' },
  { e: '🍋', r: 24, pts: 6, color: '#f2c94c' },
  { e: '🍊', r: 30, pts: 10, color: '#f2994a' },
  { e: '🍎', r: 36, pts: 16, color: '#eb5757' },
  { e: '🍑', r: 43, pts: 24, color: '#f7a8b8' },
  { e: '🍈', r: 50, pts: 35, color: '#6fcf97' },
  { e: '🍉', r: 58, pts: 60, color: '#27ae60' }
];
let suikaBalls = [], suikaParticles = [], suikaScore = 0, suikaNext = 0, suikaAimX = 160, suikaOver = false, suikaCooldown = 0;

function resizeSuikaCanvas() {
  if (!suikaCanvas || !suikaCanvas.parentElement) return;
  const rect = suikaCanvas.parentElement.getBoundingClientRect();
  if (rect.width > 0) {
    suikaCanvas.width = rect.width;
    suikaCanvas.height = 340;
    suikaAimX = suikaCanvas.width / 2;
  }
}
window.addEventListener('resize', resizeSuikaCanvas);
resizeSuikaCanvas();

function spawnSuikaParticles(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
    const spd = 1.4 + Math.random() * 2.8;
    suikaParticles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.8,
      life: 1,
      color
    });
  }
}

function suikaDrop() {
  if (!requireProfileToPlay()) return;
  if (!suikaCanvas || suikaOver || suikaCooldown > 0) return;
  const f = FRUITS[suikaNext];
  const clampedX = Math.max(f.r + 4, Math.min(suikaCanvas.width - f.r - 4, suikaAimX));
  suikaBalls.push({ x: clampedX, y: 40, vx: 0, vy: 0.6, lvl: suikaNext, r: f.r, age: 0, merged: false });
  suikaNext = Math.floor(Math.random() * 4);
  const nextEl = $('#suikaNext');
  if (nextEl) nextEl.textContent = FRUITS[suikaNext].e;
  suikaCooldown = 24;
  sfx('pop');
}
if (suikaCanvas) {
  suikaCanvas.addEventListener('mousemove', e => { const rect = suikaCanvas.getBoundingClientRect(); suikaAimX = e.clientX - rect.left; });
  suikaCanvas.addEventListener('click', suikaDrop);
  suikaCanvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const rect = suikaCanvas.getBoundingClientRect();
    suikaAimX = e.touches[0].clientX - rect.left;
    suikaDrop();
  }, { passive: false });
}

$('#suikaRestart').onclick = () => {
  if (!suikaCanvas || !suikaCtx) return;
  hideGameOver(suikaCanvas.parentElement);
  suikaBalls = []; suikaParticles = []; suikaScore = 0; suikaOver = false; suikaCooldown = 0;
  suikaNext = Math.floor(Math.random() * 3);
  const nextEl = $('#suikaNext');
  if (nextEl) nextEl.textContent = FRUITS[suikaNext].e;
  $('#suikaScore').textContent = 0;
  $('#suikaMsg').textContent = 'Mové el cursor o el dedo y tocá para soltar.';
  sfx('start');
};

function suikaLoop() {
  if (window.__thezArcadePaused?.('suika')) { requestAnimationFrame(suikaLoop); return; }
  if (!suikaCanvas || !suikaCtx) return;
  const w = suikaCanvas.width, h = suikaCanvas.height;
  if (w > 0) {
    suikaCtx.clearRect(0, 0, w, h);
    if (suikaCooldown > 0) suikaCooldown--;

    // Línea de peligro superior
    suikaCtx.strokeStyle = 'rgba(225,59,80,0.65)';
    suikaCtx.setLineDash([6, 6]);
    suikaCtx.beginPath(); suikaCtx.moveTo(0, 62); suikaCtx.lineTo(w, 62); suikaCtx.stroke();
    suikaCtx.setLineDash([]);

    // Paredes laterales y piso visibles del contenedor Suika
    const wallPad = 8;
    const floorY = h - 10;
    suikaCtx.fillStyle = 'rgba(229, 184, 92, 0.14)';
    suikaCtx.fillRect(0, 62, wallPad, floorY - 62);
    suikaCtx.fillRect(w - wallPad, 62, wallPad, floorY - 62);
    suikaCtx.fillStyle = '#2e2a33';
    suikaCtx.fillRect(0, floorY, w, 10);
    suikaCtx.strokeStyle = 'rgba(229, 184, 92, 0.65)';
    suikaCtx.lineWidth = 2;
    suikaCtx.beginPath();
    suikaCtx.moveTo(wallPad, 62);
    suikaCtx.lineTo(wallPad, floorY);
    suikaCtx.lineTo(w - wallPad, floorY);
    suikaCtx.lineTo(w - wallPad, 62);
    suikaCtx.stroke();

    if (!suikaOver) {
      const nf = FRUITS[suikaNext];
      const aimX = Math.max(wallPad + nf.r + 2, Math.min(w - wallPad - nf.r - 2, suikaAimX));
      // Guía vertical punteada
      suikaCtx.strokeStyle = 'rgba(229,184,92,0.28)';
      suikaCtx.beginPath(); suikaCtx.moveTo(aimX, 42); suikaCtx.lineTo(aimX, floorY); suikaCtx.stroke();

      suikaCtx.globalAlpha = suikaCooldown > 0 ? 0.45 : 1;
      suikaCtx.font = '26px sans-serif'; suikaCtx.textAlign = 'center'; suikaCtx.textBaseline = 'middle';
      suikaCtx.fillText(nf.e, aimX, 30);
      suikaCtx.globalAlpha = 1;
    }

    // Física
    for (let i = 0; i < suikaBalls.length; i++) {
      const a = suikaBalls[i];
      a.merged = false;
      a.age++;
      a.vy = Math.min(9.5, a.vy + 0.34);
      a.x += a.vx;
      a.y += a.vy;
      a.vx *= 0.94;
      const minX = wallPad + a.r;
      const maxX = w - wallPad - a.r;
      if (a.x < minX) { a.x = minX; a.vx = Math.abs(a.vx) * 0.62; }
      if (a.x > maxX) { a.x = maxX; a.vx = -Math.abs(a.vx) * 0.62; }
      if (a.y > floorY - a.r) {
        a.y = floorY - a.r;
        a.vy = Math.abs(a.vy) > 0.8 ? -Math.abs(a.vy) * 0.55 : 0;
        a.vx *= 0.92;
      }
      if (a.y < a.r) { a.y = a.r; a.vy = Math.max(0, a.vy); }
    }

    // Colisiones y fusiones (múltiples pasadas para apilar firme)
    const mergedPairs = new Set();
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < suikaBalls.length; i++) {
        for (let j = i + 1; j < suikaBalls.length; j++) {
          const a = suikaBalls[i], b = suikaBalls[j];
          if (!a || !b) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const min = a.r + b.r;
          const mergeDist = min + 2.5;
          if (dist < mergeDist) {
            if (pass === 0 && a.lvl === b.lvl && !a.merged && !b.merged && !mergedPairs.has(i) && !mergedPairs.has(j)) {
              const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
              if (a.lvl < FRUITS.length - 1) {
                const nl = a.lvl + 1;
                const nf = FRUITS[nl];
                suikaBalls[i] = { x: mx, y: my, vx: 0, vy: -2.2, lvl: nl, r: nf.r, age: 0, merged: true };
                suikaBalls.splice(j, 1);
                mergedPairs.add(i);
                suikaScore += nf.pts;
                setCoins(coins + Math.max(1, Math.floor(nf.pts / 2)));
                addScore(nf.pts * 5);
                spawnSuikaParticles(mx, my, nf.color);
                $('#suikaScore').textContent = suikaScore;
                $('#suikaMsg').textContent = `¡Fusión ${nf.e}! +${nf.pts} pts.`;
                sfx('merge');
                j--;
                continue;
              } else {
                // Doble sandía: explosión de puntos
                suikaBalls.splice(j, 1);
                suikaBalls.splice(i, 1);
                suikaScore += 120;
                setCoins(coins + 25);
                addScore(400);
                spawnSuikaParticles(mx, my, '#e5b85c');
                $('#suikaScore').textContent = suikaScore;
                $('#suikaMsg').textContent = '¡DOBLE SANDÍA! +120 pts y +25 fichas.';
                sfx('jackpot');
                i--;
                break;
              }
            }
            if (dist < min) {
              const nx = dx / dist, ny = dy / dist, overlap = (min - dist) * 0.5;
              a.x -= nx * overlap; a.y -= ny * overlap;
              b.x += nx * overlap; b.y += ny * overlap;
              const bounce = 0.45;
              const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
              const sepVel = rvx * nx + rvy * ny;
              if (sepVel < 0) {
                const imp = -(1 + bounce) * sepVel * 0.5;
                a.vx -= imp * nx; a.vy -= imp * ny;
                b.vx += imp * nx; b.vy += imp * ny;
              }
            }
          }
        }
      }
    }

    // Re-clamp final para garantizar que ninguna fruta salga del piso o paredes
    for (const a of suikaBalls) {
      const minX = wallPad + a.r;
      const maxX = w - wallPad - a.r;
      a.x = Math.max(minX, Math.min(maxX, a.x));
      a.y = Math.max(a.r, Math.min(floorY - a.r, a.y));
    }

    // Dibujar frutas
    for (const a of suikaBalls) {
      const f = FRUITS[a.lvl];
      suikaCtx.save();
      suikaCtx.beginPath();
      suikaCtx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      suikaCtx.fillStyle = document.documentElement.getAttribute('data-theme') === 'light' ? '#fffaf5' : '#231d27';
      suikaCtx.fill();
      suikaCtx.lineWidth = 2.5;
      suikaCtx.strokeStyle = f.color;
      suikaCtx.stroke();
      suikaCtx.font = `${Math.floor(a.r * 1.15)}px sans-serif`;
      suikaCtx.textAlign = 'center'; suikaCtx.textBaseline = 'middle';
      suikaCtx.fillText(f.e, a.x, a.y + 1);
      suikaCtx.restore();
      if (a.age > 110 && a.y - a.r < 62 && !suikaOver) {
        suikaOver = true; sfx('bad');
        $('#suikaMsg').textContent = `¡GAME OVER! Puntuación final: ${suikaScore}.`;
        showGameOver(suikaCanvas.parentElement, `Puntuación final: ${suikaScore}`, () => $('#suikaRestart').click());
      }
    }

    // Partículas de fusión
    for (let i = suikaParticles.length - 1; i >= 0; i--) {
      const p = suikaParticles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.035;
      if (p.life <= 0) { suikaParticles.splice(i, 1); continue; }
      suikaCtx.save();
      suikaCtx.globalAlpha = Math.max(0, p.life);
      suikaCtx.fillStyle = p.color;
      suikaCtx.beginPath();
      suikaCtx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      suikaCtx.fill();
      suikaCtx.restore();
    }
  }
  requestAnimationFrame(suikaLoop);
}
requestAnimationFrame(suikaLoop);

/* Mesa de Apuestas retirada en V11. */

/* --- GACHA DE CARTAS COLECCIONABLES VEVO --- */
let lastPulledIds = new Set();
const NEW_CARDS_KEY='vevoUnseenCardsV1';
const GACHA_HISTORY_KEY='vevoGachaHistoryV1';
let gachaHistory=[];
try{const h=JSON.parse(localStorage.getItem(GACHA_HISTORY_KEY)||'[]');if(Array.isArray(h))gachaHistory=h.slice(0,250).map(row=>{const {legendaryChance,...clean}=row||{};return clean;});}catch{}
let gachaHistoryOpen=false;
let lastNewCardIds = new Set();
try{const savedNew=JSON.parse(localStorage.getItem(NEW_CARDS_KEY)||'[]');if(Array.isArray(savedNew))lastNewCardIds=new Set(savedNew.map(String));}catch{}
let gachaPity = Math.max(0, Math.min(89, Number(localStorage.vevoGachaPity || 0) || 0));
let gachaTotalPulls = Math.max(0, Number(localStorage.getItem('vevoGachaTotalPullsV1') || 0) || 0, gachaHistory.reduce((n,row)=>Math.max(n,Number(row.sequence)||0),gachaHistory.length));
let gachaHideTimer = null;
let cardsPage = 0;
let cardsRarityFilter = 'all';
const CARDS_PER_PAGE = 8;
const RARITY_RANK = { common: 1, rare: 2, epic: 3, legendary: 4 };
function legendaryChanceFor(nextPull = gachaPity + 1) {
  // Pity estilo Genshin: 0,6% base hasta la tirada 74 (incluida).
  // El soft pity empieza en la 75 y sube 6,25 puntos por tirada.
  // La 90 es garantía absoluta. La tirada 50 no recibe ningún bonus.
  if (nextPull >= 90) return 100;
  if (nextPull >= 75) return Math.min(100, 6 + ((nextPull - 75) * 6.25));
  return 0.6;
}
function renderGachaHistory() {
  const list=$('#gachaHistoryList'),count=$('#gachaHistoryCount'),panel=$('#gachaHistoryPanel'),toggle=$('#gachaHistoryToggle');
  if(count)count.textContent=`${gachaHistory.length} registros · ${gachaTotalPulls} totales`;
  if(panel)panel.hidden=!gachaHistoryOpen;
  if(toggle)toggle.setAttribute('aria-expanded',String(gachaHistoryOpen));
  if(!list)return;
  if(!gachaHistory.length){list.innerHTML='<p class="game-msg">Todavía no hay tiradas registradas.</p>';return;}
  const rarityNames={common:'COMÚN',rare:'RARA',epic:'ÉPICA',legendary:'LEGENDARIA'};
  list.innerHTML=gachaHistory.slice(0,250).map(row=>{const d=new Date(Number(row.at)||Date.now()),time=d.toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});return `<article class="gacha-history-row rarity-${String(row.rarity||'common').replace(/[^a-z]/g,'')}"><span class="gacha-history-time">#${Number(row.sequence)||'—'} · ${time}</span><strong>${String(row.name||'Carta').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</strong><span class="gacha-history-rarity">${rarityNames[row.rarity]||'COMÚN'}</span><small>${row.isNew?'NUEVA':'REPETIDA'} · PITY ${row.pityAfter??'-'}/90</small></article>`}).join('');
}
const gachaHistoryToggle=$('#gachaHistoryToggle');
if(gachaHistoryToggle)gachaHistoryToggle.onclick=()=>{gachaHistoryOpen=!gachaHistoryOpen;renderGachaHistory();};

function saveCards() {
  try {
    localStorage.vevoCards = JSON.stringify(ownedCards);
    localStorage.vevoGachaPity = String(gachaPity);
  } catch {}
  if (typeof syncActiveProfileProgress === 'function') syncActiveProfileProgress();
  renderCards();
  renderFavoriteCardShowcase();
}

function renderCards() {
  const grid = $('#cardsGrid');
  if (!grid) return;
  const filtered = cardsRarityFilter === 'all'
    ? CARDS_DATA
    : CARDS_DATA.filter(c => c.rarity === cardsRarityFilter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / CARDS_PER_PAGE));
  if (cardsPage >= totalPages) cardsPage = totalPages - 1;
  if (cardsPage < 0) cardsPage = 0;

  const slice = filtered.slice(cardsPage * CARDS_PER_PAGE, (cardsPage + 1) * CARDS_PER_PAGE);
  grid.innerHTML = slice.map(c => {
    const qty = ownedCards[c.id] || 0;
    const locked = qty <= 0;
    const starsText = '★'.repeat(Number(c.stars) || 3);
    const isRevealed = lastPulledIds.has(c.id), isNew=lastNewCardIds.has(c.id);
    return `<div class="tcard ${c.rarity} ${locked ? '' : 'owned'} ${isRevealed ? 'revealed' : ''} ${isNew?'is-new-card':''}" data-card-id="${c.id}">
      ${isNew?'<span class="card-new-pill">NUEVO</span>':''}<div class="tcard-meta"><span>${starsText} ${c.rarity.toUpperCase()}</span><span>${locked ? 'LOCK' : `x${qty}`}</span></div>
      <div class="tcard-art">${renderCardImg(c, locked)}</div>
      <h4>${locked ? '???' : c.name}</h4>
      <p class="tcard-desc">${locked ? 'Desbloqueala en el gacha.' : c.desc}</p>
    </div>`;
  }).join('');

  const unlockedCount = CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0).length;
  if ($('#cardProgress')) $('#cardProgress').textContent = `${unlockedCount} / ${CARDS_DATA.length}`;
  if ($('#albumSummary')) $('#albumSummary').textContent = `${unlockedCount} / ${CARDS_DATA.length} cartas desbloqueadas`;
  if ($('#gachaPity')) $('#gachaPity').textContent = `${gachaPity} / 90`;

  const tabsEl = $('#cardsTabs');
  if (tabsEl) {
    const pagesHtml = Array.from({ length: totalPages }, (_, i) =>
      `<button class="cards-tab ${i === cardsPage ? 'active' : ''}" type="button" data-cpage="${i}" aria-current="${i === cardsPage ? 'page' : 'false'}">${i + 1}</button>`
    ).join('');
    const nextHtml = `<button class="cards-tab next-btn" type="button" data-cnext="1" ${cardsPage >= totalPages - 1 ? 'disabled' : ''}>Siguiente &rsaquo;</button>`;
    tabsEl.innerHTML = pagesHtml + nextHtml;

    tabsEl.querySelectorAll('[data-cpage]').forEach(btn => {
      btn.onclick = () => {
        cardsPage = Number(btn.dataset.cpage);
        sfx('tap');
        renderCards();
      };
    });
    const nextBtn = tabsEl.querySelector('[data-cnext]');
    if (nextBtn) {
      nextBtn.onclick = () => {
        if (cardsPage < totalPages - 1) {
          cardsPage++;
          sfx('tap');
          renderCards();
        }
      };
    }
  }
}

function getValidFavoriteCard() {
  if (typeof CARDS_DATA === 'undefined' || typeof ownedCards === 'undefined') return null;
  const unlockedIds = new Set(CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0).map(c => c.id));
  if (!unlockedIds.size) {
    if (favoriteCardId) {
      favoriteCardId = '';
      localStorage.removeItem(FAVORITE_CARD_KEY);
    }
    return null;
  }
  if (!favoriteCardId || !unlockedIds.has(favoriteCardId)) {
    if (favoriteCardId) {
      favoriteCardId = '';
      localStorage.removeItem(FAVORITE_CARD_KEY);
    }
    return null;
  }
  return CARDS_DATA.find(c => c.id === favoriteCardId) || null;
}

function renderFavoriteCardShowcase() {
  const showcase = $('#profileFavoriteShowcase');
  const thumb = $('#profileFavoriteThumb');
  const nameEl = $('#profileFavoriteName');
  const rarityEl = $('#profileFavoriteRarity');
  if (!showcase || !thumb || !nameEl || !rarityEl) return;

  const fav = getValidFavoriteCard();
  if (!fav) {
    showcase.style.display = 'none';
    thumb.innerHTML = '';
    return;
  }

  showcase.style.display = 'flex';
  thumb.innerHTML = renderCardImg(fav, false);
  nameEl.textContent = fav.name;
  rarityEl.textContent = `${'★'.repeat(Number(fav.stars) || 3)} ${fav.rarity.toUpperCase()}`;
}

function renderProfileGallery() {
  const galleryGrid = $('#profileGalleryGrid');
  const galleryCount = $('#profileGalleryCount');
  if (!galleryGrid || typeof CARDS_DATA === 'undefined' || typeof ownedCards === 'undefined') return;

  const unlocked = CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0);
  if (galleryCount) {
    galleryCount.textContent = `${unlocked.length} / ${CARDS_DATA.length} cartas conseguidas`;
  }

  if (!unlocked.length) {
    if (favoriteCardId) {
      favoriteCardId = '';
      localStorage.removeItem(FAVORITE_CARD_KEY);
      renderFavoriteCardShowcase();
    }
    galleryGrid.innerHTML = `<div class="game-msg" style="grid-column:1/-1">Todavía no conseguiste cartas en el gacha. Cuando tengas al menos una carta en tu galería, podrás elegirla como favorita para exhibirla en tu perfil.</div>`;
    return;
  }

  const favCard = getValidFavoriteCard();
  const favId = favCard ? favCard.id : '';

  galleryGrid.innerHTML = unlocked.map(c => {
    const qty = ownedCards[c.id] || 0;
    const starsText = '★'.repeat(Number(c.stars) || 3);
    const isFav = c.id === favId;
    return `<div class="tcard ${c.rarity} owned ${isFav ? 'is-favorite' : ''}">
      <div class="tcard-meta"><span>${starsText} ${c.rarity.toUpperCase()}</span><span>${isFav ? '★ FAVORITA' : `x${qty}`}</span></div>
      <div class="tcard-art">${renderCardImg(c, false)}</div>
      <h4>${c.name}</h4>
      <p class="tcard-desc">${c.desc}</p>
      <button class="btn ${isFav ? 'primary' : ''}" type="button" data-fav="${c.id}" style="padding:7px;font-size:10px">
        ${isFav ? 'QUITAR FAVORITA' : 'HACER FAVORITA'}
      </button>
    </div>`;
  }).join('');

  galleryGrid.querySelectorAll('[data-fav]').forEach(btn => {
    btn.onclick = () => {
      const targetId = btn.dataset.fav;
      if ((ownedCards[targetId] || 0) <= 0) return;
      if (favoriteCardId === targetId) {
        favoriteCardId = '';
        localStorage.removeItem(FAVORITE_CARD_KEY);
        sfx('tap');
      } else {
        favoriteCardId = targetId;
        localStorage.setItem(FAVORITE_CARD_KEY, favoriteCardId);
        sfx('win');
      }
      renderFavoriteCardShowcase();
      renderProfileGallery();
    };
  });
}

function rollGachaCard() {
  const pityBefore = gachaPity;
  const legendaryChance = legendaryChanceFor(gachaPity + 1);
  let pool, rarity;
  if (Math.random() * 100 < legendaryChance) {
    rarity = 'legendary';
    pool = CARDS_DATA.filter(c => c.rarity === 'legendary');
    gachaPity = 0; // Solo una legendaria reinicia el contador, como en el sistema de pity de Genshin.
  } else {
    gachaPity = Math.min(89, gachaPity + 1);
    const r = Math.random();
    if (r < 0.54) rarity = 'common';
    else if (r < 0.82) rarity = 'rare';
    else rarity = 'epic';
    pool = CARDS_DATA.filter(c => c.rarity === rarity);
  }
  const pick = pool[Math.floor(Math.random() * pool.length)] || CARDS_DATA[0];
  const isNew = !(ownedCards[pick.id] > 0);
  ownedCards[pick.id] = (ownedCards[pick.id] || 0) + 1;
  return { ...pick, isNew, pityBefore, pityAfter: gachaPity, legendaryChance };
}
function doGachaPull(count) {
  const cost = count === 10 ? 1600 : 160;
  if (coins < cost) { sfx('bad'); $('#cardsMsg').textContent = `Necesitás ${cost} fichas para hacer una tirada x${count}.`; return; }
  setCoins(coins - cost);
  const pulled = [];
  for (let i = 0; i < count; i++) {
    const card=rollGachaCard(); pulled.push(card);
    gachaTotalPulls += 1;
    gachaHistory.unshift({sequence:gachaTotalPulls,at:Date.now(),id:card.id,name:card.name,rarity:card.rarity,isNew:card.isNew,pityBefore:card.pityBefore,pityAfter:card.pityAfter});
  }
  gachaHistory=gachaHistory.slice(0,250);
  try{localStorage.setItem(GACHA_HISTORY_KEY,JSON.stringify(gachaHistory));localStorage.setItem('vevoGachaTotalPullsV1',String(gachaTotalPulls));}catch{}
  renderGachaHistory();
  lastPulledIds = new Set(pulled.map(c => c.id));
  for(const c of pulled)if(c.isNew)lastNewCardIds.add(String(c.id));
  try{localStorage.setItem(NEW_CARDS_KEY,JSON.stringify([...lastNewCardIds]));}catch{}

  const hasLegendary = pulled.some(c => c.rarity === 'legendary');
  const stage = $('#gachaPullStage');
  const pullTitle = $('#gachaPullTitle');
  const pullGrid = $('#gachaPullGrid');
  if (gachaHideTimer) { clearTimeout(gachaHideTimer); gachaHideTimer = null; }
  stage.classList.remove('has-legendary', 'pulling', 'legendary-charging', 'legendary-swipe-ready', 'legendary-impact');
  void stage.offsetWidth;
  stage.classList.add('open', 'pulling');
  pullGrid.classList.toggle('is-single', count === 1);

  const best = pulled.reduce((a, b) => RARITY_RANK[b.rarity] > RARITY_RANK[a.rarity] ? b : a, pulled[0]);
  const revealCards = () => {
    stage.classList.remove('legendary-charging');
    stage.classList.toggle('has-legendary', hasLegendary);
    if (pullTitle) {
      pullTitle.innerHTML = hasLegendary
        ? '✦ ¡CARTA LEGENDARIA! ✦'
        : 'RESULTADO DE LA TIRADA · GUARDADAS EN EL ÁLBUM';
      pullTitle.style.color = hasLegendary ? 'var(--gold)' : '';
    }
    pullGrid.innerHTML = pulled.map((c, idx) => {
      const starsText = '★'.repeat(Number(c.stars) || 3);
      const badge = c.rarity === 'legendary' ? `${starsText} LEGENDARIA` : `${starsText} ${c.rarity.toUpperCase()}`;
      return `<div class="gacha-pull-card ${c.rarity} ${c.isNew?'is-new-card':''}" style="animation-delay:${idx * (hasLegendary ? 100 : 55)}ms">
        ${c.isNew?'<span class="card-new-pill">NUEVO</span>':''}<div class="mono" style="font-size:9px;color:${c.rarity === 'legendary' ? 'var(--gold)' : ''}">${badge}</div>
        <div class="tcard-art" style="margin-top:6px">${renderCardImg(c, false, 'gacha-eager')}</div>
        <div style="font:600 13px var(--display);margin-top:6px;text-transform:uppercase">${c.name}</div>
        <p class="tcard-desc" style="margin-top:4px;min-height:auto">${c.desc}</p>
      </div>`;
    }).join('');
  };

  if (hasLegendary) {
    // Primero se crea tensión; la carta permanece oculta hasta el golpe de revelación.
    stage.classList.add('legendary-charging');
    if (pullTitle) {
      pullTitle.textContent = '⚡ ¡UNA ENERGÍA EXTRAORDINARIA…! ⚡';
      pullTitle.style.color = '#ffe6a0';
    }
    pullGrid.innerHTML = '<div class="gacha-legendary-warning"><span class="legendary-sigil" aria-hidden="true">✦</span><strong>EL SOBRE ESTÁ LIBERANDO SU PODER</strong><span class="legendary-warning-sub">LA CARTA ESTÁ LISTA PARA SER REVELADA</span><div class="legendary-swipe-control"><label for="legendarySwipeRange">DESLIZÁ PARA REVELAR</label><input id="legendarySwipeRange" type="range" min="0" max="100" value="0" step="1" aria-label="Deslizá hacia la derecha para revelar la carta legendaria"><span>ARRASTRÁ →</span></div></div>';
    stage.classList.add('legendary-swipe-ready');
    playTone(196, 0.42, 'sawtooth', 0.035, 0);
    playTone(293.66, 0.48, 'triangle', 0.04, 0.28);
    playTone(440, 0.55, 'sine', 0.045, 0.58);
    const range=$('#legendarySwipeRange');
    let legendaryRevealed=false;
    const triggerReveal=()=>{
      if(legendaryRevealed||Number(range?.value||0)<96)return;
      legendaryRevealed=true;range.disabled=true;
      stage.classList.remove('legendary-charging','legendary-swipe-ready');stage.classList.add('legendary-impact');
      revealCards();playTone(587.33,.22,'triangle',.04,0);playTone(880,.26,'sine',.04,.12);playTone(1174.66,.45,'sine',.045,.25);
      setTimeout(()=>stage.classList.remove('legendary-impact'),380);
    };
    range?.addEventListener('input',triggerReveal,{passive:true});
    range?.focus({preventScroll:true});
    gachaHideTimer=null;
  } else {
    revealCards();
    sfx(best.rarity === 'epic' ? 'win' : 'coin');
  }

  $('#cardsMsg').textContent = hasLegendary
    ? `¡El sobre contiene una carta legendaria! Deslizá manualmente para revelar el resultado.`
    : count === 10
      ? `¡Multi x10 completada! Mejor carta: ${best.name} (${best.rarity.toUpperCase()}). Cerrá el panel cuando quieras.`
      : `¡Tirada x1! Te salió ${best.name} (${best.rarity.toUpperCase()}). Cerrá el panel cuando quieras.`;
  saveCards();
  window.dispatchEvent(new CustomEvent('thez:gacha-pull', { detail: { count } }));
}
function closePullStage() {
  const stage = $('#gachaPullStage');
  const pullGrid = $('#gachaPullGrid');
  if (gachaHideTimer) {
    clearTimeout(gachaHideTimer);
    gachaHideTimer = null;
  }
  if (stage) stage.classList.remove('open', 'has-legendary', 'legendary-charging', 'legendary-swipe-ready', 'legendary-impact', 'pulling');
  if (pullGrid) { pullGrid.innerHTML = ''; pullGrid.classList.remove('is-single'); }
  lastPulledIds = new Set();
  sfx('tap');
  renderCards();
}

const closePullStageBtn = $('#closePullStageBtn');
if (closePullStageBtn) closePullStageBtn.onclick = closePullStage;
$$('#cardRarityFilters [data-rarity]').forEach(btn => {
  btn.onclick = () => {
    cardsRarityFilter = btn.dataset.rarity || 'all';
    cardsPage = 0;
    $$('#cardRarityFilters [data-rarity]').forEach(b => b.classList.toggle('active', b === btn));
    sfx('tap');
    renderCards();
  };
});

function markCardSeen(id){
  if(!lastNewCardIds.delete(String(id)))return;
  try{localStorage.setItem(NEW_CARDS_KEY,JSON.stringify([...lastNewCardIds]));}catch{}
  renderCards();renderProfileGallery();
}
$('#cardsGrid')?.addEventListener('click',e=>{const card=e.target.closest('[data-card-id]');if(card)markCardSeen(card.dataset.cardId);});
$('#profileGalleryGrid')?.addEventListener('click',e=>{const card=e.target.closest('[data-card-id]');if(card)markCardSeen(card.dataset.cardId);});

renderGachaHistory();
$('#pullOneBtn').onclick = () => doGachaPull(1);
$('#pullTenBtn').onclick = () => doGachaPull(10);
$('#sellDupesBtn').onclick = () => {
  let total = 0, sold = 0;
  CARDS_DATA.forEach(c => {
    const qty = ownedCards[c.id] || 0;
    if (qty > 1) {
      const dupes = qty - 1;
      sold += dupes;
      total += dupes * c.sell;
      ownedCards[c.id] = 1;
    }
  });
  if (sold > 0) {
    setCoins(coins + total);
    sfx('coin');
    $('#cardsMsg').textContent = `Vendiste ${sold} repetida(s) por +${total} fichas.`;
    saveCards();
  } else {
    $('#cardsMsg').textContent = 'No tenés cartas repetidas para vender.';
  }
};
renderCards();

/* --- TIENDA VEVO (THEZOS) --- */
const EXCHANGE_COINS_COST = 5000;
const EXCHANGE_THEZOS_GAIN = 100;

const SHOP_TEMP_BADGES_KEY='vevoTemporaryShopBadgesV1';
function readShopPlaques(){
  let list=[];try{list=JSON.parse(localStorage.getItem(SHOP_TEMP_BADGES_KEY)||'[]');}catch{}
  if(!Array.isArray(list))list=[];
  const now=Date.now(),active=list.filter(x=>Number(x.expiresAt)>now);
  if(active.length!==list.length){try{localStorage.setItem(SHOP_TEMP_BADGES_KEY,JSON.stringify(active));}catch{}}
  return active;
}
function migrateLegacyShopPlaques(){
  let inventory=[];try{inventory=JSON.parse(localStorage.getItem('thezInventory')||'[]');}catch{}
  if(!Array.isArray(inventory))return;
  const legacy=inventory.filter(x=>x?.source==='thezos-shop'&&x.kind==='badge');
  if(!legacy.length)return;
  const active=readShopPlaques();
  legacy.forEach((item,index)=>{const shopItemId=item.shopItemId||`legacy-${String(item.id||index).replace(/[^a-z0-9_-]/gi,'')}`;const existing=active.find(x=>x.shopItemId===shopItemId);const row={id:item.id,name:item.name,rarity:item.rarity||'rare',icon:item.icon||'✦',shopItemId,expiresAt:Number(item.expiresAt)||Date.now()+86400000};if(existing)Object.assign(existing,row);else active.push(row);});
  localStorage.setItem(SHOP_TEMP_BADGES_KEY,JSON.stringify(active));
  localStorage.setItem('thezInventory',JSON.stringify(inventory.filter(x=>x?.source!=='thezos-shop')));
}
function addShopPlaque(item){
  const active=readShopPlaques(),expiresAt=Date.now()+86400000,rarity=item.price>=1200?'legendary':item.price>=500?'epic':item.price>=250?'rare':'common';
  let plaque=active.find(x=>x.shopItemId===item.id);
  if(plaque){plaque.expiresAt=expiresAt;plaque.rarity=rarity;plaque.name=item.profileBadge;plaque.icon=item.ico;}
  else active.push({id:`shop-plaque-${item.id}`,shopItemId:item.id,name:item.profileBadge,rarity,icon:item.ico,expiresAt});
  localStorage.setItem(SHOP_TEMP_BADGES_KEY,JSON.stringify(active));
  window.dispatchEvent(new CustomEvent('thez:shop-plaque-updated'));
}
function renderProfileShopBadges() {
  migrateLegacyShopPlaques();
  if (typeof window.vevoApplyCosmetics === 'function') window.vevoApplyCosmetics();
  const shelf=$('#profileBannerShopBadges');if(!shelf)return;
  const plaques=readShopPlaques();
  shelf.innerHTML=plaques.map(x=>`<span class="profile-banner-badge shop-temporary-badge rarity-${String(x.rarity||'common').replace(/[^a-z]/g,'')}" title="${String(x.name||'Placa temporal').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))} · ${Math.max(1,Math.ceil((Number(x.expiresAt)-Date.now())/3600000))} h restantes"><span class="shop-badge-symbol">${x.icon||'✦'}</span></span>`).join('');
  shelf.hidden=!plaques.length;
}

function saveThezosState() {
  localStorage.setItem(SHOP_THEZOS_KEY, String(thezos));
  try { localStorage.setItem(SHOP_HISTORY_KEY, JSON.stringify(shopHistory)); } catch {}
}

function renderVevoShop() {
  const thezosEl = $('#shopThezos');
  const coinsEl = $('#shopCoins');
  const grid = $('#vevoShopGrid');
  const countEl = $('#shopRedeemedCount');
  const histEl = $('#shopHistoryList');
  if (thezosEl) thezosEl.textContent = thezos;
  if (coinsEl) coinsEl.textContent = coins;
  if (countEl) countEl.textContent = `${shopHistory.length} premio${shopHistory.length === 1 ? '' : 's'}`;

  if (grid) {
    grid.innerHTML = VEVO_SHOP_ITEMS.map(item => `
      <div class="tcard ${item.price > 1000 ? 'legendary' : item.price >= 500 ? 'epic' : 'rare'} owned" style="text-align:left;justify-content:space-between">
        <div>
          <div class="tcard-meta"><span>${item.badge}</span><span style="color:var(--green)">${item.price} THEZOS</span></div>
          <div style="font-size:34px;margin:10px 0 4px">${item.ico}</div>
          <h4 style="font-size:20px">${item.name}</h4>
          <p class="tcard-desc" style="margin-top:6px;min-height:42px">${item.desc}</p>
        </div>
        <button class="btn primary" type="button" data-buy-shop="${item.id}" style="width:100%;margin-top:8px">
          Canjear (${item.price} THEZOS)
        </button>
      </div>
    `).join('');

    grid.querySelectorAll('[data-buy-shop]').forEach(btn => {
      btn.onclick = () => {
        const item = VEVO_SHOP_ITEMS.find(x => x.id === btn.dataset.buyShop);
        if (!item) return;
        if (thezos < item.price) {
          sfx('bad');
          if ($('#shopMsg')) $('#shopMsg').textContent = `No te alcanzan los THEZOS para "${item.name}". Necesitás ${item.price} THEZOS.`;
          return;
        }
        thezos -= item.price;
        if(item.id!=='saludo_directo'&&item.id!=='cofre_cartas'&&item.profileBadge){
          // Placa automática temporal: se renderiza en el banner, no entra al inventario ni puede quitarse.
          addShopPlaque(item);
        }
        if (item.id === 'cofre_cartas') {
          setCoins(coins + 1600);
        }
        const dateLabel = new Date().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        shopHistory.unshift({ id: item.id, name: item.name, price: item.price, ico: item.ico, date: dateLabel, expiresAt: Date.now()+86400000 });
        if (shopHistory.length > 20) shopHistory = shopHistory.slice(0, 20);
        saveThezosState();
        sfx('win');
        showToast(`✨ Canjeaste: ${item.name}`);
        if ($('#shopMsg')) {
          $('#shopMsg').textContent = item.id === 'saludo_directo'
            ? `Canje confirmado. Coordiná con Thez tu elección del próximo título.`
            : item.id === 'cofre_cartas'
              ? `¡Canjeaste "${item.name}"! Se sumaron +1600 fichas para tus tiradas.`
              : `¡Canjeaste "${item.name}" por ${item.price} THEZOS! La recompensa quedó registrada en tu historial.`;
        }
        renderVevoShop();
        renderProfileShopBadges();
      };
    });
  }

  if (histEl) {
    if (!shopHistory.length) {
      histEl.textContent = 'Todavía no canjeaste premios en la tienda.';
    } else {
      histEl.innerHTML = shopHistory.map(h =>
        `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dashed var(--line)"><span>${h.ico} ${h.name}</span><span style="color:var(--muted)">-${h.price} THEZOS · ${h.date} · ${Number(h.expiresAt)>Date.now()?'VIGENTE':'EXPIRADO'}</span></div>`
      ).join('');
    }
  }
}

const exchangeThezosBtn = $('#exchangeThezosBtn');
if (exchangeThezosBtn) {
  exchangeThezosBtn.onclick = () => {
    if (coins < EXCHANGE_COINS_COST) {
      sfx('bad');
      if ($('#shopMsg')) $('#shopMsg').textContent = `Necesitás ${EXCHANGE_COINS_COST} fichas para canjear ${EXCHANGE_THEZOS_GAIN} THEZOS.`;
      return;
    }
    setCoins(coins - EXCHANGE_COINS_COST);
    thezos += EXCHANGE_THEZOS_GAIN;
    saveThezosState();
    sfx('coin');
    showToast(`+${EXCHANGE_THEZOS_GAIN} THEZOS acreditados`);
    if ($('#shopMsg')) $('#shopMsg').textContent = `¡Canje exitoso! Convertiste ${EXCHANGE_COINS_COST} fichas en +${EXCHANGE_THEZOS_GAIN} THEZOS.`;
    renderVevoShop();
  };
}
window.vevoSetThezos = value => { thezos=Math.max(0,Math.floor(Number(value)||0));saveThezosState();renderVevoShop(); };
window.addEventListener('thez:inventory-updated',renderProfileShopBadges);
window.addEventListener('thez:shop-plaque-updated',renderProfileShopBadges);
renderVevoShop();
renderProfileShopBadges();
window.setInterval(renderProfileShopBadges,60000);

window.addEventListener('thez:trophies-updated', () => { if (typeof renderProfileUI === 'function') renderProfileUI(); });

;(()=>{window.addEventListener('vevo:arcade-resume',e=>{const tab=e.detail?.tab;if(tab==='catch'&&catchRunning)requestAnimationFrame(catchLoop);if(tab==='simon'&&simonSeq.length){simonSeqToken++;simonPlaying=false;playSimonSeq();}});window.addEventListener('vevo:arcade-pause',e=>{if(e.detail?.tab==='simon'){simonSeqToken++;simonPlaying=false;}});})();
