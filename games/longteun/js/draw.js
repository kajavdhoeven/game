// Tekenen: het speelveld per wereld, de muren, en de kabouterslang van Te-Un (met rode muts en zonnebril). Alles met canvas.
import { DIRS } from './engine.js';

export const WORLDS = [
  { name: 'Het Kabouterbos', bg: ['#1d4a2a', '#0e2616'], a: '#79b86a', b: '#6aa95c', wall: '#2f7a3a', top: '#4ea850', icon: 'bush' },
  { name: 'De Woestijn', bg: ['#6b4a1f', '#3a2810'], a: '#f0d08a', b: '#e6c57a', wall: '#a8742a', top: '#d09a3e', icon: 'cactus' },
  { name: 'Het Sneeuwland', bg: ['#25456a', '#10243e'], a: '#eaf4ff', b: '#d8e8f8', wall: '#6a9ac8', top: '#a8d0f2', icon: 'ice' },
  { name: 'De Herfst', bg: ['#5a2a14', '#2a1308'], a: '#e0a05a', b: '#d3924c', wall: '#a8481c', top: '#e0701e', icon: 'leaf' },
  { name: 'De Nacht', bg: ['#161a40', '#080a1c'], a: '#4a5a9a', b: '#42528f', wall: '#2a2f6a', top: '#5a64c0', icon: 'moon' },
  { name: 'Het Strand', bg: ['#0f5a6a', '#082a34'], a: '#f4e0a8', b: '#ead59a', wall: '#1f8aa0', top: '#3ac0d8', icon: 'shell' },
  { name: 'De Zwammengrot', bg: ['#3a1a4a', '#18081f'], a: '#9a6ac0', b: '#8e5eb6', wall: '#6a2a8a', top: '#c05ae0', icon: 'spore' },
  { name: 'Snoepland', bg: ['#6a2a4a', '#2f0f20'], a: '#ffd0e4', b: '#ffc2dc', wall: '#d03a8a', top: '#ff6ab4', icon: 'candy' },
  { name: 'De Vulkaan', bg: ['#4a1410', '#1c0605'], a: '#6a3a30', b: '#5e3028', wall: '#2a1410', top: '#e0401a', icon: 'lava' },
  { name: 'De Goudberg', bg: ['#5a4410', '#2a1e04'], a: '#f6e08a', b: '#efd57a', wall: '#a8841c', top: '#ffd23a', icon: 'gem' },
];
export const worldOf = (n) => WORLDS[Math.min(9, Math.floor((n - 1) / 10))];

const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// de afmetingen van het bord op het scherm
export function layout(game, W, H) {
  const padX = 18, padTop = 16, padBottom = 16;
  const s = Math.floor(Math.min((W - padX * 2) / game.w, (H - padTop - padBottom) / game.h, 96));
  return { s, ox: Math.floor((W - s * game.w) / 2), oy: Math.floor((H - s * game.h) / 2) };
}

