// Elevator simulation. Same passengers, same cars, three different ways of deciding who goes where.
export const B = { floors: 20, cars: 4, cap: 13, h: 3.6, vmax: 3.5, acc: 1.1, dwell: 2.0, board: .8, door: 1.6 };
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const PATTERNS = { morning: { name: 'Morning', rate: 23, up: .88, down: .06 }, lunch: { name: 'Lunch', rate: 22, up: .42, down: .44 }, evening: { name: 'Evening', rate: 25, up: .05, down: .9 } };
export function passengers(pattern, seed, minutes, rate) { // rate: people a minute, random (Poisson) arrivals
  const p = PATTERNS[pattern], r = rng(seed), out = []; let t = 0; const top = () => 1 + Math.floor(r() * (B.floors - 1));
  while (t < minutes * 60) { t += -Math.log(1 - r()) * 60 / (rate || p.rate); const k = r(); let from, to; if (k < p.up) { from = 0; to = top(); } else if (k < p.up + p.down) { from = top(); to = 0; } else { from = top(); do to = top(); while (to === from); } out.push({ id: out.length, t, from, to, car: -1, on: -1, off: -1 }); } return out;
}
export class Sim {
  constructor(mode, list) { this.mode = mode; this.list = list; this.t = 0; this.next = 0; this.wait = Array.from({ length: B.floors }, () => []); this.done = []; this.stops = 0; this.cars = Array.from({ length: B.cars }, (_, i) => ({ i, y: 0, v: 0, dir: 0, state: 'idle', timer: 0, door: 0, load: [], floor: 0, target: null })); }
  zone(car) { const n = B.floors - 1, a = 1 + Math.round(car * n / B.cars), b = 1 + Math.round((car + 1) * n / B.cars); return [a, b]; }
  stopsOf(c) { const s = new Set(c.load.map(p => p.to)); for (const q of this.wait) for (const p of q) if (p.car === c.i) s.add(p.from); return s; }
  eta(c, f, dir) { // rough seconds until this car can pick up at floor f going dir
    const s = [...this.stopsOf(c)], per = B.h / B.vmax, stop = B.dwell + B.door * 2 + 3; const here = c.y / B.h; const ups = s.length ? Math.max(...s) : here, dn = s.length ? Math.min(...s) : here; const d = c.dir; let dist, n; const between = (a, b) => s.filter(x => x > Math.min(a, b) && x < Math.max(a, b)).length;
    if (!d) { dist = Math.abs(f - here); n = 0; } else if (d > 0) { if (f >= here && dir > 0) { dist = f - here; n = between(here, f); } else { const top = Math.max(ups, f); dist = top - here + top - f; n = s.length; } } else { if (f <= here && dir < 0) { dist = here - f; n = between(here, f); } else { const bot = Math.min(dn, f); dist = here - bot + f - bot; n = s.length; } }
    return dist * per + n * stop + Math.max(0, c.load.length - B.cap * .6) * 3;
  }
  assign(p) { const dir = Math.sign(p.to - p.from); let best = 0, bc = 1e9; for (const c of this.cars) { let k = this.eta(c, p.from, dir); const mine = this.wait[p.from].filter(q => q.car === c.i), queued = this.wait.flat().filter(q => q.car === c.i).length;
      if (this.mode === 'nearest') k += mine.length >= B.cap ? 40 : 0; // buttons only: the system cannot know where people are going
      if (this.mode === 'zones') { const f = p.from === 0 ? p.to : p.from, [a, b] = this.zone(c.i); k += f >= a && f < b ? 0 : 1e4; }
      if (this.mode === 'grouped') { const s = this.stopsOf(c), dest = new Set([...c.load.map(q => q.to), ...this.wait.flat().filter(q => q.car === c.i).map(q => q.to)]); const over = mine.filter(q => Math.sign(q.to - q.from) === dir).length; const W = Sim.W; k += (s.has(p.from) ? 0 : W[0]) + (dest.has(p.to) ? 0 : W[1] + W[2] * dest.size) + Math.max(0, over + 1 - B.cap) * 60 + queued * W[3]; }
      if (k < bc) { bc = k; best = c.i; } } p.car = best; this.wait[p.from].push(p); }
  step(dt) { this.t += dt; while (this.next < this.list.length && this.list[this.next].t <= this.t) this.assign(this.list[this.next++]); for (const c of this.cars) this.move(c, dt); }
  move(c, dt) {
    if (c.state === 'open') { c.door = Math.min(1, c.door + dt / B.door); if (c.door < 1) return; c.timer -= dt; if (c.timer > 0) return; const f = c.floor; const out = c.load.findIndex(p => p.to === f); if (out >= 0) { const p = c.load.splice(out, 1)[0]; p.off = this.t; this.done.push(p); c.timer = B.board; return; }
      const s = c.load; if (!s.length) { const up = this.wait[f].some(p => p.car === c.i && p.to > f), dn = this.wait[f].some(p => p.car === c.i && p.to < f); const beyond = [...this.stopsOf(c)]; if (c.dir >= 0 && !up && dn && !beyond.some(x => x > f)) c.dir = -1; else if (c.dir <= 0 && !dn && up && !beyond.some(x => x < f)) c.dir = 1; else if (!c.dir) c.dir = up ? 1 : dn ? -1 : 0; }
      if (c.load.length < B.cap) { const k = this.wait[f].findIndex(p => p.car === c.i && (!c.dir || Math.sign(p.to - f) === c.dir)); if (k >= 0) { const p = this.wait[f].splice(k, 1)[0]; p.on = this.t; if (!c.dir) c.dir = Math.sign(p.to - f); c.load.push(p); c.timer = B.board; return; } } c.state = 'close'; if (c.load.length >= B.cap) this.wait[f].filter(p => p.car === c.i && Math.sign(p.to - f) === c.dir).forEach(p => { this.wait[f].splice(this.wait[f].indexOf(p), 1); this.assign(p); }); return; }
    if (c.state === 'close') { c.door = Math.max(0, c.door - dt / B.door); if (c.door <= 0) c.state = 'idle'; return; }
    const s = [...this.stopsOf(c)]; if (c.state === 'idle') { if (!s.length) { c.dir = 0; return; }
      const f = c.floor; if (!c.dir) { const n = s.reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a); c.dir = Math.sign(n - f); } if (this.serves(c, f)) { this.open(c, f); return; } if (!s.some(x => (x - f) * c.dir > 0)) { c.dir = -c.dir; if (this.serves(c, f) || !s.some(x => (x - f) * c.dir > 0)) { this.open(c, f); return; } } c.state = 'run'; }
    if (c.state === 'run') { const brake = c.v * c.v / (2 * B.acc), y = c.y; let tgt = null; const cand = s.filter(x => (x * B.h - y) * c.dir >= brake - .02).sort((a, b) => (a - b) * c.dir); for (const x of cand) if (this.serves(c, x) || x === cand[cand.length - 1]) { tgt = x; break; } if (c.target != null && s.includes(c.target) && (c.target * B.h - y) * c.dir > 0 && (this.serves(c, c.target) || tgt == null) && (tgt == null || Math.abs(c.target * B.h - y) < Math.abs(tgt * B.h - y))) tgt = c.target; // already braking for it
      if (tgt == null) { if (c.target != null) tgt = c.target; else tgt = clampF(Math.round((y + c.dir * brake) / B.h)); } c.target = tgt; const d = Math.abs(tgt * B.h - y); if (d < .02 && c.v < .3) { c.y = tgt * B.h; c.v = 0; c.floor = tgt; c.target = null; if (s.includes(tgt)) this.open(c, tgt); else { c.state = 'idle'; c.dir = 0; } return; } const vm = Math.min(B.vmax, Math.sqrt(2 * B.acc * d)); c.v = Math.min(vm, c.v + B.acc * dt); const sgn = Math.sign(tgt * B.h - y); let ny = y + sgn * Math.max(c.v, .12) * dt; if ((tgt * B.h - ny) * sgn < 0) ny = tgt * B.h; c.y = ny; c.floor = Math.round(ny / B.h); }
  }
  serves(c, f) { if (c.load.some(p => p.to === f)) return true; return this.wait[f].some(p => p.car === c.i && Math.sign(p.to - f) === c.dir) && c.load.length < B.cap; }
  open(c, f) { c.state = 'open'; c.floor = f; c.y = f * B.h; c.v = 0; c.timer = B.dwell * .5; this.stops++; }
  stats() { const d = this.done; const a = (f) => d.length ? d.reduce((s, p) => s + f(p), 0) / d.length : 0; const w = d.map(p => p.on - p.t).sort((x, y) => x - y); return { n: d.length, wait: a(p => p.on - p.t), ride: a(p => p.off - p.on), total: a(p => p.off - p.t), p90: w[Math.floor(w.length * .9)] || 0, stops: this.stops, energy: 0 }; }
}
Sim.W = [15, 30, 2, 2];
const clampF = f => Math.max(0, Math.min(B.floors - 1, f));
export function compare(pattern, seeds = 6, minutes = 30) { const out = {}; for (const m of ['nearest', 'zones', 'grouped']) { const acc = { wait: 0, total: 0, p90: 0, stops: 0, n: 0 }; for (let s = 0; s < seeds; s++) { const sim = new Sim(m, passengers(pattern, 100 + s, minutes)); const end = minutes * 60 + 1500; while (sim.t < end && (sim.done.length < sim.list.length)) sim.step(.1); const r = sim.stats(); r.left = sim.list.length - sim.done.length; for (const k of Object.keys(acc)) acc[k] += r[k] / seeds; acc.left = (acc.left || 0) + r.left; } out[m] = acc; } return out; }

export const RULES = ['nearest', 'zones', 'grouped'];
/* One experiment: one rule, one crowd, run until everybody has arrived (two hours at most). Used by the lab. */
export function trial(mode, pattern, seed, rate, cars = 4, minutes = 30, dt = .1) { const keep = B.cars; B.cars = cars; const sim = new Sim(mode, passengers(pattern, seed, minutes, rate)); while (sim.t < 7200 && sim.done.length < sim.list.length) sim.step(dt); B.cars = keep; const trips = sim.done.map(p => p.off - p.t); return { total: trips.reduce((a, b) => a + b, 0) / trips.length, wait: sim.done.reduce((a, p) => a + p.on - p.t, 0) / trips.length, trips, left: sim.list.length - sim.done.length, stops: sim.stops }; }
const T95 = [0, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13];
export function interval(v) { const n = v.length, m = v.reduce((a, b) => a + b, 0) / n; if (n < 2) return { m, h: 0, n }; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { m, h: (T95[n - 1] || 1.96) * s / Math.sqrt(n), n }; }
