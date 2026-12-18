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

function playRouletteClack(intensity = 1, delay = 0) {
  if (!audioCtx || !musicOn) return;
  const now = audioCtx.currentTime + delay;
  const len = Math.floor(audioCtx.sampleRate * 0.032);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
  }
  const noise = audioCtx.createBufferSource();
  noise.buffer = buf;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1650 + intensity * 750, now);
  filter.Q.setValueAtTime(3.6, now);

  const g = audioCtx.createGain();
  const peak = Math.max(0.008, Math.min(0.09, 0.055 * intensity));
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

  noise.connect(filter);
  filter.connect(g);
  g.connect(audioCtx.destination);
  noise.start(now);
  noise.stop(now + 0.035);

  const body = audioCtx.createOscillator();
  const bodyGain = audioCtx.createGain();
  body.type = 'sine';
  body.frequency.setValueAtTime(420 + intensity * 190, now);
  body.frequency.exponentialRampToValueAtTime(145, now + 0.024);
  bodyGain.gain.setValueAtTime(0.022 * intensity, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
  body.connect(bodyGain);
  bodyGain.connect(audioCtx.destination);
  body.start(now);
  body.stop(now + 0.032);
}

function playRouletteWinChime(isGreen = false) {
  if (!audioCtx || !musicOn) return;
  const notes = isGreen ? [880, 1174.66, 1567.98, 2093.0] : [783.99, 1046.5, 1318.5];
  notes.forEach((freq, i) => {
    const start = audioCtx.currentTime + i * 0.09;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.038, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(start);
    o.stop(start + 0.6);
  });
}