// ---------------------------------------------------------------- muur-pictogrammen
function wallIcon(g, kind, cx, cy, s, v) {
  g.save(); g.translate(cx, cy);
  const u = s / 100;
  g.scale(u, u);
  if (kind === 'bush') { for (const [x, y, r, c] of [[-14, 4, 17, '#2f8a3a'], [14, 4, 17, '#3a9a44'], [0, -10, 19, '#48aa50']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#d8453a'; for (const [x, y] of [[-10, -4], [8, 6], [2, -14]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } }
  else if (kind === 'cactus') { g.fillStyle = '#3a9a4a'; rr(g, -9, -26, 18, 52, 9); g.fill(); rr(g, -26, -8, 16, 12, 6); g.fill(); rr(g, -26, -22, 12, 20, 6); g.fill(); rr(g, 10, -12, 16, 12, 6); g.fill(); rr(g, 14, -26, 12, 20, 6); g.fill(); g.strokeStyle = '#1f6a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 22); g.stroke(); g.fillStyle = '#ff7ab4'; g.beginPath(); g.arc(0, -27, 4.5, 0, 7); g.fill(); }
  else if (kind === 'ice') { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(0, -30); g.lineTo(22, -6); g.lineTo(12, 26); g.lineTo(-14, 26); g.lineTo(-24, -4); g.closePath(); g.fill(); g.fillStyle = 'rgba(120,180,240,.55)'; g.beginPath(); g.moveTo(0, -30); g.lineTo(22, -6); g.lineTo(0, 4); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-24, -4); g.lineTo(0, 4); g.lineTo(-14, 26); g.closePath(); g.fill(); }
  else if (kind === 'leaf') { g.rotate(-0.5 + v * 0.8); g.fillStyle = ['#e0501a', '#e8a01a', '#b83a14'][(v * 3) | 0]; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(26, -8, 0, 28); g.quadraticCurveTo(-26, -8, 0, -30); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 30); g.stroke(); }
  else if (kind === 'moon') { g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.fillStyle = '#2a2f6a'; g.beginPath(); g.arc(11, -6, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-26, -22, 2.4, 0, 7); g.arc(22, 20, 2, 0, 7); g.fill(); }
  else if (kind === 'shell') { g.fillStyle = '#ffb4a0'; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(-34, 8, -22, -14); g.quadraticCurveTo(0, -34, 22, -14); g.quadraticCurveTo(34, 8, 0, 26); g.fill(); g.strokeStyle = '#d8745a'; g.lineWidth = 2.4; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, 24); g.lineTo(i * 9, -22 + Math.abs(i) * 4); g.stroke(); } }
  else if (kind === 'spore') { g.fillStyle = '#f4ecd8'; rr(g, -7, 2, 14, 24, 5); g.fill(); g.fillStyle = '#e04aa8'; g.beginPath(); g.ellipse(0, 0, 28, 20, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ffe0f4'; for (const [x, y] of [[-12, -8], [6, -12], [14, -4]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } }
  else if (kind === 'candy') { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.strokeStyle = '#ff3a8a'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 18 - i * 4.4, i * 1.2, i * 1.2 + 2.6); g.stroke(); } g.fillStyle = '#ffd23a'; g.fillRect(-4, 20, 8, 12); }
  else if (kind === 'lava') { g.fillStyle = '#3a1a14'; g.beginPath(); g.moveTo(-30, 26); g.lineTo(-8, -18); g.lineTo(8, -18); g.lineTo(30, 26); g.closePath(); g.fill(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(-8, -18); g.lineTo(8, -18); g.lineTo(5, -4); g.lineTo(-3, 8); g.lineTo(-6, -4); g.closePath(); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, -24, 6, 0, 7); g.fill(); }
  else if (kind === 'gem') { g.fillStyle = '#7ae8ff'; g.beginPath(); g.moveTo(-22, -8); g.lineTo(-10, -26); g.lineTo(10, -26); g.lineTo(22, -8); g.lineTo(0, 28); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(-10, -26); g.lineTo(-22, -8); g.lineTo(0, -4); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,70,110,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-22, -8); g.lineTo(22, -8); g.moveTo(-10, -26); g.lineTo(0, -8); g.lineTo(10, -26); g.moveTo(0, -8); g.lineTo(0, 28); g.stroke(); }
  g.restore();
}

