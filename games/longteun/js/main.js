// LongTe-Un: menu, spelverloop, bediening en opslag. Alles wordt in de browser getekend, er is geen build nodig.
import { initDev, setDevVisible } from '/js/devmode.js';
import { initTutorial } from '/js/tutorial.js';
import { Game, DIRS, LEVEL_COUNT } from './engine.js';
import { WORLDS, worldOf, layout, buildBoard, bodyPoints, drawSnake, drawHead, Particles } from './draw.js';

const GAME_ID = 'longteun';
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- opslaan + platform
const KEY = 'longteun-v1';
let P = { done: {}, dev: false, updatedAt: 0 };
try { P = Object.assign(P, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* geen opslag */ }
const snapshot = () => ({ done: P.done, dev: P.dev, updatedAt: P.updatedAt });
const post = (type, extra = {}) => {
  if (window.parent === window) return;
  try { window.parent.postMessage({ type, game: GAME_ID, ...extra }, location.origin); } catch (e) { /* geen ouder */ }
};
let saveTimer = null;
function save(quiet) {
  if (!quiet) P.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(snapshot())); } catch (e) { /* geen opslag */ }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => post('teun:save', { data: snapshot() }), 500);
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin) return;
  const m = e.data;
  if (!m || m.game !== GAME_ID || m.type !== 'teun:progress' || !m.data) return;
  const d = m.data;
  if ((d.updatedAt || 0) > (P.updatedAt || 0)) { P.done = Object.assign({}, d.done || {}); P.updatedAt = d.updatedAt; save(true); renderMenu(); }
  else if ((d.updatedAt || 0) < (P.updatedAt || 0)) post('teun:save', { data: snapshot() });
});
const unlocked = (n) => n === 1 || P.dev || !!P.done[n - 1];
const doneCount = () => Object.keys(P.done).length;
const allDone = () => Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1).every((n) => P.done[n]);
const nextLevel = () => { for (let n = 1; n <= LEVEL_COUNT; n++) if (!P.done[n]) return n; return LEVEL_COUNT; };

// ---------------------------------------------------------------- geluid
let actx = null;
function beep(freq, dur, type = 'sine', vol = 0.1, when = 0, slide = 0) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* geen geluid */ }
}
const SFX = {
  slide: (len) => beep(260 + Math.min(len, 8) * 25, 0.12 + Math.min(len, 8) * 0.012, 'triangle', 0.07, 0, 320),
  bump: () => { beep(110, 0.1, 'square', 0.09, 0, -40); },
  nope: () => beep(150, 0.08, 'square', 0.05),
  undo: () => beep(520, 0.07, 'triangle', 0.06, 0, -180),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.22, 'triangle', 0.11, i * 0.1)),
  badge: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => beep(f, 0.3, 'sine', 0.12, i * 0.13)),
};
const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); };

// ---------------------------------------------------------------- menu
function renderMenu() {
  const box = $('worlds'); box.innerHTML = '';
  const cur = nextLevel();
  WORLDS.forEach((w, wi) => {
    const sec = document.createElement('div'); sec.className = 'world';
    const done = Array.from({ length: 10 }, (_, i) => wi * 10 + i + 1).filter((n) => P.done[n]).length;
    sec.innerHTML = `<h3>${wi + 1}. ${w.name} <small>${done}/10</small></h3>`;
    const grid = document.createElement('div'); grid.className = 'lvls';
    for (let i = 1; i <= 10; i++) {
      const n = wi * 10 + i, b = document.createElement('button');
      b.className = 'lvl' + (P.done[n] ? ' done' : '') + (n === cur ? ' cur' : ''); b.textContent = n; b.disabled = !unlocked(n);
      b.onclick = () => startLevel(n); grid.appendChild(b);
    }
    sec.appendChild(grid); box.appendChild(sec);
  });
  $('progress').textContent = `${doneCount()} van de ${LEVEL_COUNT} levels gehaald`;
  $('mPlay').textContent = doneCount() ? `Verder: level ${cur}` : 'Spelen';
  $('mBadge').hidden = !allDone();
}
function show(id) {
  $('menu').hidden = id !== 'menu'; $('play').hidden = id !== 'play';
  setDevVisible(id === 'menu');
  if (id === 'play') requestAnimationFrame(resize);
}

// ---------------------------------------------------------------- spelen
const canvas = $('cv'), g2 = canvas.getContext('2d');
let game = null, board = null, L = null, cur = 0, W = 0, H = 0, dpr = 1;
let anim = null, queued = -1, lastDir = 1, squash = 0, shake = 0, winT = -1, won = false, hint = null;
const parts = new Particles();