function playRouletteLoseThud() {
  if (!audioCtx || !musicOn) return;
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(155, now);
  o.frequency.exponentialRampToValueAtTime(68, now + 0.28);
  g.gain.setValueAtTime(0.035, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(now);
  o.stop(now + 0.35);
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
    jackpot:[[523.25, 0.14, 'triangle', 0.032], [659.25, 0.14, 'triangle', 0.032, 0.1], [783.99, 0.16, 'triangle', 0.032, 0.2], [1046.5, 0.36, 'sine', 0.035, 0.31]]
  };
  (map[kind] || map.tap).forEach(args => playTone(...args));
}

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
  coins = Math.max(0, Math.floor(n));
  localStorage.vevoCoins = coins;
  const setText = (sel, val) => {
    const el = $(sel);
    if (el) el.textContent = val;
  };
  setText('#walletCoins', coins);
  setText('#cardCoins', coins);
  setText('#betBalance', coins);
  setText('#shopCoins', coins);
}
function addScore(pts) {
  globalScore += pts;
  localStorage.vevoGlobalScore = globalScore;
  const gs = $('#globalScore');
  if (gs) gs.textContent = globalScore;
  if (profileStore && Array.isArray(profileStore.profiles) && profileStore.profiles.length && typeof syncActiveProfileProgress === 'function') {
    syncActiveProfileProgress();
  }
}
setCoins(coins);
addScore(0);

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
  { id: 'roulette_luck', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-wheel.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Crupier del Club', desc: 'Ganá al menos 3 tiradas en la Ruleta VEVO.', reward: 140, check: p => (p.stats.rouletteWins || 0) >= 3 },
  { id: 'suika_chef', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Maestro Suika', desc: 'Llegá a 350+ puntos en Suika VEVO.', reward: 220, check: p => (p.stats.suikaBest || 0) >= 350 },
  { id: 'card_hunter', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cards.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Coleccionista', desc: 'Desbloqueá 15 o más cartas únicas.', reward: 240, check: p => (p.stats.uniqueCards || 0) >= 15 },
  { id: 'card_vault', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-vault.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Archivo VEVO', desc: 'Desbloqueá 35 o más cartas únicas.', reward: 450, check: p => (p.stats.uniqueCards || 0) >= 35 },
  { id: 'roulette_streak', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-dice.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Mesa Caliente', desc: 'Ganá 15 tiradas en la Ruleta VEVO.', reward: 320, check: p => (p.stats.rouletteWins || 0) >= 15 },
  { id: 'simon_master', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Reflejo After Dark', desc: 'Alcanzá la ronda 20 en Simón VEVO.', reward: 400, check: p => (p.stats.simonBest || 0) >= 20 },
  { id: 'suika_legend', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-melon.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Titán de la Fusión', desc: 'Llegá a 800+ puntos en Suika VEVO.', reward: 520, check: p => (p.stats.suikaBest || 0) >= 800 },
  { id: 'score_1k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cup.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Leyenda After Dark', desc: 'Alcanzá 3.500 de Score Global.', reward: 650, check: p => (p.stats.globalScore || 0) >= 3500 },
  { id: 'mate_titan', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-mate.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Termo Eterno', desc: 'Sumá 180+ puntos en Atrapá el Mate.', reward: 320, check: p => (p.stats.catchBest || 0) >= 180 },
  { id: 'mate_god', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-crown.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Señor del Mate', desc: 'Sumá 320+ puntos en Atrapá el Mate.', reward: 580, check: p => (p.stats.catchBest || 0) >= 320 },
  { id: 'simon_god', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Orquesta VEVO', desc: 'Alcanzá la ronda 30 en Simón VEVO.', reward: 700, check: p => (p.stats.simonBest || 0) >= 30 },
  { id: 'roulette_vip', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-gem.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Mesa VIP', desc: 'Ganá 35 tiradas en la Ruleta VEVO.', reward: 620, check: p => (p.stats.rouletteWins || 0) >= 35 },
  { id: 'suika_god', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Rey de la Sandía', desc: 'Llegá a 1.500+ puntos en Suika VEVO.', reward: 900, check: p => (p.stats.suikaBest || 0) >= 1500 },
  { id: 'card_master', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-star.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Curador Supremo', desc: 'Desbloqueá 45 o más cartas únicas.', reward: 780, check: p => (p.stats.uniqueCards || 0) >= 45 },
  { id: 'card_full', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-galaxy.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Álbum Completo', desc: 'Desbloqueá las 50 cartas del archivo.', reward: 1200, check: p => (p.stats.uniqueCards || 0) >= 50 },
  { id: 'score_8k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-fire.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Inmortal del Club', desc: 'Alcanzá 8.000 de Score Global.', reward: 1100, check: p => (p.stats.globalScore || 0) >= 8000 },
  { id: 'score_15k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cup.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Fuera de Órbita', desc: 'Alcanzá 15.000 de Score Global.', reward: 1600, check: p => (p.stats.globalScore || 0) >= 15000 },
  { id: 'mate_legend', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-mate.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Caldera Infinita', desc: 'Sumá 500+ puntos en Atrapá el Mate.', reward: 950, check: p => (p.stats.catchBest || 0) >= 500 },
  { id: 'simon_legend', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Virtuoso del Beat', desc: 'Alcanzá la ronda 40 en Simón VEVO.', reward: 1050, check: p => (p.stats.simonBest || 0) >= 40 },
  { id: 'roulette_king', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-wheel.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Dueño del Casino', desc: 'Ganá 60 tiradas en la Ruleta VEVO.', reward: 1000, check: p => (p.stats.rouletteWins || 0) >= 60 },
  { id: 'suika_mythic', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Cosmos Frutal', desc: 'Llegá a 2.500+ puntos en Suika VEVO.', reward: 1350, check: p => (p.stats.suikaBest || 0) >= 2500 },
  { id: 'card_vets', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cards.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Guardián del Lore', desc: 'Desbloqueá 25 o más cartas únicas.', reward: 340, check: p => (p.stats.uniqueCards || 0) >= 25 },
  { id: 'score_25k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-star.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Soberano Nocturno', desc: 'Alcanzá 25.000 de Score Global.', reward: 2200, check: p => (p.stats.globalScore || 0) >= 25000 },
  { id: 'score_40k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-crown.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Mito del After Dark', desc: 'Alcanzá 40.000 de Score Global.', reward: 3000, check: p => (p.stats.globalScore || 0) >= 40000 },
  { id: 'mate_astral', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-mate.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Mate Astral', desc: 'Sumá 750+ puntos en Atrapá el Mate.', reward: 1400, check: p => (p.stats.catchBest || 0) >= 750 },
  { id: 'simon_astral', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-bolt.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Sintetizador VEVO', desc: 'Alcanzá la ronda 50 en Simón VEVO.', reward: 1500, check: p => (p.stats.simonBest || 0) >= 50 },
  { id: 'roulette_mythic', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-gem.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Banca del Club', desc: 'Ganá 90 tiradas en la Ruleta VEVO.', reward: 1450, check: p => (p.stats.rouletteWins || 0) >= 90 },
  { id: 'suika_eternal', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-melon.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Cosecha Eterna', desc: 'Llegá a 4.000+ puntos en Suika VEVO.', reward: 1900, check: p => (p.stats.suikaBest || 0) >= 4000 },
  { id: 'card_epic_club', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-vault.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Círculo Épico', desc: 'Desbloqueá 40 o más cartas únicas.', reward: 600, check: p => (p.stats.uniqueCards || 0) >= 40 },
  { id: 'score_60k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-galaxy.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Eco de Medianoche', desc: 'Alcanzá 60.000 de Score Global.', reward: 3800, check: p => (p.stats.globalScore || 0) >= 60000 },
  { id: 'score_85k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-cup.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Amanecer VEVO', desc: 'Alcanzá 85.000 de Score Global.', reward: 4800, check: p => (p.stats.globalScore || 0) >= 85000 },
  { id: 'mate_omega', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-crown.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Omega del Mate', desc: 'Sumá 1.100+ puntos en Atrapá el Mate.', reward: 2100, check: p => (p.stats.catchBest || 0) >= 1100 },
  { id: 'suika_omega', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-suika.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Singularity Suika', desc: 'Llegá a 6.500+ puntos en Suika VEVO.', reward: 2600, check: p => (p.stats.suikaBest || 0) >= 6500 },
  { id: 'score_120k', ico: '<img class="ui-svg-icon lg" src="assets/icons/trophy-fire.svg" alt="" onerror="this.style.display=\'none\'">', name: 'Deidad del Archivo', desc: 'Alcanzá 120.000 de Score Global.', reward: 6500, check: p => (p.stats.globalScore || 0) >= 120000 }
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
} catch {
  shopHistory = [];
}
const VEVO_SHOP_ITEMS = [
  { id: 'saludo_directo', ico: '🎙️', name: 'Cambiar el Título del Directo', price: 150, badge: 'COMUNIDAD', profileBadge: 'VOZ DEL CHAT', desc: 'Podes elegir el titulo de 3 directo.' },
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
let favoriteCardId = localStorage.getItem(FAVORITE_CARD_KEY) || '';
let isEditingProfile = localStorage.getItem('vevoProfileSaved') !== '1';
let profileViewTab = 'main';
let trophiesPage = 0;
const TROPHIES_TOTAL_PAGES = 6;

const CARDS_DATA = [
  { id: 'c01', name: 'Thez After', rarity: 'common', stars: 3, img: 'assets/cards/c01.png', desc: 'La pose clásica de medianoche cuando arranca el stream.', sell: 12 },
  { id: 'c02', name: 'Mate de Medianoche', rarity: 'common', stars: 3, img: 'assets/cards/c02.png', desc: 'Combustible oficial para aguantar hasta las 4 AM.', sell: 12 },
  { id: 'c03', name: 'Saiyan en Stream', rarity: 'common', stars: 3, img: 'assets/cards/c03.png', desc: 'Ki cargado al máximo antes de entrar a rankeds.', sell: 12 },
  { id: 'c04', name: 'Chat en Llamas', rarity: 'common', stars: 3, img: 'assets/cards/c04.png', desc: 'El chat spameando emotes sin ningún tipo de piedad.', sell: 12 },
  { id: 'c05', name: 'Auriculares VEVO', rarity: 'common', stars: 3, img: 'assets/cards/c05.png', desc: 'Aislación sonora para no escuchar el caos exterior.', sell: 14 },
  { id: 'c06', name: 'Café Frío del Lunes', rarity: 'common', stars: 3, img: 'assets/cards/c06.png', desc: 'Quedó olvidado desde el primer mapa.', sell: 14 },
  { id: 'c07', name: 'Teclado Mecánico', rarity: 'common', stars: 3, img: 'assets/cards/c07.png', desc: 'Switches rojos que suenan en todo el barrio.', sell: 14 },
  { id: 'c08', name: 'Pantalla de Espera', rarity: 'common', stars: 3, img: 'assets/cards/c08.png', desc: 'Lo-fi suave mientras se acomoda el audio.', sell: 14 },
  { id: 'c09', name: 'Modo Lurker', rarity: 'common', stars: 3, img: 'assets/cards/c09.png', desc: 'Mirando en silencio desde la segunda pestaña.', sell: 14 },
  { id: 'c10', name: 'Ping Alto 180ms', rarity: 'common', stars: 3, img: 'assets/cards/c10.png', desc: 'El lag siempre aparece en la última jugada.', sell: 14 },
  { id: 'c11', name: 'Nota de Voz Larga', rarity: 'common', stars: 3, img: 'assets/cards/c11.png', desc: 'Empezaba como anécdota y duraba siete minutos.', sell: 16 },
  { id: 'c12', name: 'Sub Alerta Express', rarity: 'common', stars: 3, img: 'assets/cards/c12.png', desc: 'Llegó justo cuando había un momento tenso.', sell: 16 },
  { id: 'c13', name: 'Silla Gamer Crujiente', rarity: 'common', stars: 3, img: 'assets/cards/c13.png', desc: 'Reclinarla atrás ya es una decisión de riesgo.', sell: 16 },
  { id: 'c14', name: 'Micrófono en Mute', rarity: 'common', stars: 3, img: 'assets/cards/c14.png', desc: 'Hablando tres minutos con el rojo encendido.', sell: 16 },
  { id: 'c15', name: 'Pausa para Agua', rarity: 'common', stars: 3, img: 'assets/cards/c15.png', desc: 'Hidratación obligatoria entre partidas.', sell: 16 },

  { id: 'c16', name: 'Milanesa Legendaria', rarity: 'rare', stars: 4, img: 'assets/cards/c16.png', desc: 'Crujiente por fuera, tierna por dentro y con limón.', sell: 28 },
  { id: 'c17', name: 'Modo Co-Op', rarity: 'rare', stars: 4, img: 'assets/cards/c17.png', desc: 'Coordinación dudosa pero risas garantizadas.', sell: 28 },
  { id: 'c18', name: 'Alfajor Nocturno', rarity: 'rare', stars: 4, img: 'assets/cards/c18.png', desc: 'Dulce de leche extra para el remate del directo.', sell: 28 },
  { id: 'c19', name: 'Clip Viral 2AM', rarity: 'rare', stars: 4, img: 'assets/cards/c19.png', desc: 'Recorte perfecto que rompió el feed al día siguiente.', sell: 30 },
  { id: 'c20', name: 'Radar de Lore', rarity: 'rare', stars: 4, img: 'assets/cards/c20.png', desc: 'Detecta cualquier teoría oculta en segundos.', sell: 30 },
  { id: 'c21', name: 'Doble Crítico', rarity: 'rare', stars: 4, img: 'assets/cards/c21.png', desc: 'Suerte improbable en el peor momento del rival.', sell: 30 },
  { id: 'c22', name: 'Cámara Inclinada', rarity: 'rare', stars: 4, img: 'assets/cards/c22.png', desc: 'Ángulo holandés nacido de un golpe en el escritorio.', sell: 30 },
  { id: 'c23', name: 'Playlist Retro', rarity: 'rare', stars: 4, img: 'assets/cards/c23.png', desc: 'Temas que desbloquean recuerdos de infancia.', sell: 32 },
  { id: 'c24', name: 'Escudo de Mods', rarity: 'rare', stars: 4, img: 'assets/cards/c24.png', desc: 'Limpieza instantánea ante cualquier spam.', sell: 32 },
  { id: 'c25', name: 'Tarde de Debate', rarity: 'rare', stars: 4, img: 'assets/cards/c25.png', desc: 'Tier lists polémicas que dividen al club.', sell: 32 },
  { id: 'c26', name: 'Combo de Chistes', rarity: 'rare', stars: 4, img: 'assets/cards/c26.png', desc: 'Tan malos que vuelven a dar risa.', sell: 32 },
  { id: 'c27', name: 'Mapa Sin Brújula', rarity: 'rare', stars: 4, img: 'assets/cards/c27.png', desc: 'Caminando en círculos con total seguridad.', sell: 34 },
  { id: 'c28', name: 'Fernet con Hielo', rarity: 'rare', stars: 4, img: 'assets/cards/c28.png', desc: 'Proporción exacta para brindar por el chat.', sell: 34 },
  { id: 'c29', name: 'Final Alternativo', rarity: 'rare', stars: 4, img: 'assets/cards/c29.png', desc: 'Cuando decidís ignorar la guía principal.', sell: 34 },
  { id: 'c30', name: 'Flashback de Torneo', rarity: 'rare', stars: 4, img: 'assets/cards/c30.png', desc: 'La jugada que todos recuerdan en el Discord.', sell: 34 },

  { id: 'c31', name: 'Radio Fantasma', rarity: 'epic', stars: 4, img: 'assets/cards/c31.png', desc: 'Frecuencia oculta que solo suena de madrugada.', sell: 55 },
  { id: 'c32', name: 'Daxter Ottsel', rarity: 'epic', stars: 4, img: 'assets/cards/c32.png', desc: 'Energía desbordante y cero sentido del peligro.', sell: 55 },
  { id: 'c33', name: 'Cápsula Saiyan', rarity: 'epic', stars: 4, img: 'assets/cards/c33.png', desc: 'Tecnología de bolsillo lista para el despliegue.', sell: 58 },
  { id: 'c34', name: 'Neón Carmesí', rarity: 'epic', stars: 4, img: 'assets/cards/c34.png', desc: 'Reflejos rojos sobre asfalto mojado.', sell: 58 },
  { id: 'c35', name: 'Crónica del Ocaso', rarity: 'epic', stars: 4, img: 'assets/cards/c35.png', desc: 'El último bloque antes de cerrar transmisiones.', sell: 60 },
  { id: 'c36', name: 'Voz de Ultratumba', rarity: 'epic', stars: 4, img: 'assets/cards/c36.png', desc: 'Filtro dramático para contar historias de terror.', sell: 60 },
  { id: 'c37', name: 'Arco de Redención', rarity: 'epic', stars: 4, img: 'assets/cards/c37.png', desc: 'Remontada épica cuando nadie apostaba un peso.', sell: 62 },
  { id: 'c38', name: 'Sello del Club', rarity: 'epic', stars: 4, img: 'assets/cards/c38.png', desc: 'Emblema reservado para los veteranos del canal.', sell: 62 },
  { id: 'c39', name: 'Espejo de Dimensiones', rarity: 'epic', stars: 4, img: 'assets/cards/c39.png', desc: 'Donde cada decisión crea un directo distinto.', sell: 65 },
  { id: 'c40', name: 'Reliquia de Código', rarity: 'epic', stars: 4, img: 'assets/cards/c40.png', desc: 'Un script antiguo que sigue funcionando por fe.', sell: 65 },

  { id: 'c41', name: 'Thez Supremo', rarity: 'legendary', stars: 5, img: 'assets/cards/c41.png', desc: 'Edición conmemorativa de máxima rareza.', sell: 140 },
  { id: 'c42', name: 'Eclipse VEVO', rarity: 'legendary', stars: 5, img: 'assets/cards/c42.png', desc: 'Cuando la luna cubre el escenario principal.', sell: 145 },
  { id: 'c43', name: 'Trono', rarity: 'legendary', stars: 5, img: 'assets/cards/c43.png', desc: 'Dominio absoluto sobre la madrugada.', sell: 150 },
  { id: 'c44', name: 'Aura VEVO', rarity: 'legendary', stars: 5, img: 'assets/cards/c44.png', desc: 'Reflejos plateados y dorados en estado puro.', sell: 155 },
  { id: 'c45', name: 'Soberano del Mate', rarity: 'legendary', stars: 5, img: 'assets/cards/c45.png', desc: 'El cáliz dorado que nunca se lava.', sell: 160 },
  { id: 'c46', name: 'Catedral de Medianoche', rarity: 'legendary', stars: 5, img: 'assets/cards/c46.png', desc: 'Arquitectura gótica donde resuena el club.', sell: 165 },
  { id: 'c47', name: 'Fénix Carmesí', rarity: 'legendary', stars: 5, img: 'assets/cards/c47.png', desc: 'Renace más fuerte tras cada caída de servidor.', sell: 170 },
  { id: 'c48', name: 'Orbe del Multiverso', rarity: 'legendary', stars: 5, img: 'assets/cards/c48.png', desc: 'Condensa todos los finales del archivo VEVO.', sell: 175 },
  { id: 'c49', name: 'Cronista Eterno', rarity: 'legendary', stars: 5, img: 'assets/cards/c49.png', desc: 'Guarda cada risa y cada clip de la historia.', sell: 180 },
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
  const safeImg = (card.img || '').replace(/"/g, '');
  const fallback = `<div class="tcard-placeholder ${className}">${card.name}<br>${starsText}</div>`.replace(/"/g, '&quot;');
  return `<img src="${safeImg}" alt="${card.name}" class="${className}" loading="lazy" onerror="this.outerHTML='${fallback}'">`;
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
  return localStorage.getItem('vevoProfileSaved') === '1';
}

function updateArcadeLockUI() {
  const overlay = $('#arcadeLockOverlay');
  if (!overlay) return;
  const unlocked = hasSavedProfile();
  overlay.classList.toggle('hidden', unlocked);
  overlay.style.display = unlocked ? 'none' : '';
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
  const prof = getActiveProfile();
  prof.name = ($('#profileNameInput')?.value || '').trim() || 'Invitado';
  prof.emoji = '🦇';
  prof.bio = ($('#profileBioInput')?.value || '').trim();
  const avUrl = ($('#profileAvatarUrl')?.value || '').trim();
  const bnUrl = ($('#profileBannerUrl')?.value || '').trim();
  if (avUrl) prof.avatarUrl = avUrl;
  if (bnUrl) prof.bannerUrl = bnUrl;
  saveProfileStore();
  localStorage.setItem('vevoProfileSaved', '1');
  isEditingProfile = false;
  renderProfileUI();
  updateArcadeLockUI();
  sfx('win');
  showToast(`✅ Perfil "${formatVevoName(prof.name)}" guardado. ¡Arcade desbloqueado!`);
  if ($('#profileMsg')) $('#profileMsg').textContent = `Perfil "${formatVevoName(prof.name)}" guardado. ¡Ya podés jugar en el Arcade!`;
}

if ($('#profileForm')) {
  $('#profileForm').addEventListener('submit', handleProfileSubmit);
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
        rouletteWins: 0,
        suikaBest: 0,
        uniqueCards: 0,
        globalScore: 0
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
          rouletteWins: Number(p.stats?.rouletteWins || 0),
          suikaBest: Number(p.stats?.suikaBest || 0),
          uniqueCards: Number(p.stats?.uniqueCards || 0),
          globalScore: Number(p.stats?.globalScore || 0)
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
  try { localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(profileStore)); } catch {}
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

function syncActiveProfileProgress() {
  const prof = getActiveProfile();
  if (!prof) return;
  const uniqueCards = typeof CARDS_DATA !== 'undefined' && typeof ownedCards !== 'undefined'
    ? CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0).length
    : 0;
  prof.stats = {
    catchBest: Math.max(prof.stats?.catchBest || 0, typeof catchScore !== 'undefined' ? catchScore : 0),
    simonBest: Math.max(prof.stats?.simonBest || 0, typeof simonBest !== 'undefined' ? simonBest : 0),
    rouletteWins: Math.max(prof.stats?.rouletteWins || 0, typeof rouletteWins !== 'undefined' ? rouletteWins : 0),
    suikaBest: Math.max(prof.stats?.suikaBest || 0, typeof suikaScore !== 'undefined' ? suikaScore : 0),
    uniqueCards,
    globalScore: Math.max(prof.stats?.globalScore || 0, globalScore)
  };
  saveProfileStore();
  claimUnlockedTrophyRewards(prof);
  renderProfileUI();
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
  if ($('#profileSimonBest')) $('#profileSimonBest').textContent = prof.stats?.simonBest || 0;

  const isSaved = localStorage.getItem('vevoProfileSaved') === '1';
  const formEl = $('#profileForm');
  const editBtn = $('#editProfileBtn');
  const cancelBtn = $('#cancelEditBtn');
  const gridEl = $('#profileGrid');
  const galleryPanel = $('#profileGalleryPanel');
  const galleryBtn = $('#profileTabGalleryBtn');
  const isGallery = profileViewTab === 'gallery';

  if (galleryPanel) galleryPanel.style.display = isGallery ? '' : 'none';
  if (gridEl) gridEl.style.display = isGallery ? 'none' : '';
  if (galleryBtn) galleryBtn.classList.toggle('primary', isGallery);
  if (formEl) formEl.style.display = (!isGallery && isEditingProfile) ? '' : 'none';
  if (editBtn) editBtn.style.display = (!isGallery && isSaved && !isEditingProfile) ? '' : 'none';
  if (cancelBtn) cancelBtn.style.display = isSaved ? '' : 'none';
  if (gridEl) gridEl.style.gridTemplateColumns = isEditingProfile ? '' : '1fr';

  if (isGallery) renderProfileGallery();

  const grid = $('#trophiesGrid');
  if (grid) {
    let unlockedCount = 0;
    const statuses = TROPHIES.map(t => {
      const ok = Boolean(t.check(prof));
      if (ok) unlockedCount++;
      return { trophy: t, ok };
    });

    const perPage = 6;
    if (trophiesPage >= TROPHIES_TOTAL_PAGES) trophiesPage = TROPHIES_TOTAL_PAGES - 1;
    const slice = statuses.slice(trophiesPage * perPage, (trophiesPage + 1) * perPage);

    grid.innerHTML = slice.map(({ trophy: t, ok }) => {
      const statusText = ok ? (claimedTrophies[t.id] ? '✓ Reclamado' : '✓ Desbloqueado') : 'Bloqueado';
      return `<div class="trophy-card ${ok ? 'unlocked' : ''}">
        <div class="t-ico">${t.ico}</div>
        <b>${t.name}</b>
        <small>${t.desc}</small>
        <span class="t-tag">${statusText} · +${t.reward}F</span>
      </div>`;
    }).join('');
    if ($('#trophyCounter')) $('#trophyCounter').textContent = `${unlockedCount} / ${TROPHIES.length}`;

    const tabsEl = $('#trophiesTabs');
    if (tabsEl) {
      const pagesHtml = Array.from({ length: TROPHIES_TOTAL_PAGES }, (_, i) =>
        `<button class="cards-tab ${i === trophiesPage ? 'active' : ''}" type="button" data-tpage="${i}" aria-current="${i === trophiesPage ? 'page' : 'false'}">${i + 1}</button>`
      ).join('');
      const nextHtml = `<button class="cards-tab next-btn" type="button" data-tnext="1" ${trophiesPage >= TROPHIES_TOTAL_PAGES - 1 ? 'disabled' : ''}>Siguiente &rsaquo;</button>`;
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
          if (trophiesPage < TROPHIES_TOTAL_PAGES - 1) {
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

if ($('#profileForm')) {
  $('#profileForm').onsubmit = e => {
    e.preventDefault();
    const prof = getActiveProfile();
    prof.name = ($('#profileNameInput').value || '').trim() || 'Invitado';
    prof.emoji = '🦇';
    prof.bio = ($('#profileBioInput').value || '').trim();
    const avUrl = ($('#profileAvatarUrl').value || '').trim();
    const bnUrl = ($('#profileBannerUrl').value || '').trim();
    if (avUrl) prof.avatarUrl = avUrl;
    if (bnUrl) prof.bannerUrl = bnUrl;
    saveProfileStore();
    localStorage.setItem('vevoProfileSaved', '1');
    isEditingProfile = false;
    renderProfileUI();
    sfx('win');
    if ($('#profileMsg')) $('#profileMsg').textContent = `Perfil "${formatVevoName(prof.name)}" guardado.`;
  };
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
    return `<div class="tcard ${c.rarity} owned">
      <div class="tcard-meta"><span>${starsText} ${c.rarity.toUpperCase()}</span><span>x${qty}</span></div>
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
    $$('.arcade-tab').forEach(b => b.classList.remove('active'));
    $$('.game-room').forEach(r => r.classList.remove('active'));
    btn.classList.add('active');
    $('#room-' + btn.dataset.tab).classList.add('active');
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

function playSimonSeq() {
  simonPlaying = true;
  simonStep = 0;
  $('#simonMsg').textContent = 'Observá la secuencia...';
  simonSeq.forEach((idx, i) => {
    setTimeout(() => lightPad(idx, 280), i * 520 + 250);
  });
  setTimeout(() => {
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
const ROULETTE_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
];
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
let rouletteColorPick = 'red';
let rouletteAngle = 0;
let rouletteSpinning = false;
let rouletteWins = Number(localStorage.vevoRouletteWins || 0);
const rouletteWinsEl = $('#rouletteWins');
if (rouletteWinsEl) rouletteWinsEl.textContent = rouletteWins;

function getRouletteColor(num) {
  if (num === 0) return 'green';
  return RED_NUMBERS.has(num) ? 'red' : 'black';
}

function buildRouletteWheel() {
  const wheel = $('#rouletteWheel');
  if (!wheel) return;
  const step = 360 / ROULETTE_ORDER.length;
  const stops = ROULETTE_ORDER.map((num, idx) => {
    const start = (idx * step).toFixed(4);
    const end = ((idx + 1) * step).toFixed(4);
    const color = num === 0 ? '#1e8f61' : (RED_NUMBERS.has(num) ? '#b8293d' : '#1b1922');
    return `${color} ${start}deg ${end}deg`;
  });
  wheel.style.background = `conic-gradient(${stops.join(', ')})`;
}
buildRouletteWheel();

$$('.roulette-color-btn').forEach(btn => {
  btn.onclick = () => {
    $$('.roulette-color-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    rouletteColorPick = btn.dataset.rcolor;
    sfx('tap');
  };
});

const rouletteSpinBtn = $('#rouletteSpinBtn');
if (rouletteSpinBtn) {
  rouletteSpinBtn.onclick = () => {
    if (!requireProfileToPlay()) return;
    if (rouletteSpinning) return;
    const betVal = Math.floor(Number($('#rouletteBetInput').value));
    if (!Number.isFinite(betVal) || betVal < 1) {
      sfx('bad');
      $('#rouletteMsg').textContent = 'Ingresá una apuesta válida de al menos 1 ficha.';
      return;
    }
    if (coins < betVal) {
      sfx('bad');
      $('#rouletteMsg').textContent = `No tenés suficientes fichas (necesitás ${betVal}).`;
      return;
    }

    rouletteSpinning = true;
    hideGameOver($('#room-highlow .game-stage'));
    setCoins(coins - betVal);
    ensureAudio();

    const tickDelays = [
      0, 68, 138, 212, 290, 374, 464, 562, 668, 782,
      906, 1040, 1184, 1338, 1502, 1676, 1858, 2042, 2218, 2365
    ];
    tickDelays.forEach((delay, idx) => {
      setTimeout(() => {
        if (!musicOn) return;
        ensureAudio();
        const progress = idx / (tickDelays.length - 1);
        const intensity = 0.55 + progress * 0.45;
        playRouletteClack(intensity, 0);
      }, delay);
    });
    setTimeout(() => { if (musicOn) { ensureAudio(); playRouletteClack(0.45, 0); } }, 2425);
    const sliceDeg = 360 / ROULETTE_ORDER.length;
    const slotIndex = Math.floor(Math.random() * ROULETTE_ORDER.length);
    const outcomeNum = ROULETTE_ORDER[slotIndex];
    const outcomeColor = getRouletteColor(outcomeNum);
    const slotCenter = slotIndex * sliceDeg + sliceDeg / 2;
    const targetOffset = (360 - slotCenter) % 360;
    const currentMod = ((rouletteAngle % 360) + 360) % 360;
    const delta = ((targetOffset - currentMod) + 360) % 360;
    rouletteAngle += 360 * 5 + delta;

    const wheel = $('#rouletteWheel');
    if (wheel) wheel.style.transform = `rotate(${rouletteAngle}deg)`;
    $('#rouletteMsg').textContent = `Girando... Apostaste ${betVal} fichas al ${rouletteColorPick.toUpperCase()}.`;

    setTimeout(() => {
      const colorLabel = outcomeColor === 'green' ? 'VERDE' : outcomeColor === 'red' ? 'ROJO' : 'NEGRO';
      const centerEl = $('#rouletteResultNum');
      const colorEl = $('#rouletteResultColor');
      if (centerEl) {
        centerEl.textContent = outcomeNum;
        centerEl.style.color = outcomeColor === 'green' ? 'var(--green)' : (outcomeColor === 'red' ? 'var(--red2)' : 'var(--text)');
      }
      if (colorEl) colorEl.textContent = colorLabel;
      $('#rouletteLast').textContent = `${outcomeNum} ${colorLabel[0]}`;

      const colorHit = outcomeColor === rouletteColorPick;
      const payout = colorHit ? betVal * (outcomeColor === 'green' ? 14 : 2) : 0;

      if (payout > 0) {
        setCoins(coins + payout);
        addScore(payout);
        rouletteWins++;
        localStorage.vevoRouletteWins = rouletteWins;
        if (rouletteWinsEl) rouletteWinsEl.textContent = rouletteWins;
        playRouletteWinChime(outcomeColor === 'green');
        $('#rouletteMsg').textContent = `¡Salió ${outcomeNum} ${colorLabel}! Ganaste +${payout} fichas.`;
      } else {
        playRouletteLoseThud();
        $('#rouletteMsg').textContent = `¡Salió ${outcomeNum} ${colorLabel}! Perdiste ${betVal} fichas.`;
        showGameOver($('#room-highlow .game-stage'), `Salió ${outcomeNum} ${colorLabel} · -${betVal} fichas`, () => { rouletteSpinning = false; });
      }
      rouletteSpinning = false;
    }, 2450);
  };
}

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

/* --- JUEGO 5: APUESTAS --- */
let betAmount = 10, betSpinning = false;
$$('[data-bet]').forEach(btn => {
  btn.onclick = () => { betAmount = Number(btn.dataset.bet); $('#betAmountDisplay').textContent = betAmount; sfx('tap'); };
});

function playCoinFlip(pick) {
  if (!requireProfileToPlay()) return;
  if (betSpinning) return;
  if (coins < betAmount) { sfx('bad'); $('#betMsg').textContent = 'No tenés suficientes fichas para esa apuesta.'; return; }
  betSpinning = true;
  hideGameOver($('#room-bet .game-stage'));
  setCoins(coins - betAmount);
  const coinEl = $('#betCoin');
  coinEl.classList.remove('flip');
  void coinEl.offsetWidth;
  coinEl.classList.add('flip');
  sfx('flip');
  $('#betMsg').textContent = 'Tirando la moneda...';

  setTimeout(() => {
    const outcome = Math.random() < 0.5 ? 'heads' : 'tails';
    coinEl.textContent = outcome === 'heads' ? '✝' : '★';
    if (outcome === pick) {
      const payout = betAmount * 2;
      setCoins(coins + payout);
      addScore(betAmount * 2);
      sfx('win');
      $('#betMsg').textContent = `¡Salió ${outcome === 'heads' ? 'CARA' : 'CRUZ'}! Ganaste +${payout} fichas.`;
    } else {
      sfx('bad');
      $('#betMsg').textContent = `¡GAME OVER! Salió ${outcome === 'heads' ? 'CARA' : 'CRUZ'} y perdiste ${betAmount} fichas.`;
      showGameOver($('#room-bet .game-stage'), `Salió ${outcome === 'heads' ? 'CARA' : 'CRUZ'} · -${betAmount} fichas`, () => { betSpinning = false; });
    }
    betSpinning = false;
  }, 520);
}
$('#betHeads').onclick = () => playCoinFlip('heads');
$('#betTails').onclick = () => playCoinFlip('tails');

/* --- GACHA DE CARTAS COLECCIONABLES VEVO --- */
let lastPulledIds = new Set();
let gachaPity = Number(localStorage.vevoGachaPity || 0);
let gachaHideTimer = null;
let cardsPage = 0;
let cardsRarityFilter = 'all';
const CARDS_PER_PAGE = 8;
const RARITY_RANK = { common: 1, rare: 2, epic: 3, legendary: 4 };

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
    const isRevealed = lastPulledIds.has(c.id);
    return `<div class="tcard ${c.rarity} ${locked ? '' : 'owned'} ${isRevealed ? 'revealed' : ''}">
      <div class="tcard-meta"><span>${starsText} ${c.rarity.toUpperCase()}</span><span>${locked ? 'LOCK' : `x${qty}`}</span></div>
      <div class="tcard-art">${renderCardImg(c, locked)}</div>
      <h4>${locked ? '???' : c.name}</h4>
      <p class="tcard-desc">${locked ? 'Desbloqueala en el gacha.' : c.desc}</p>
    </div>`;
  }).join('');

  const unlockedCount = CARDS_DATA.filter(c => (ownedCards[c.id] || 0) > 0).length;
  if ($('#cardProgress')) $('#cardProgress').textContent = `${unlockedCount} / ${CARDS_DATA.length}`;
  if ($('#albumSummary')) $('#albumSummary').textContent = `${unlockedCount} / ${CARDS_DATA.length} cartas desbloqueadas`;
  if ($('#gachaPity')) $('#gachaPity').textContent = `${gachaPity} / 10`;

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
  gachaPity++;
  let pool;
  if (gachaPity >= 10) {
    pool = CARDS_DATA.filter(c => c.rarity === 'epic' || c.rarity === 'legendary');
    gachaPity = 0;
  } else {
    const r = Math.random();
    if (r < 0.06) { pool = CARDS_DATA.filter(c => c.rarity === 'legendary'); gachaPity = 0; }
    else if (r < 0.24) { pool = CARDS_DATA.filter(c => c.rarity === 'epic'); gachaPity = 0; }
    else if (r < 0.58) pool = CARDS_DATA.filter(c => c.rarity === 'rare');
    else pool = CARDS_DATA.filter(c => c.rarity === 'common');
  }
  const pick = pool[Math.floor(Math.random() * pool.length)] || CARDS_DATA[0];
  ownedCards[pick.id] = (ownedCards[pick.id] || 0) + 1;
  return pick;
}

function doGachaPull(count) {
  const cost = count === 10 ? 1600 : 160;
  if (coins < cost) { sfx('bad'); $('#cardsMsg').textContent = `Necesitás ${cost} fichas para hacer una tirada x${count}.`; return; }
  setCoins(coins - cost);
  const pulled = [];
  for (let i = 0; i < count; i++) pulled.push(rollGachaCard());
  lastPulledIds = new Set(pulled.map(c => c.id));

  const hasLegendary = pulled.some(c => c.rarity === 'legendary');
  const stage = $('#gachaPullStage');
  const pullTitle = $('#gachaPullTitle');
  const pullGrid = $('#gachaPullGrid');
  if (gachaHideTimer) {
    clearTimeout(gachaHideTimer);
    gachaHideTimer = null;
  }
  stage.classList.add('open');
  stage.classList.toggle('has-legendary', hasLegendary);
  if (pullTitle) {
    pullTitle.innerHTML = hasLegendary
      ? '✦ ¡DESTELLO LEGENDARIO! GUARDADAS EN EL ÁLBUM ✦'
      : 'RESULTADO DE LA TIRADA · GUARDADAS EN EL ÁLBUM';
    pullTitle.style.color = hasLegendary ? 'var(--gold)' : '';
  }

  pullGrid.innerHTML = pulled.map((c, idx) => {
    const starsText = '★'.repeat(Number(c.stars) || 3);
    const badge = c.rarity === 'legendary' ? `${starsText} LEGENDARIA` : `${starsText} ${c.rarity.toUpperCase()}`;
    return `<div class="gacha-pull-card ${c.rarity}" style="animation-delay:${idx * (hasLegendary ? 85 : 55)}ms">
      <div class="mono" style="font-size:9px;color:${c.rarity === 'legendary' ? 'var(--gold)' : ''}">${badge}</div>
      <div class="tcard-art" style="margin-top:6px">${renderCardImg(c, false)}</div>
      <div style="font:600 13px var(--display);margin-top:6px;text-transform:uppercase">${c.name}</div>
      <p class="tcard-desc" style="margin-top:4px;min-height:auto">${c.desc}</p>
    </div>`;
  }).join('');

  const best = pulled.reduce((a, b) => RARITY_RANK[b.rarity] > RARITY_RANK[a.rarity] ? b : a, pulled[0]);
  if (hasLegendary) {
    playTone(587.33, 0.22, 'triangle', 0.04, 0);
    playTone(880.00, 0.26, 'sine', 0.04, 0.12);
    playTone(1174.66, 0.45, 'sine', 0.045, 0.25);
  } else {
    sfx(best.rarity === 'epic' ? 'win' : 'coin');
  }
  $('#cardsMsg').textContent = count === 10
    ? `¡Multi x10 completada! Mejor carta: ${best.name} (${best.rarity.toUpperCase()}). Cerrá el panel cuando quieras.`
    : `¡Tirada x1! Te salió ${best.name} (${best.rarity.toUpperCase()}). Cerrá el panel cuando quieras.`;
  saveCards();
}

function closePullStage() {
  const stage = $('#gachaPullStage');
  const pullGrid = $('#gachaPullGrid');
  if (gachaHideTimer) {
    clearTimeout(gachaHideTimer);
    gachaHideTimer = null;
  }
  if (stage) stage.classList.remove('open', 'has-legendary');
  if (pullGrid) pullGrid.innerHTML = '';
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

function renderProfileShopBadges() {
  const container = $('#profileShopBadges');
  if (!container) return;
  const redeemedIds = new Set(shopHistory.map(h => h.id || (VEVO_SHOP_ITEMS.find(it => it.name === h.name)?.id)).filter(Boolean));
  const unlocked = VEVO_SHOP_ITEMS.filter(it => redeemedIds.has(it.id));
  if (!unlocked.length) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = unlocked.map(it => {
    const tierClass = it.price > 1000 ? 'legendary' : (it.price >= 500 ? 'epic' : '');
    return `<span class="shop-badge-chip ${tierClass}" title="Insignia obtenida al canjear: ${it.name}">${it.ico} ${it.profileBadge}</span>`;
  }).join('');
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
        if (item.id === 'cofre_cartas') {
          setCoins(coins + 1600);
        }
        const dateLabel = new Date().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        shopHistory.unshift({ id: item.id, name: item.name, price: item.price, ico: item.ico, date: dateLabel });
        if (shopHistory.length > 20) shopHistory = shopHistory.slice(0, 20);
        saveThezosState();
        sfx('win');
        showToast(`✨ Canjeaste: ${item.name}`);
        if ($('#shopMsg')) {
          $('#shopMsg').textContent = item.id === 'cofre_cartas'
            ? `¡Canjeaste "${item.name}"! Se sumaron +1600 fichas y desbloqueaste la insignia "${item.profileBadge}".`
            : `¡Canjeaste "${item.name}" por ${item.price} THEZOS! Desbloqueaste la insignia "${item.profileBadge}" en tu perfil.`;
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
        `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dashed var(--line)"><span>${h.ico} ${h.name}</span><span style="color:var(--muted)">-${h.price} THEZOS · ${h.date}</span></div>`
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
renderVevoShop();
renderProfileShopBadges();

/* --- THEZ BOT: ASISTENTE LOCAL SIN API NI SERVIDOR --- */
const chatMessages = $('#chatMessages');
const chatForm = $('#chatForm');
const chatInput = $('#chatInput');
const chatSend = $('#chatSend');

function addBubble(text, role = 'bot') {
  if (!chatMessages) return null;
  const div = document.createElement('div');
  div.className = `bubble ${role}`;
  div.textContent = text;
  chatMessages.append(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

// Respuestas locales basadas en la información pública de esta web.
// No usa servicios externos, claves privadas ni envía mensajes a terceros.
const thezBotKnowledge = [
  { keys: ['quien es thez', 'quién es thez', 'que es thez', 'qué es thez', 'thezvevo', 'thez vevo', 'presentate', 'presentate'], answer: 'ThezVEVO es un creador de contenido y VTuber. Su contenido gira principalmente alrededor de charlas, interacción con el chat, directos y videos. Tiene una estética pirata y una comunidad conocida como el Conglomerado Thez.' },
  { keys: ['twitch', 'directo', 'directos', 'stream', 'streame', 'transmision', 'transmisión', 'ver en vivo'], answer: 'Podés encontrar los directos de Thez en Twitch: twitch.tv/thezvevo. Ahí es donde se arma buena parte de la charla y la interacción con la comunidad.' },
  { keys: ['youtube', 'videos', 'video', 'canal'], answer: 'El canal de YouTube es @Thez-VEVO. Ahí podés encontrar videos y contenido editado: https://www.youtube.com/@Thez-VEVO' },
  { keys: ['tiktok', 'tik tok', 'clips', 'clip'], answer: 'Los clips y videos cortos también están en TikTok: https://www.tiktok.com/@thezvevo' },
  { keys: ['twitter', 'x.com', 'redes', 'instagram', 'contacto'], answer: 'Podés seguir las novedades en X: https://x.com/ThezVEVO. También están los enlaces a Twitch, YouTube y TikTok en la sección «Redes» de esta página.' },
  { keys: ['discord', 'comunidad', 'conglomerado', 'unirme', 'servidor'], answer: 'La comunidad está en Discord. Podés sumarte desde este enlace: https://discord.com/invite/GmpmqSrh6N. ¡No prometo que haya cordura del otro lado!' },
  { keys: ['horario', 'cuando transmite', 'cuándo transmite', 'a que hora', 'a qué hora', 'schedule'], answer: 'Los horarios pueden cambiar, así que prefiero no inventarte uno. Revisá los avisos en Twitch o en las redes de Thez para enterarte del próximo directo.' },
  { keys: ['juegos', 'gaming', 'juega', 'jugar', 'videojuegos'], answer: 'Hay contenido de videojuegos, pero la propuesta actual de Thez está muy enfocada en Just Chatting, charlas e interacción con quienes están en el directo.' },
  { keys: ['vtuber', 'avatar', 'modelo', 'personaje', 'lore', 'pirata'], answer: 'Thez tiene una identidad VTuber de temática pirata: un personaje de moral dudosa y grandes ambiciones. Y sí, la estética forma parte del show.' },
  { keys: ['que podes hacer', 'qué podés hacer', 'ayuda', 'preguntar', 'funcionas', 'funcionás'], answer: 'Puedo orientarte sobre ThezVEVO, sus redes, Twitch, YouTube, TikTok, Discord y el contenido de la comunidad. Soy un asistente local de la web: no tengo acceso a internet ni puedo inventar información que no esté cargada acá.' },
  { keys: ['gracias', 'muchas gracias', 'te agradezco'], answer: '¡De nada! Para eso estamos. Bueno, para eso estoy yo, que soy básicamente un montón de código con demasiada confianza.' },
  { keys: ['hola', 'buenas', 'buen dia', 'buen día', 'buenas tardes', 'buenas noches', 'que onda', 'qué onda'], answer: '¡Buenas! ¿Cómo va? Soy Thez Bot. Preguntame por ThezVEVO, sus directos, videos o la comunidad.' },
  { keys: ['chau', 'adios', 'adiós', 'nos vemos', 'hasta luego'], answer: '¡Nos vemos! Y acordate: si te perdés, seguí la señal. O preguntale a alguien que sepa, porque yo tampoco soy un GPS.' }
];

function normalizeBotText(value) {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñü\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function getThezBotReply(message) {
  const normalized = normalizeBotText(message);
  if (!normalized) return 'Mandame una pregunta y veo qué puedo hacer.';

  // Primero busca coincidencias por frase para evitar respuestas demasiado generales.
  for (const item of thezBotKnowledge) {
    for (const key of item.keys) {
      const normalizedKey = normalizeBotText(key);
      if (normalized === normalizedKey || normalized.includes(normalizedKey)) return item.answer;
    }
  }

  // Respuestas de cortesía y fallback honesto.
  if (/\b(como estas|como andas|todo bien)\b/.test(normalized)) return 'Todo funcionando dentro de los parámetros aceptables. Lo cual, para este conglomerado, ya es bastante. ¿Qué querés saber de Thez?';
  if (normalized.includes('amor') || normalized.includes('novia') || normalized.includes('pareja')) return 'Uhhh, preguntas comprometedoras. No tengo información confirmada sobre la vida privada de Thez, así que no voy a inventar chismes.';
  if (normalized.includes('edad') || normalized.includes('cuantos anos') || normalized.includes('cuantos años')) return 'No tengo una edad confirmada para darte. Prefiero admitirlo antes que mandarte fruta.';
  return 'Mmm, esa no la tengo registrada todavía. Puedo ayudarte con información sobre ThezVEVO, sus directos, YouTube, TikTok, Discord y la comunidad. Si querés que conozca otro tema, habría que agregarlo a mi base de respuestas.';
}

if (chatForm && chatInput && chatMessages) {
  chatForm.addEventListener('submit', e => {
    e.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;

    chatInput.value = '';
    chatInput.disabled = true;
    if (chatSend) chatSend.disabled = true;
    addBubble(message, 'user');
    sfx('tap');

    const thinking = addBubble('A ver, dejame pensar...', 'bot');
    // Pequeña pausa para que la interacción se sienta natural, sin depender de red.
    window.setTimeout(() => {
      if (thinking) thinking.textContent = getThezBotReply(message);
      sfx('pop');
      chatInput.disabled = false;
      if (chatSend) chatSend.disabled = false;
      chatInput.focus();
    }, 350 + Math.min(message.length * 8, 650));
  });
}
