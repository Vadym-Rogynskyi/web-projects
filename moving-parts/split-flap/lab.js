import { createLab, fmt } from '../lib/lab.js';
/* Departures for the search. Each column of the board is one spool, so each column is one list of characters. */
const CITY = 'Amsterdam Athens Atlanta Bangkok Barcelona Berlin Bogota Boston Brussels Cairo Charlotte Chicago Dallas Delhi Denver Dubai Dublin Helsinki Hickory Houston Istanbul Kyiv Lagos Lima Lisbon London Madrid Manila Miami Milan Montreal Munich Nairobi Osaka Oslo Paris Prague Quito Rome Santiago Seattle Seoul Sydney Tokyo Toronto Vienna Warsaw Zurich'.toUpperCase().split(' ');
const two = v => String(v).padStart(2, '0');
/* Runs through the list and back again, so every change also happens in reverse, as it does on average on a real board. */
export function columns(id, rows, seed) {
  let s = seed; const r = n => { s = (s * 48271) % 2147483647; return Math.floor(s / 2147483647 * n); }, L = [];
  for (let i = 0; i < rows; i++) L.push(CITY[r(CITY.length)].padEnd(10) + two(r(24)) + ':' + two(r(12) * 5) + ' ' + 'ABCD'[r(4)] + (1 + r(9)));
  const all = L.concat(L.slice(0, -1).reverse()), out = [];
  for (let k = 0; k < L[0].length; k++) { const c = [id[all[0][k]]]; for (const t of all) if (id[t[k]] !== c[c.length - 1]) c.push(id[t[k]]); if (c.length > 1) out.push(Uint8Array.from(c)); }
  return out;
}
/* Average flaps per change. ord[place] = character; a character may sit in several places. */
export function score(cols, ord, each) {
  const N = ord.length, next = new Uint8Array(N * N).fill(255); // steps from a place to the next copy of a character
  for (let c = 0; c < N; c++) { let d = 255; for (let p = 2 * N - 1; p >= 0; p--) { if (ord[p % N] === c) d = 0; else if (d < 255) d++; if (p < N) next[p * N + c] = d; } }
  let sum = 0, n = 0; for (const col of cols) { let p = next[col[0]]; for (let i = 1; i < col.length; i++) { const d = next[p * N + col[i]], q = (p + d) % N; sum += d; n++; if (each) each(d, p, q); p = q; } } return sum / n;
}
export default function (st) {
  const S = st.state, CH = [...S.CH], N = S.N, id = Object.fromEntries(CH.map((c, i) => [c, i])), KEEP = N - 10, SPARE = new Set([...".-+/°?&'→●"].map(c => id[c]));
  const lab = createLab(), train = columns(id, 420, 11), exam = columns(id, 4000, 777), az = CH.map((_, i) => i), used = az.filter(i => !SPARE.has(i)), c0 = score(exam, az);
  let mode = 'spare', ord = az.slice(), best = az.slice(), cur = score(train, ord), bc = cur, bx = c0, T = 0, it = 0, run = false, hist = [[0, cur]], rate = 13, seed = 5; const R = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, TOTAL = 40000;
  const rA = lab.read('a', 'A to Z: flaps per change'), rB = lab.read('b', 'Best spool so far'), rS = lab.read('s', 'Time saved'), rI = lab.read('i', 'Spools tried');
  const reset = () => { run = false; ord = az.slice(); best = az.slice(); cur = bc = score(train, ord); bx = c0; it = 0; hist = [[0, cur]]; };
  lab.seg('The search may', [['order', 'Only reorder'], ['spare', 'Reuse spare flaps']], mode, v => { mode = v; reset(); lbl(); draw(); });
  const go = lab.button('Start searching', () => { if (it >= TOTAL) reset(); run = !run; lbl(); }), lbl = () => { go.textContent = run ? 'Pause' : it >= TOTAL ? 'Search again' : it ? 'Keep going' : 'Start searching'; };
  const put = o => { S.setOrder(o.map(i => CH[i]).join('')); S.show(); scrollTo({ top: 0, behavior: 'smooth' }); };
  lab.button('Load on the board', () => put(best)); lab.button('Back to A to Z', () => put(az)); lab.slider('Flaps a second', 4, 40, 1, rate, v => v + '', v => { rate = v; draw(); });
  const one = () => { it++; T = .9 * (1 - it / TOTAL) ** 2 + .004; const x = Math.floor(R() * N), y = Math.floor(R() * N), a = ord[x], b = ord[y]; let undo;
    if (mode === 'spare' && R() < .4) { let n = 0; for (const c of ord) if (c === a) n++; if (!SPARE.has(a) && n < 2) return; ord[x] = used[Math.floor(R() * used.length)]; undo = () => { ord[x] = a; }; } else { if (a === b) return; ord[x] = b; ord[y] = a; undo = () => { ord[x] = a; ord[y] = b; }; }
    const c = score(train, ord); if (c <= cur || R() < Math.exp((cur - c) / T)) { cur = c; if (c < bc - 1e-9) { bc = c; best = ord.slice(); } } else undo(); };
  const c1 = lab.chart('The search at work', '', w => w < 560 ? 280 : 300, P => { P.axes({ x: [0, TOTAL], y: [0, 32], xl: 'Spools tried', yl: 'Flaps per change', xf: v => v ? v / 1000 + 'k' : '0', top: 30 }); P.line([[0, 24], [TOTAL, 24]], P.soft, 2, [7, 5]); P.line(hist, P.hot, 3); P.legend([['Half a turn: 24 flaps', P.soft], ['Search', P.hot]]); }, { wide: true });
  const why = [...document.querySelectorAll('#lab figcaption')].find(e => e.textContent.startsWith('The search at work'))?.querySelector('span');
  const ring = (t, n, get) => lab.chart(t, n, w => Math.min(w, 350), P => { const g = P.g, cx = P.w / 2, cy = P.h / 2, Q = Math.min(cx, cy) - 24, o = get(), pt = i => { const a = i / N * 2 * Math.PI - Math.PI / 2; return [cx + Math.cos(a) * Q, cy + Math.sin(a) * Q]; }, m = new Float64Array(N * N), n = {}; score(train, o, (d, p, q) => { m[p * N + q]++; }); const mw = Math.max(...m); o.forEach(c => { n[c] = (n[c] || 0) + 1; });
    g.strokeStyle = P.soft; g.lineWidth = 1.2; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const v = m[a * N + b] / mw; if (v < .08) continue; const [x, y] = pt(a), [u, w] = pt(b); g.globalAlpha = Math.min(.9, v); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(cx, cy, u, w); g.stroke(); } g.globalAlpha = 1;
    o.forEach((c, i) => { const [x, y] = pt(i), k = 1 + 13 / Q; P.text(CH[c] === ' ' ? '\u2423' : CH[c], cx + (x - cx) * k, cy + (y - cy) * k, n[c] > 1 ? P.hot : P.ink, 'center', 13, 700); }); });
  const c2 = ring('The A to Z spool', 'All 48 flaps in order. Lines join characters that often follow one another. Ten symbols are never needed on a departure.', () => az), c3 = ring('The best spool found', 'Characters that now appear more than once are highlighted. The \u2423 sign is a blank flap.', () => best);
  const c4 = lab.chart('How long until you can read it?', 'Share of changing letters that have settled, at the flap speed you set.', 270, P => { const f = o => { const h = new Float64Array(N); let n = 0; score(exam, o, d => { h[d]++; n++; }); let s = 0; return Array.from(h, (v, i) => [i / rate, s += v / n * 100]); }; P.axes({ x: [0, N / rate], y: [0, 100], xl: 'Seconds', xf: v => fmt(v, 1), yf: v => v + '%', top: 30 }); P.line(f(az), P.soft, 3); P.line(f(best), P.hot, 3.5); P.legend([['A to Z', P.soft], ['Best spool', P.hot]]); }, { wide: true });
  const draw = () => { rA(c0.toFixed(1)); rB(bx.toFixed(1)); rS(Math.round((1 - bx / c0) * 100) + '%'); rI(fmt(it)); if (why) why.textContent = mode === 'order' ? 'Watch closely: nothing happens. Turning from A to B and later from B back to A always adds up to one full turn, whatever sits in between. So on random departures every order averages exactly half a turn.' : 'Ten symbols are never used on a departure. The search may swap them for second copies of common characters, so the next copy is closer. The board then shows a blank wherever it needs a missing symbol.'; c1(); c2(); c3(); c4(); };
  let fr = 0; lab.onLive(() => { if (!run) return; const t = performance.now(); while (it < TOTAL && performance.now() - t < 13) for (let k = 0; k < 10 && it < TOTAL; k++) one(); hist.push([it, cur]); if (hist.length > 600) hist = hist.filter((_, i) => i % 2 === 0 || i === hist.length - 1); if (it >= TOTAL) { run = false; lbl(); } if (++fr % 6 === 0 || !run) { bx = score(exam, best); draw(); } }); draw(); lbl();
  window.__labstate = { put: () => put(best), finish(m) { mode = m; reset(); while (it < TOTAL) { one(); if (it % 100 === 0) hist.push([it, cur]); } bx = score(exam, best); lbl(); draw(); return { train: bc, exam: bx, best: best.map(i => CH[i]).join(''), missing: used.filter(i => !best.includes(i)).length }; },
    test() { /* a slow, independent count: turn the spool one flap at a time */ const walk = (cols, o) => { let s = 0, n = 0; for (const c of cols) { let p = o.indexOf(c[0]); for (let i = 1; i < c.length; i++) { while (o[p] !== c[i]) { p = (p + 1) % N; s++; } n++; } } return s / n; }; let flat = 0; for (let k = 0; k < 200; k++) { const o = az.slice().sort(() => R() - .5); flat = Math.max(flat, Math.abs(score(train, o) - N / 2)); } const f = this.finish('spare'); return { c0, flat, ...f, gap: Math.abs(walk(exam, best) - f.exam), size: best.length }; } };
}
