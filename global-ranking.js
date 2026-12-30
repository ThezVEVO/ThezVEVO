/* THEZVEVO · Ranking global anónimo para el Arcade.
   El ID y el nombre se toman del perfil guardado en este navegador. No hay login. */
(() => {
  'use strict';
  const CONFIG = window.VEVO_RANKING_CONFIG || {};
  const GAMES = {
    overall: 'Ranking general',
    crossy: 'Chicken Road',
    flappy: 'Flappy Bird',
    blackjack: 'Black Jack',
    mines: 'Busca Minas'
  };
  const UNITS = { overall: ' pts', crossy: ' carriles', flappy: ' tuberías', blackjack: ' victorias', mines: ' campos' };
  const $ = id => document.getElementById(id);
  const number = value => Math.max(0, Math.floor(Number(value) || 0));
  const escapeHTML = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  // Acepta tanto Project URL (https://<ref>.supabase.co) como API URL
  // (https://<ref>.supabase.co/rest/v1/), y evita duplicar /rest/v1 en RPC.
  const endpoint = () => String(CONFIG.supabaseUrl || '').trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
  const publicKey = () => String(CONFIG.publishableKey || CONFIG.anonKey || '').trim();
  const configured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(endpoint()) && publicKey().length > 15;

  function makePlayerId() {
    try {
      if (window.crypto?.randomUUID) return window.crypto.randomUUID();
      if (window.crypto?.getRandomValues) {
        const bytes = new Uint8Array(16); window.crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
        return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
      }
    } catch {}
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
      const r = Math.random() * 16 | 0; return (ch === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }

  function playerId() {
    let id = localStorage.getItem('vevoGlobalPlayerId') || '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      id = makePlayerId();
      try { localStorage.setItem('vevoGlobalPlayerId', id); } catch {}
    }
    return id;
  }

  function playerName() {
    try {
      const store = JSON.parse(localStorage.getItem('vevoProfilesV1') || '{}');
      const raw = String(store.profiles?.[0]?.name || 'Jugador').trim().slice(0, 24);
      return /\bVEVO$/i.test(raw) ? raw : `${raw} VEVO`;
    } catch { return 'Jugador VEVO'; }
  }

  function headers() {
    const key = publicKey();
    const result = { 'Content-Type': 'application/json', 'apikey': key };
    // Claves anon antiguas son JWT; las publishable sb_ se envían como apikey.
    if (key.startsWith('eyJ')) result.Authorization = `Bearer ${key}`;
    return result;
  }

  async function rpc(name, body) {
    const response = await fetch(`${endpoint()}/rest/v1/rpc/${name}`, {
      method: 'POST', headers: headers(), body: JSON.stringify(body), cache: 'no-store'
    });
    if (!response.ok) {
      let detail = '';
      try { const data = await response.json(); detail = data.message || data.details || data.hint || ''; } catch {}
      throw new Error(detail || `Supabase respondió ${response.status}`);
    }
    return response.status === 204 ? null : response.json();
  }

  const pending = new Map();
  const timers = new Map();
  const inFlight = new Set();

  async function flushScore(game) {
    timers.delete(game);
    if (inFlight.has(game)) return;
    const score = pending.get(game) || 0;
    if (!score || !configured()) return;
    const sentKey = `vevoGlobalSent_${game}`;
    const sent = number(localStorage.getItem(sentKey));
    if (score <= sent) { pending.delete(game); return; }
    inFlight.add(game);
    try {
      await rpc('vevo_submit_arcade_score', {
        p_player_id: playerId(), p_player_name: playerName(), p_game: game, p_score: score
      });
      localStorage.setItem(sentKey, String(Math.max(sent, score)));
      if ((pending.get(game) || 0) <= score) pending.delete(game);
      else schedule(game, 250);
    } catch (error) {
      console.warn('[VEVO ranking] No se pudo enviar el puntaje:', error);
      const status = $('vevoRankingStatus');
      if (status) status.textContent = 'No se pudo guardar el récord. Revisá la conexión o la configuración.';
    } finally { inFlight.delete(game); }
  }

  function schedule(game, delay = 850) {
    if (timers.has(game)) clearTimeout(timers.get(game));
    timers.set(game, setTimeout(() => flushScore(game), delay));
  }

  function submitScore(game, score) {
    if (!Object.prototype.hasOwnProperty.call(GAMES, game)) return;
    const value = Math.min(100000000, number(score));
    if (!value) return;
    pending.set(game, Math.max(pending.get(game) || 0, value));
    if (configured()) schedule(game);
  }

  function setStatus(message, kind = '') {
    const node = $('vevoRankingStatus');
    if (!node) return;
    node.textContent = message;
    node.dataset.state = kind;
  }

  function renderRows(rows) {
    const list = $('vevoRankingList');
    if (!list) return;
    if (!Array.isArray(rows) || !rows.length) {
      list.innerHTML = '<li class="vevo-ranking-empty">Todavía no hay puntajes publicados para esta categoría.</li>';
      return;
    }
    list.innerHTML = rows.slice(0, 10).map((row, index) => {
      const rank = number(row.rank_position || index + 1) || index + 1;
      const name = escapeHTML(row.player_name || 'Jugador VEVO');
      const score = `${number(row.best_score).toLocaleString('es-AR')}${UNITS[$('vevoRankingGame')?.value || 'overall'] || ''}`;
      const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
      return `<li><span class="vevo-ranking-position">${medal}</span><strong>${name}</strong><span class="vevo-ranking-score">${score}</span></li>`;
    }).join('');
  }

  async function loadRanking() {
    const game = $('vevoRankingGame')?.value || 'overall';
    if (!configured()) {
      setStatus('Preparado, falta conectar la base gratuita. Consultá CONFIGURAR-RANKING-GLOBAL.txt.', 'pending');
      renderRows([]);
      return;
    }
    setStatus('Actualizando ranking…', 'loading');
    const refresh = $('vevoRankingRefresh'); if (refresh) refresh.disabled = true;
    try {
      const rows = await rpc('vevo_get_arcade_ranking', { p_game: game, p_limit: 10 });
      renderRows(rows);
      setStatus(`Categoría: ${GAMES[game]} · Top 10 global`, 'ok');
    } catch (error) {
      console.warn('[VEVO ranking] No se pudo cargar el ranking:', error);
      setStatus('No se pudo cargar. Revisá URL, clave y SQL de configuración.', 'error');
      renderRows([]);
    } finally { if (refresh) refresh.disabled = false; }
  }

  function seedLocalRecords() {
    submitScore('overall', number(localStorage.getItem('vevoGlobalScore')));
    submitScore('crossy', number(localStorage.getItem('vevoCasino-crossyBest')));
    submitScore('flappy', number(localStorage.getItem('vevoCasino-flappyBest')));
    submitScore('blackjack', number(localStorage.getItem('vevoCasino-blackjackWins')));
    submitScore('mines', number(localStorage.getItem('vevoCasino-minesWins')));
  }

  function init() {
    playerId();
    $('vevoRankingGame')?.addEventListener('change', loadRanking);
    $('vevoRankingRefresh')?.addEventListener('click', () => { seedLocalRecords(); loadRanking(); });
    const nameNode = $('vevoRankingIdentity');
    if (nameNode) nameNode.textContent = `Perfil local: ${playerName()} · ID anónimo guardado en este navegador`;
    seedLocalRecords();
    loadRanking();
  }

  window.vevoGlobalRanking = { submitScore, loadRanking, configured };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
