// Pure maths: indicators, scanner rules, backtests. No page code, so it can be tested on its own.
export const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
export const rets = c => c.map((v, i) => i && c[i - 1] > 0 && v > 0 ? v / c[i - 1] - 1 : 0);
export const pct = (a, v) => 100 * a.filter(x => x <= v).length / a.length;
export function sma(c, n) { const o = Array(c.length).fill(null); let s = 0; for (let i = 0; i < c.length; i++) { s += c[i]; if (i >= n) s -= c[i - n]; if (i >= n - 1) o[i] = s / n; } return o; }
export function ema(c, n) { const k = 2 / (n + 1), o = Array(c.length).fill(null); if (c.length < n) return o; let e = mean(c.slice(0, n)); o[n - 1] = e; for (let i = n; i < c.length; i++) o[i] = e = c[i] * k + e * (1 - k); return o; }
export function rsi(c, n = 14) { // Wilder smoothing
  const o = Array(c.length).fill(null); if (c.length <= n) return o; let u = 0, d = 0;
  for (let i = 1; i <= n; i++) { const x = c[i] - c[i - 1]; x > 0 ? u += x : d -= x; } u /= n; d /= n; o[n] = d ? 100 - 100 / (1 + u / d) : 100;
  for (let i = n + 1; i < c.length; i++) { const x = c[i] - c[i - 1]; u = (u * (n - 1) + Math.max(0, x)) / n; d = (d * (n - 1) + Math.max(0, -x)) / n; o[i] = d ? 100 - 100 / (1 + u / d) : 100; } return o;
}
export function boll(c, n = 20, k = 2) { const m = sma(c, n); return m.map((v, i) => { if (v == null) return null; const s = sd(c.slice(i - n + 1, i + 1)); return [v - k * s, v, v + k * s]; }); }
export function corr(a, b) { const n = Math.min(a.length, b.length); a = a.slice(-n); b = b.slice(-n); const x = mean(a), y = mean(b); let p = 0, q = 0, r = 0; for (let i = 0; i < n; i++) { p += (a[i] - x) * (b[i] - y); q += (a[i] - x) ** 2; r += (b[i] - y) ** 2; } return p / Math.sqrt(q * r || 1); }