// ---------------------------------------------------------------- de vaste laag: achtergrond, vloer en muren
export function buildBoard(game, W, H, dpr) {
  const cv = document.createElement('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const wd = worldOf(game.n), { s, ox, oy } = layout(game, W, H);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, wd.bg[0]); bg.addColorStop(1, wd.bg[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // sfeerdeeltjes in de achtergrond
  g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(hash(i, 1 + game.n) * W, hash(i, 2) * H, 2 + hash(i, 3) * 6, 0, 7); g.fill(); }
  // schaduw onder het bord
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = 'rgba(0,0,0,.4)';
  for (let y = 0; y < game.h; y++) for (let x = 0; x < game.w; x++) if (game.free[y * game.w + x]) g.fillRect(ox + x * s, oy + y * s, s, s);
  g.restore();
  for (let y = 0; y < game.h; y++) for (let x = 0; x < game.w; x++) {
    const i = y * game.w + x, px = ox + x * s, py = oy + y * s;
    if (game.free[i]) {
      g.fillStyle = (x + y) % 2 ? wd.a : wd.b; g.fillRect(px, py, s, s);
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(px, py, s, 2); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(px, py + s - 2, s, 2);
      // een paar kiezeltjes en grassprietjes
      const h1 = hash(x, y + game.n * 7);
      if (h1 > 0.7) { g.fillStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.arc(px + s * (0.2 + 0.6 * hash(y, x)), py + s * (0.2 + 0.6 * h1), s * 0.04, 0, 7); g.fill(); }
    } else {
      // een muur telt alleen als hij naast het veld staat of in het veld; de rest blijft achtergrond
      const near = (dx, dy) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < game.w && yy < game.h && game.free[yy * game.w + xx]; };
      const inside = x > 0 && y > 0 && x < game.w - 1 && y < game.h - 1 || near(1, 0) || near(-1, 0) || near(0, 1) || near(0, -1) || near(1, 1) || near(-1, -1) || near(1, -1) || near(-1, 1);
      if (!inside) continue;
      g.fillStyle = 'rgba(0,0,0,.28)'; rr(g, px + s * 0.06, py + s * 0.1, s * 0.9, s * 0.9, s * 0.18); g.fill();
      g.fillStyle = wd.wall; rr(g, px + s * 0.04, py + s * 0.06, s * 0.92, s * 0.9, s * 0.18); g.fill();
      const tg = g.createLinearGradient(0, py, 0, py + s); tg.addColorStop(0, wd.top); tg.addColorStop(1, wd.wall);
      g.fillStyle = tg; rr(g, px + s * 0.04, py + s * 0.02, s * 0.92, s * 0.78, s * 0.18); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, px + s * 0.1, py + s * 0.06, s * 0.8, s * 0.12, s * 0.06); g.fill();
      wallIcon(g, wd.icon, px + s / 2, py + s * 0.44, s, hash(x, y));
    }
  }
  return cv;
}

// ---------------------------------------------------------------- de slang
const center = (game, i, L) => ({ x: L.ox + ((i % game.w) + 0.5) * L.s, y: L.oy + (((i / game.w) | 0) + 0.5) * L.s });

// punten van het lijf: alle vakjes van staart tot kop; `partial` = hoeveel van de laatste glijdende vakjes er al bij zijn (kommagetal)
export function bodyPoints(game, L, anim, t) {
  const pts = game.path.map((i) => center(game, i, L));
  if (!anim) return pts;
  // tijdens het glijden: de kop is nog onderweg, dus kappen we de laatste `len` vakjes af op de afgelegde afstand
  const k = Math.min(1, (t - anim.t0) / anim.dur), e = 1 - Math.pow(1 - k, 2);
  const fromIdx = pts.length - anim.len - 1;           // het vakje waar de kop begon
  const dist = e * anim.len;
  const whole = Math.floor(dist), frac = dist - whole;
  const out = pts.slice(0, fromIdx + 1 + whole);
  if (whole < anim.len && frac > 0) { const a = pts[fromIdx + whole], b = pts[fromIdx + whole + 1]; out.push({ x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac }); }
  return out;
}

