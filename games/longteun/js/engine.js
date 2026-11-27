// Spelregels van LongTe-Un: de slang glijdt in een richting tot hij een muur, de rand of zijn eigen lijf raakt. Bedek elk vrij vakje om te winnen.
import { LEVELS } from './levels-data.js';
export const DIRS = [[0, -1, 'U'], [1, 0, 'R'], [0, 1, 'D'], [-1, 0, 'L']];
export const LEVEL_COUNT = LEVELS.length;

export class Game {
  constructor(n) {
    const def = LEVELS[n - 1];
    this.n = n;
    this.rows = def.r; this.solution = def.s;
    this.h = def.r.length; this.w = def.r[0].length;
    this.free = new Uint8Array(this.w * this.h);
    this.start = 0;
    def.r.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '#') this.free[y * this.w + x] = 1; if (c === 'S') this.start = y * this.w + x; }));
    this.total = this.free.reduce((a, b) => a + b, 0);
    this.reset();
  }
  reset() {
    this.vis = new Uint8Array(this.w * this.h);
    this.vis[this.start] = 1;
    this.path = [this.start];       // alle vakjes die de slang bedekt, van staart naar kop
    this.history = [];              // per zet: { dir, len }
    this.head = this.start;
    this.moves = 0;
  }
  get covered() { return this.path.length; }
  get won() { return this.path.length === this.total; }
  // welke vakjes zou de slang bedekken als hij nu die kant op gaat?
  preview(d) {
    const out = []; let x = this.head % this.w, y = (this.head / this.w) | 0;
    for (;;) {
      x += DIRS[d][0]; y += DIRS[d][1];
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) break;
      const i = y * this.w + x;
      if (!this.free[i] || this.vis[i]) break;
      out.push(i);
    }
    return out;
  }
  move(d) {
    const cells = this.preview(d);
    if (!cells.length) return null;
    for (const c of cells) { this.vis[c] = 1; this.path.push(c); }
    this.head = cells[cells.length - 1];
    this.history.push({ dir: d, len: cells.length });
    this.moves++;
    return cells;
  }
  undo() {
    const h = this.history.pop();
    if (!h) return false;
    for (let k = 0; k < h.len; k++) { this.vis[this.path.pop()] = 0; }
    this.head = this.path[this.path.length - 1];
    this.moves--;
    return true;
  }
  // de volgende zet uit de opgeslagen oplossing, als de speler nog op die weg zit
  hint() {
    const mine = this.history.map((m) => DIRS[m.dir][2]).join('');
    if (!this.solution.startsWith(mine)) return null;
    const next = this.solution[mine.length];
    return next ? DIRS.findIndex((q) => q[2] === next) : null;
  }
}