function resize() {
  const st = $('stage');
  W = st.clientWidth; H = st.clientHeight; dpr = Math.min(2.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  if (game && W && H) { L = layout(game, W, H); board = buildBoard(game, W, H, dpr); }
}
window.addEventListener('resize', () => { if (!$('play').hidden) resize(); });

function startLevel(n) {
  cur = n; game = new Game(n);
  anim = null; queued = -1; winT = -1; won = false; hint = null; squash = 0; shake = 0; parts.p.length = 0;
  lastDir = 1;
  $('overlay').hidden = true;
  $('lvName').textContent = `Level ${n}`; $('world').textContent = worldOf(n).name;
  show('play'); resize(); updateHud();
  actx && actx.state === 'suspended' && actx.resume();
}
function updateHud() {
  $('count').textContent = `${game.covered}/${game.total}`;
  $('count').classList.toggle('ok', game.won);
  $('undo').disabled = !game.history.length || !!anim || won;
}
function setBanner(text, ms) {
  const el = $('banner'); clearTimeout(setBanner.t);
  if (!text) { el.hidden = true; return; }
  el.textContent = text; el.hidden = false;
  if (ms) setBanner.t = setTimeout(() => { el.hidden = true; }, ms);
}

const nowS = () => performance.now() / 1000;
function tryMove(d) {
  if (!game || won || $('play').hidden || !$('overlay').hidden) return;
  if (anim) { queued = d; return; }
  hint = null;
  const cells = game.move(d);
  if (!cells) { // botsing zonder te bewegen
    SFX.bump(); shake = 0.12; squash = 1; lastDir = d;
    return;
  }
  lastDir = d;
  anim = { len: cells.length, dir: d, t0: nowS(), dur: Math.max(0.1, cells.length * 0.05), cells };
  SFX.slide(cells.length);
  updateHud();
}
function endAnim() {
  const a = anim; anim = null;
  const hd = L ? headPos() : null;
  if (hd) { const d = DIRS[a.dir]; parts.burst(hd.x + d[0] * L.s * 0.4, hd.y + d[1] * L.s * 0.4, 8, { speed: 70, life: 0.45, r: L.s * 0.06, colors: ['#e8e4d8', '#cfc9a8', '#a8a288'], g: 120 }); }
  squash = 1; shake = 0.1; SFX.bump();
  updateHud();
  if (game.won) return win();
  if (queued >= 0) { const q = queued; queued = -1; tryMove(q); }
}
const headPos = () => { const i = game.head; return { x: L.ox + ((i % game.w) + 0.5) * L.s, y: L.oy + (((i / game.w) | 0) + 0.5) * L.s }; };

function win() {
  won = true; winT = nowS();
  const prev = P.done[cur];
  const first = !prev;
  if (!prev || game.moves < prev.moves) P.done[cur] = { moves: game.moves };
  save();
  const everything = allDone();
  const hd = headPos();
  parts.burst(hd.x, hd.y, 60, { speed: 260, life: 1.2, r: L.s * 0.1, colors: ['#ffd23a', '#ff6a6a', '#6ae0ff', '#8be565', '#ff9aef'], g: 260, star: true });
  SFX.win();
  setTimeout(() => showWin(first, everything), 900);
  renderMenu();
}
function showWin(first, everything) {
  const ov = $('overlay');
  $('ovTitle').textContent = 'Level klaar!';
  $('ovText').textContent = `Je was klaar in ${game.moves} ${game.moves === 1 ? 'zet' : 'zetten'}.`;
  $('ovBadge').hidden = true;
  const last = cur >= LEVEL_COUNT;
  $('ovNext').textContent = last ? 'Naar het menu' : 'Volgende level';
  if (everything && first) { // het hele spel is uitgespeeld: de badge
    $('ovTitle').textContent = 'Uitgespeeld!';
    $('ovBadge').innerHTML = badgeSVG(); $('ovBadge').hidden = false;
    $('ovText').textContent = 'Alle 100 levels gehaald! Je hebt de LongTe-Un-badge verdiend. Je vindt hem bij je profielfoto\'s.';
    SFX.badge();
    parts.burst(W / 2, H / 3, 90, { speed: 320, life: 1.6, r: 6, colors: ['#ffd23a', '#fff', '#ff6a6a', '#6ae0ff'], g: 200, star: true });
  }
  ov.hidden = false;
}
// de badge: een gouden medaille met de kabouterslang
function badgeSVG() {
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="LongTe-Un badge">
<defs><radialGradient id="bgm" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff2a8"/><stop offset=".6" stop-color="#ffc21c"/><stop offset="1" stop-color="#b87a08"/></radialGradient></defs>
<path d="M36 6h14l10 26H46zM84 6H70L60 32h14z" fill="#d7191f" stroke="#5a0a0c" stroke-width="3" stroke-linejoin="round"/>
<circle cx="60" cy="70" r="44" fill="url(#bgm)" stroke="#5a3a04" stroke-width="4"/><circle cx="60" cy="70" r="35" fill="#1d4a2a" stroke="#5a3a04" stroke-width="3"/>
<path d="M30 78 Q36 56 52 62 Q64 66 62 78 Q60 90 74 88 Q88 84 90 66" fill="none" stroke="#14451e" stroke-width="13" stroke-linecap="round"/>
<path d="M30 78 Q36 56 52 62 Q64 66 62 78 Q60 90 74 88 Q88 84 90 66" fill="none" stroke="#4cba4a" stroke-width="9" stroke-linecap="round"/>
<circle cx="90" cy="64" r="9" fill="#5ed04e" stroke="#14451e" stroke-width="3"/><rect x="85" y="60" width="11" height="5" rx="2" fill="#10141c"/>
<path d="M82 58 Q90 38 98 44 Q96 52 98 58Z" fill="#e8402e" stroke="#4a0a08" stroke-width="2"/><circle cx="98" cy="44" r="3" fill="#fff"/>
<path d="M44 106 h32 v8 h-32z" fill="#d7191f" stroke="#5a0a0c" stroke-width="2"/><text x="60" y="113" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="8" fill="#fff">100</text></svg>`;
}

function frame() {
  requestAnimationFrame(frame);
  if (!game || $('play').hidden || !board) return;
  const t = nowS();
  if (anim && t - anim.t0 >= anim.dur) endAnim();
  parts.update(1 / 60);
  squash = Math.max(0, squash - 0.07); shake = Math.max(0, shake - 1 / 60);
  const g = g2;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save();
  if (shake > 0) g.translate((Math.random() - 0.5) * shake * 18, (Math.random() - 0.5) * shake * 18);
  g.drawImage(board, 0, 0, W, H);
  // bedekte vakjes krijgen een groene gloed
  g.fillStyle = 'rgba(80,200,70,.22)';
  for (const i of game.path) g.fillRect(L.ox + (i % game.w) * L.s, L.oy + ((i / game.w) | 0) * L.s, L.s, L.s);
  // hint: pijltje naast de kop
  if (hint !== null && !anim && !won) {
    const hp = headPos(), d = DIRS[hint], pulse = 0.5 + 0.5 * Math.sin(t * 8);
    g.save(); g.translate(hp.x + d[0] * L.s * (0.9 + pulse * 0.15), hp.y + d[1] * L.s * (0.9 + pulse * 0.15)); g.rotate(Math.atan2(d[1], d[0]));
    g.fillStyle = '#ffe27a'; g.strokeStyle = '#3a2a08'; g.lineWidth = 3; g.beginPath(); g.moveTo(L.s * 0.3, 0); g.lineTo(-L.s * 0.2, -L.s * 0.28); g.lineTo(-L.s * 0.2, L.s * 0.28); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  const pts = bodyPoints(game, L, anim, t);
  drawSnake(g, game, L, pts, anim ? anim.dir : lastDir, t, { squash, win: won, tongue: false });
  parts.draw(g);
  g.restore();
}
requestAnimationFrame(frame);

// ---------------------------------------------------------------- bediening: pijltjes, WASD en vegen
const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
window.addEventListener('keydown', (e) => {
  if ($('play').hidden || e.ctrlKey || e.metaKey) return;
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code in KEYDIR) { e.preventDefault(); tryMove(KEYDIR[e.code]); return; }
  if (e.code === 'KeyZ' || e.code === 'Backspace') { e.preventDefault(); doUndo(); }
  else if (e.code === 'KeyR') { e.preventDefault(); startLevel(cur); }
  else if (e.code === 'KeyH') { e.preventDefault(); doHint(); }
  else if ((e.code === 'Enter' || e.code === 'Space') && !$('overlay').hidden) { e.preventDefault(); $('ovNext').click(); }
  else if (e.code === 'Escape') $('back').click();
});
let sw = null;
canvas.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY, t: performance.now(), done: false }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* geen capture */ } });
canvas.addEventListener('pointermove', (e) => {
  if (!sw || sw.done) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y, th = 26;
  if (Math.abs(dx) < th && Math.abs(dy) < th) return;
  sw.done = true; tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
});
canvas.addEventListener('pointerup', (e) => {
  if (!sw) return;
  const s0 = sw; sw = null;
  if (s0.done || performance.now() - s0.t > 350 || !game || !L) return;
  // een tik: ga die kant op vanaf de kop
  const rc = canvas.getBoundingClientRect(), hp = headPos(), px = (e.clientX - rc.left) * (W / rc.width), py = (e.clientY - rc.top) * (H / rc.height);
  const dx = px - hp.x, dy = py - hp.y;
  if (Math.hypot(dx, dy) < L.s * 0.4) return;
  tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
});
canvas.addEventListener('pointercancel', () => { sw = null; });

function doUndo() {
  if (!game || anim || won) return;
  if (game.undo()) { SFX.undo(); lastDir = game.history.length ? game.history[game.history.length - 1].dir : 1; hint = null; updateHud(); }
}
function doHint() {
  if (!game || anim || won) return;
  const h = game.hint();
  if (h === null) { toast('Je zit niet meer op de goede weg. Zet een zet terug of begin opnieuw.'); return; }
  hint = h;
}
$('back').onclick = () => { game = null; renderMenu(); show('menu'); };
$('restart').onclick = () => startLevel(cur);
$('undo').onclick = doUndo;
$('hintBtn').onclick = doHint;
$('ovRetry').onclick = () => startLevel(cur);
$('ovMenu').onclick = () => $('back').click();
$('ovNext').onclick = () => { if (cur >= LEVEL_COUNT) $('back').click(); else startLevel(cur + 1); };
$('mPlay').onclick = () => startLevel(nextLevel());
$('mBadge').onclick = () => { $('overlay').hidden = false; show('play'); game = new Game(1); resize(); won = true; $('ovTitle').textContent = 'LongTe-Un-badge'; $('ovBadge').innerHTML = badgeSVG(); $('ovBadge').hidden = false; $('ovText').textContent = 'Je hebt alle 100 levels gehaald!'; $('ovNext').textContent = 'Naar het menu'; cur = LEVEL_COUNT; };

// ---------------------------------------------------------------- start
renderMenu();
show('menu');
initTutorial({
  id: GAME_ID, title: 'LongTe-Un',
  steps: [
    { icon: '🐍', title: 'De kabouterslang', lines: ['Dit is de slang van Te-Un. Hij glijdt altijd door tot hij tegen een <b>muur</b>, de rand of zijn eigen lijf botst. Je kunt dus niet zelf stoppen.'] },
    { icon: '👆', title: 'Besturing', lines: ['<b>Veeg</b> over het scherm of tik naast de kop om te sturen. Op een computer gebruik je de <kbd>pijltjes</kbd> of <kbd>W A S D</kbd>. <kbd>Z</kbd> zet een zet terug, <kbd>R</kbd> begint opnieuw, <kbd>H</kbd> geeft een hint.'] },
    { icon: '🟩', title: 'Bedek alles', lines: ['Je wint als de slang <b>elk vrij vakje</b> heeft bedekt. Je mag nergens twee keer langs. Denk dus vooruit: waar stop je, en waar kom je dan weer uit?'] },
    { icon: '🏅', title: '100 levels', lines: ['In tien werelden worden de levels steeds groter en lastiger. Speel ze allemaal en verdien de <b>LongTe-Un-badge</b> als profielfoto.'] },
  ],
});
initDev([
  { label: 'Alle levels openen', run: () => { P.dev = true; save(); renderMenu(); return 'Alle levels open'; } },
  { label: 'Alle levels als gehaald markeren', run: () => { for (let i = 1; i <= LEVEL_COUNT; i++) P.done[i] = { moves: 10 }; save(); renderMenu(); return 'Alles gehaald'; } },
  { label: 'Alles op 99 gehaald zetten (laatste level over)', run: () => { P.done = {}; for (let i = 1; i < LEVEL_COUNT; i++) P.done[i] = { moves: 10 }; save(); renderMenu(); return 'Nog 1 level te gaan'; } },
  { label: 'Voortgang wissen', run: () => { P.done = {}; P.dev = false; save(); renderMenu(); return 'Voortgang gewist'; } },
]);
post('teun:ready');
window.__lt = { get game() { return game; }, get busy() { return !!anim; }, startLevel, tryMove, P };