export function drawSnake(g, game, L, pts, dir, t, opts = {}) {
  const s = L.s, bw = s * 0.64;
  if (!pts.length) return;
  const path = () => { g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y); if (pts.length === 1) g.lineTo(pts[0].x + 0.01, pts[0].y); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // schaduw, rand, lijf en lichte buik
  g.translate(s * 0.05, s * 0.08); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = bw + s * 0.1; path(); g.stroke(); g.translate(-s * 0.05, -s * 0.08);
  g.strokeStyle = '#14451e'; g.lineWidth = bw + s * 0.1; path(); g.stroke();
  const win = opts.win;
  const dead = opts.dead;
  g.strokeStyle = win ? `hsl(${(t * 140) % 360},75%,52%)` : dead ? '#7a8a72' : '#4cba4a'; g.lineWidth = bw; path(); g.stroke();
  g.strokeStyle = win ? `hsl(${(t * 140 + 40) % 360},85%,70%)` : dead ? '#a8b8a0' : '#97e36a'; g.lineWidth = bw * 0.46; g.translate(0, -bw * 0.12); path(); g.stroke(); g.translate(0, bw * 0.12);
  // schubben: een ruitje bij elk vakje (op de hoek zit het precies in het midden)
  g.fillStyle = 'rgba(20,90,40,.55)';
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x);
    g.save(); g.translate(mx, my); g.rotate(ang); g.beginPath(); g.moveTo(-bw * 0.2, 0); g.lineTo(0, -bw * 0.22); g.lineTo(bw * 0.2, 0); g.lineTo(0, bw * 0.22); g.closePath(); g.fill(); g.restore();
  }
  // staart: een klein puntje
  const tl = pts[0]; g.fillStyle = '#2f9a3a'; g.strokeStyle = '#14451e'; g.lineWidth = s * 0.05; g.beginPath(); g.arc(tl.x, tl.y, bw * 0.34, 0, 7); g.fill(); g.stroke();
  g.restore();
  // kop met rode muts en zonnebril
  const hd = pts[pts.length - 1];
  drawHead(g, hd.x, hd.y, s, dir, t, opts);
}