/* Strategies return the position wanted after each close: 1 long, 0 flat, -1 short. */
export const STRATS = {
  trend: { n: 'Moving-average trend', say: p => `long while the ${p.a}-day average is above the ${p.b}-day`, a: [5, 100, 20, 'Fast average'], b: [20, 250, 100, 'Slow average'], ga: [5, 10, 20, 30, 50, 80], gb: [50, 80, 100, 150, 200, 250], ok: p => p.a < p.b,
    f(c, p, sh) { const x = sma(c, p.a), y = sma(c, p.b); return c.map((_, i) => y[i] == null ? 0 : x[i] > y[i] ? 1 : sh ? -1 : 0); } },
  rsi: { n: 'Buy the dip (RSI)', say: p => `buy when 14-day RSI drops under ${p.a}, sell when it passes ${p.b}`, a: [10, 45, 30, 'Buy below RSI'], b: [40, 85, 55, 'Sell above RSI'], ga: [20, 25, 30, 35, 40, 45], gb: [50, 55, 60, 65, 70, 80], ok: p => p.a < p.b,
    f(c, p) { const r = rsi(c); let on = 0; return r.map(v => { if (v == null) return 0; if (!on && v < p.a) on = 1; else if (on && v > p.b) on = 0; return on; }); } },
  breakout: { n: 'Breakout', say: p => `buy a new ${p.a}-day closing high, leave on a ${p.b}-day closing low`, a: [10, 250, 50, 'Entry high, days'], b: [5, 120, 25, 'Exit low, days'], ga: [20, 40, 60, 100, 150, 200], gb: [10, 20, 30, 50, 80, 120], ok: () => true,
    f(c, p, sh) { let on = 0; return c.map((v, i) => { if (i < p.a) return 0; const hi = Math.max(...c.slice(i - p.a, i)), lo = Math.min(...c.slice(Math.max(0, i - p.b), i)); if (v > hi) on = 1; else if (on === 1 && v < lo) on = 0; if (sh && on < 1 && v < Math.min(...c.slice(i - p.a, i))) on = -1; else if (on === -1 && v > Math.max(...c.slice(Math.max(0, i - p.b), i))) on = 0; return on; }); } },
  momentum: { n: 'Momentum', say: p => `long while price is above its level ${p.a} days ago, checked every ${p.b} days`, a: [20, 260, 126, 'Look-back, days'], b: [1, 63, 21, 'Check every, days'], ga: [21, 42, 63, 126, 189, 252], gb: [1, 5, 10, 21, 42, 63], ok: () => true,
    f(c, p, sh) { let on = 0; return c.map((v, i) => { if (i < p.a) return 0; if ((i - p.a) % p.b === 0) on = v > c[i - p.a] ? 1 : sh ? -1 : 0; return on; }); } }
};
/* A signal from today's close is traded at tomorrow's open, with cost charged on every change. */
export function backtest(b, key, p, { short = false, cost = 5 } = {}) {
  const { t, o, c } = b, sig = STRATS[key].f(c, p, short), n = c.length, r = Array(n).fill(0), pos = Array(n).fill(0), k = cost / 1e4;
  for (let i = 1; i < n; i++) {
    const was = i > 1 ? sig[i - 2] : 0, now = sig[i - 1]; pos[i] = now;
    if (!(c[i - 1] > 0 && o[i] > 0 && c[i] > 0)) continue;
    r[i] = (1 + was * (o[i] / c[i - 1] - 1)) * (1 + now * (c[i] / o[i] - 1)) * (1 - k * Math.abs(now - was)) - 1;
  }
  return { t, r, pos, bh: rets(c), sig };
}
export function curve(r, from = 0, to = r.length) { let e = 1; const o = [1]; for (let i = from + 1; i < to; i++) o.push(e *= 1 + r[i]); return o; }
export function stats(x, from = 0, to = x.r.length, bh = false) {
  const r = (bh ? x.bh : x.r).slice(from + 1, to), eq = curve(bh ? x.bh : x.r, from, to), yrs = (Date.parse(x.t[to - 1]) - Date.parse(x.t[from])) / 31557600000, ann = r.length / yrs, s = sd(r);
  let pk = 1, dd = 0; for (const e of eq) { pk = Math.max(pk, e); dd = Math.min(dd, e / pk - 1); }
  const out = { total: eq.at(-1) - 1, cagr: eq.at(-1) > 0 ? eq.at(-1) ** (1 / yrs) - 1 : -1, vol: s * Math.sqrt(ann), sharpe: s ? mean(r) / s * Math.sqrt(ann) : 0, dd, yrs };
  if (!bh) { let n = 0, w = 0, e = 1, live = 0; const end = () => { if (live) { n++; if (e > 1) w++; } e = 1; }; for (let i = from + 1; i < to; i++) { if (x.pos[i] !== live) { end(); live = x.pos[i]; } if (live) e *= 1 + x.r[i]; } end(); out.trades = n; out.win = n ? w / n : 0; out.exp = x.pos.slice(from + 1, to).filter(Boolean).length / r.length; }
  return out;
}
/* Tune on the first 70% only, then score the winner on the 30% it never saw. */
export function tune(b, key, opt) {
  const S = STRATS[key], start = Math.min(252, Math.floor(b.c.length / 5)), cut = start + Math.floor((b.c.length - start) * .7), g = [];
  for (const a of S.ga) for (const q of S.gb) { const p = { a, b: q }; if (!S.ok(p)) { g.push({ p, tr: null, te: null }); continue; } const x = backtest(b, key, p, opt); g.push({ p, tr: stats(x, start, cut).sharpe, te: stats(x, cut).sharpe }); }
  const best = g.filter(x => x.tr != null).sort((x, y) => y.tr - x.tr)[0]; return { g, best, start, cut };
}
export function monte(r, days = 252, paths = 400, seed = 7) { // five-day blocks keep some of the clustering
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, all = [];
  for (let k = 0; k < paths; k++) { let e = 1; const p = [1]; while (p.length <= days) { const j = Math.floor(rnd() * (r.length - 5)); for (let q = 0; q < 5 && p.length <= days; q++) p.push(e *= 1 + r[j + q]); } all.push(p); }
  const band = q => d => { const v = all.map(p => p[d]).sort((a, b) => a - b); return v[Math.floor(q * (v.length - 1))]; }, ds = Array.from({ length: days + 1 }, (_, i) => i);
  return { lo: ds.map(band(.05)), q1: ds.map(band(.25)), mid: ds.map(band(.5)), q3: ds.map(band(.75)), hi: ds.map(band(.95)), loss: all.filter(p => p.at(-1) < 1).length / paths };
}
/* Scanner: plain rules, each worth a score. x = {n, p, prev, c}; c is a year of closes with the live price last. */
export function scan(x) {
  const { c, p, prev, n } = x, out = [], r = rets(c), i = c.length - 1, s60 = sd(r.slice(-61, -1)), mv = p / prev - 1, z = s60 ? mv / s60 : 0, add = (w, k, up, t) => out.push({ w, k, up, t, s: x.s, n });
  if (Math.abs(z) >= 2) add(3 + Math.abs(z), 'Big move', z > 0, `${mv > 0 ? 'up' : 'down'} ${Math.abs(mv * 100).toFixed(1)}%, a ${Math.abs(z).toFixed(1)}σ day`);
  const v = rsi(c), q = v[i]; if (q >= 70) add(2 + (q - 70) / 10, 'Overbought', false, `14-day RSI at ${q.toFixed(0)}`); if (q != null && q <= 30) add(2 + (30 - q) / 10, 'Oversold', true, `14-day RSI at ${q.toFixed(0)}`);
  const hi = Math.max(...c.slice(0, -1)), lo = Math.min(...c.slice(0, -1)); if (p >= hi) add(4, 'One-year high', true, 'highest close in a year so far'); if (p <= lo) add(4, 'One-year low', false, 'lowest close in a year so far');
  const a = sma(c, 50), b = sma(c, 200); for (let k = i; k > i - 5 && k > 0; k--) if (b[k - 1] != null && (a[k] > b[k]) !== (a[k - 1] > b[k - 1])) { const up = a[k] > b[k]; add(3.5, up ? 'Golden cross' : 'Death cross', up, `50-day average crossed ${up ? 'above' : 'below'} the 200-day ${k === i ? 'today' : `${i - k} session${i - k > 1 ? 's' : ''} ago`}`); break; }
  if (b[i] != null && b[i - 1] != null && (p > b[i]) !== (c[i - 1] > b[i - 1])) add(3, 'Crossed 200-day', p > b[i], `moved ${p > b[i] ? 'above' : 'below'} its 200-day average`);
  const v10 = sd(r.slice(-10)), v60 = s60; if (v10 > 1.6 * v60) add(2, 'Volatility jump', false, `10-day volatility is ${(v10 / v60).toFixed(1)} times its 60-day level`);
  return out;
}
/* Market mood, 0 fear to 100 greed. Each part is today's rank within its own past year. */
export function mood(D) {
  const g = k => D[k]?.c, P = [], spy = g('SPY'), roll = (a, n) => a.map((v, i) => i < n ? null : v / a[i - n] - 1).filter(v => v != null), rel = (a, b) => { const n = Math.min(a.length, b.length); a = a.slice(-n); b = b.slice(-n); return roll(a.map((v, i) => v / b[i]), 20); };
  if (g('^VIX')) P.push(['Volatility', 100 - pct(g('^VIX'), g('^VIX').at(-1)), 'VIX against its past year']);
  if (spy) { const m = sma(spy, 50), d = spy.map((v, i) => m[i] ? v / m[i] - 1 : null).filter(v => v != null); P.push(['Trend', pct(d, d.at(-1)), 'S&P 500 against its 50-day average']); }
  const sec = Object.keys(SECT).filter(g); if (sec.length > 7) P.push(['Breadth', 100 * sec.filter(k => g(k).at(-1) > sma(g(k), 50).at(-1)).length / sec.length, 'Sectors above their 50-day average']);
  if (g('HYG') && g('LQD')) { const x = rel(g('HYG'), g('LQD')); P.push(['Credit', pct(x, x.at(-1)), 'Junk bonds against safer bonds']); }
  if (spy && g('GC=F')) { const x = rel(spy, g('GC=F')); P.push(['Risk appetite', pct(x, x.at(-1)), 'Stocks against gold']); }
  const v = P.length ? mean(P.map(x => x[1])) : null; return { v, parts: P, w: v == null ? '' : v < 20 ? 'Extreme fear' : v < 40 ? 'Fear' : v < 60 ? 'Neutral' : v < 80 ? 'Greed' : 'Extreme greed' };
}
export const SECT = { XLK: 'Technology', XLF: 'Financials', XLE: 'Energy', XLV: 'Health care', XLI: 'Industrials', XLY: 'Discretionary', XLP: 'Staples', XLU: 'Utilities', XLB: 'Materials', XLRE: 'Real estate', XLC: 'Communication' };
/* ---- bots: the same rules, run forward one bar at a time ---- */
function decider(key, c, p, sh) {
  if (key === 'trend') { const x = sma(c, p.a), y = sma(c, p.b); return i => y[i] == null ? 0 : x[i] > y[i] ? 1 : sh ? -1 : 0; }
  if (key === 'rsi') { const r = rsi(c); return (i, on) => r[i] == null ? 0 : !on && r[i] < p.a ? 1 : on && r[i] > p.b ? 0 : on; }
  if (key === 'momentum') return i => i < p.a ? 0 : c[i] > c[i - p.a] ? 1 : sh ? -1 : 0;
  const ex = (f, i, n) => f(...c.slice(Math.max(0, i - n), i));
  return (i, on) => { if (i < p.a) return 0; const v = c[i]; if (v > ex(Math.max, i, p.a)) on = 1; else if (on === 1 && v < ex(Math.min, i, p.b)) on = 0; if (sh && on < 1 && v < ex(Math.min, i, p.a)) on = -1; else if (on === -1 && v > ex(Math.max, i, p.b)) on = 0; return on; };
}
export const newBot = x => ({ eq: 1, pos: 0, want: 0, last: null, opened: null, mark: null, n: 0, trades: [], path: [], cost: 5, ...x });
/* Feed a bot every bar it has not seen. It decides at a close and acts at the next open. Returns what it did. */
export function botRun(b, bars, step, now = Date.now() / 1e3) {
  const { t, o, c } = bars, N = t.length, f = decider(b.k, c, b.p, b.short), k = b.cost / 1e4, did = []; let done = N - 1; while (done >= 0 && t[done] + step > now) done--;
  const think = i => { if (b.k === 'momentum') { if (i < b.p.a) { b.want = 0; return; } if (b.n % b.p.b === 0) b.want = f(i, b.pos); b.n++; } else b.want = f(i, b.pos); };
  if (b.last == null) { if (done < 0) return did; b.last = b.opened = t[done]; b.mark = c[done]; b.p0 ??= c[done]; if (!b.path.length) b.path = [[t[done], 1, 1]]; think(done); }
  let i = t.findIndex(x => x > b.last); if (i < 0) return did; if (i === 0) b.gap = 1;
  for (; i < N; i++) {
    if (b.opened !== t[i]) {
      b.eq *= 1 + b.pos * (o[i] / b.mark - 1); b.mark = o[i]; b.opened = t[i];
      if (b.want !== b.pos) {
        if (b.pos) { b.eq *= 1 - k * Math.abs(b.pos); const x = { d: b.pos, in: b.in, out: o[i], a: b.at, z: t[i], r: b.eq / b.e0 - 1 }; b.trades.push(x); did.push({ t: t[i], what: 'close', ...x }); }
        b.pos = b.want; if (b.pos) { b.e0 = b.eq; b.eq *= 1 - k * Math.abs(b.pos); b.in = o[i]; b.at = t[i]; did.push({ t: t[i], what: 'open', d: b.pos, in: o[i] }); }
      }
    }
    if (i > done) break;
    b.eq *= 1 + b.pos * (c[i] / b.mark - 1); b.mark = c[i]; b.last = t[i]; think(i); b.path.push([t[i], +b.eq.toFixed(6), +(c[i] / b.p0).toFixed(6)]);
  }
  if (b.path.length > 600) b.path = b.path.filter((_, i, a) => i % 2 === 0 || i === a.length - 1); if (b.trades.length > 200) b.trades = b.trades.slice(-200);
  return did;
}
export const botLive = (b, price) => b.eq * (b.pos && price && b.mark && price / b.mark > .6 && price / b.mark < 1.7 ? 1 + b.pos * (price / b.mark - 1) : 1); // a wild gap is a bad quote or a split, not a gain