export function drawHead(g, x, y, s, dir, t, opts = {}) {
  const d = DIRS[dir] || DIRS[1], dx = d[0], dy = d[1];
  const squash = opts.squash || 0;
  g.save(); g.translate(x, y);
  g.scale(1 + squash * (dx ? -0.12 : 0.12), 1 + squash * (dy ? -0.12 : 0.12));
  const r = s * 0.44, ox = dx * r * 0.14, oy = dy * r * 0.14; // het gezicht kijkt een beetje de kant op waar hij heen glijdt
  // tong: flikkert af en toe naar voren
  const flick = Math.sin(t * 2.2) > 0.8 || opts.tongue;
  if (flick) { g.strokeStyle = '#e8283a'; g.lineWidth = s * 0.05; g.lineCap = 'round'; const L = s * 0.42, px = -dy, py = dx; g.beginPath(); g.moveTo(dx * r * 0.7, dy * r * 0.7 + r * 0.25); g.lineTo(dx * (r + L * 0.65), dy * (r + L * 0.65) + r * 0.25); g.stroke(); g.beginPath(); g.moveTo(dx * (r + L * 0.65), dy * (r + L * 0.65) + r * 0.25); g.lineTo(dx * (r + L) + px * s * 0.08, dy * (r + L) + py * s * 0.08 + r * 0.25); g.moveTo(dx * (r + L * 0.65), dy * (r + L * 0.65) + r * 0.25); g.lineTo(dx * (r + L) - px * s * 0.08, dy * (r + L) - py * s * 0.08 + r * 0.25); g.stroke(); }
  // hoofd
  g.fillStyle = '#14451e'; g.beginPath(); g.ellipse(ox, oy + s * 0.03, r + s * 0.05, r * 0.94 + s * 0.05, 0, 0, 7); g.fill();
  const hg = g.createRadialGradient(ox - r * 0.3, oy - r * 0.4, r * 0.1, ox, oy, r * 1.1); hg.addColorStop(0, '#9bf073'); hg.addColorStop(1, '#3fae45');
  g.fillStyle = hg; g.beginPath(); g.ellipse(ox, oy, r, r * 0.94, 0, 0, 7); g.fill();
  // snuit en neusgaten
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(ox, oy + r * 0.42, r * 0.5, r * 0.28, 0, 0, 7); g.fill();
  g.fillStyle = '#14451e'; for (const sg of [-1, 1]) { g.beginPath(); g.arc(ox + sg * r * 0.14, oy + r * 0.38, r * 0.05, 0, 7); g.fill(); }
  g.strokeStyle = '#14451e'; g.lineWidth = s * 0.035; g.lineCap = 'round'; g.beginPath(); g.arc(ox, oy + r * 0.34, r * 0.28, 0.25, Math.PI - 0.25); g.stroke();
  // zonnebril
  const gy = oy - r * 0.08;
  g.fillStyle = '#10141c';
  for (const sg of [-1, 1]) { g.beginPath(); g.roundRect(ox + sg * r * 0.38 - r * 0.3, gy - r * 0.2, r * 0.6, r * 0.44, r * 0.16); g.fill(); }
  g.fillRect(ox - r * 0.1, gy - r * 0.1, r * 0.2, r * 0.08);
  g.strokeStyle = '#10141c'; g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(ox - r * 0.7, gy - r * 0.08); g.lineTo(ox - r * 0.95, gy - r * 0.15); g.moveTo(ox + r * 0.7, gy - r * 0.08); g.lineTo(ox + r * 0.95, gy - r * 0.15); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.6)'; for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(ox + sg * r * 0.38 - r * 0.1, gy - r * 0.1, r * 0.1, r * 0.05, -0.4, 0, 7); g.fill(); }
  if (opts.dead) { g.strokeStyle = '#ff5a5a'; g.lineWidth = r * 0.13; g.lineCap = 'round'; for (const sg of [-1, 1]) { const cx = ox + sg * r * 0.38; g.beginPath(); g.moveTo(cx - r * 0.16, gy - r * 0.12); g.lineTo(cx + r * 0.16, gy + r * 0.14); g.moveTo(cx + r * 0.16, gy - r * 0.12); g.lineTo(cx - r * 0.16, gy + r * 0.14); g.stroke(); } }
  // rode kabouterhoed: puntmuts, een beetje scheef, met witte pompon
  const bx = ox, by = oy - r * 0.62, tipx = ox + r * 0.55, tipy = oy - r * 1.95;
  const hat = g.createLinearGradient(bx - r * 0.8, by, tipx, tipy); hat.addColorStop(0, '#9a1a14'); hat.addColorStop(1, '#f0503a');
  g.fillStyle = hat; g.strokeStyle = '#4a0a08'; g.lineWidth = s * 0.04; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(bx - r * 0.86, by + r * 0.1); g.quadraticCurveTo(bx - r * 0.5, by - r * 0.9, tipx, tipy); g.quadraticCurveTo(bx + r * 0.4, by - r * 0.7, bx + r * 0.86, by + r * 0.1); g.quadraticCurveTo(bx, by + r * 0.34, bx - r * 0.86, by + r * 0.1); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(bx, by + r * 0.14, r * 0.84, r * 0.17, 0, 0, Math.PI); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(tipx, tipy, r * 0.16, 0, 7); g.fill();
  g.restore();
}

// ---------------------------------------------------------------- deeltjes (stof bij een botsing, confetti bij winst)
export class Particles {
  constructor() { this.p = []; }
  burst(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (o.speed || 80) * (0.4 + Math.random()); this.p.push({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), life: 0, max: (o.life || 0.6) * (0.6 + Math.random() * 0.8), r: (o.r || 3) * (0.6 + Math.random()), c: o.colors ? o.colors[(Math.random() * o.colors.length) | 0] : '#fff', g: o.g ?? 0, star: !!o.star }); } }
  update(dt) { for (const q of this.p) { q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; } this.p = this.p.filter((q) => q.life < q.max); }
  draw(g) { for (const q of this.p) { const k = 1 - q.life / q.max; g.globalAlpha = Math.max(0, k); g.fillStyle = q.c; if (q.star) { g.save(); g.translate(q.x, q.y); g.rotate(q.life * 6); g.fillRect(-q.r, -q.r * 0.4, q.r * 2, q.r * 0.8); g.restore(); } else { g.beginPath(); g.arc(q.x, q.y, q.r * k + 0.5, 0, 7); g.fill(); } } g.globalAlpha = 1; }
}