/* ---- portfolios ---- */
export function cov(R, year = 252) { const m = R.map(mean), n = R[0].length; return R.map((a, i) => R.map((b, j) => { let s = 0; for (let k = 0; k < n; k++) s += (a[k] - m[i]) * (b[k] - m[j]); return s / n * year; })); }
export const pvol = (w, S) => Math.sqrt(Math.max(0, w.reduce((s, a, i) => s + a * w.reduce((q, b, j) => q + b * S[i][j], 0), 0)));
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export function riskShare(w, S) { const v = pvol(w, S) ** 2 || 1; return w.map((a, i) => a * w.reduce((q, b, j) => q + b * S[i][j], 0) / v); }
export function frontier(mu, S, rf = 0, N = 1800, seed = 11) { // random long-only mixes, then a local search for the two best
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, K = mu.length, sh = w => (dot(w, mu) - rf) / (pvol(w, S) || 1e-9), pts = [];
  for (let i = 0; i < N; i++) { const pw = i % 3 ? 1 : 4, w = mu.map(() => (-Math.log(rnd() || 1e-9)) ** pw), t = w.reduce((a, b) => a + b, 0), x = w.map(a => a / t); pts.push({ w: x, r: dot(x, mu), v: pvol(x, S) }); }
  const climb = f => { let w = pts.reduce((a, b) => f(b.w) > f(a.w) ? b : a).w, best = f(w); for (let st = .2; st > 1e-4; st *= .7) for (let q = 0; q < 6; q++) for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { if (i === j) continue; const d = Math.min(st, w[j]); if (!d) continue; const x = w.slice(); x[i] += d; x[j] -= d; const y = f(x); if (y > best) { best = y; w = x; } } return { w, r: dot(w, mu), v: pvol(w, S) }; };
  return { pts, calm: climb(w => -pvol(w, S)), best: climb(sh) };
}
export const tailLoss = (r, q = .05) => { const a = [...r].sort((x, y) => x - y); return a[Math.floor(q * (a.length - 1))]; };
export const beta = (r, m) => { const a = mean(r), b = mean(m); let p = 0, q = 0; r.forEach((x, i) => { p += (x - a) * (m[i] - b); q += (m[i] - b) ** 2; }); return q ? p / q : 0; };

/* Squarified tiles: the biggest first, kept close to square */
export function tiles(v, W, H) {
  const sum = v.reduce((a, b) => a + b, 0) || 1, A = v.map(x => x / sum * W * H), out = []; let x = 0, y = 0, w = W, h = H, i = 0;
  while (i < A.length) { const side = Math.min(w, h) || 1, row = []; let s = 0, worst = Infinity; while (i + row.length < A.length) { const a = A[i + row.length], t = s + a, hi = Math.max(...row, a), lo = Math.min(...row, a), q = Math.max(side * side * hi / (t * t), t * t / (side * side * lo || 1e-9)); if (q > worst) break; row.push(a); s = t; worst = q; }
    const d = s / side; let p = 0; for (const a of row) { const l = a / (d || 1); out.push(w <= h ? { x: x + p, y, w: l, h: d } : { x, y: y + p, w: d, h: l }); p += l; } if (w <= h) { y += d; h -= d; } else { x += d; w -= d; } i += row.length; }
  return out;
}
