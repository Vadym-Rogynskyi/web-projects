// Cox–Ross–Rubinstein binomial lattice. u = e^{σ√Δt}, d = 1/u,
// p = (e^{rΔt} − d)/(u − d). Values are found by backward induction;
// for American options each node takes max(hold, exercise).
const MAXN = 14;
let nodes, edges, ex, lbls = [], res;

function Ncdf(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }
function bs(S, K, s, r, T, put) {
  const d1 = (Math.log(S / K) + (r + s * s / 2) * T) / (s * Math.sqrt(T)), d2 = d1 - s * Math.sqrt(T);
  const c = S * Ncdf(d1) - K * Math.exp(-r * T) * Ncdf(d2);
  return put ? c - S + K * Math.exp(-r * T) : c;
}
function lattice(P) {
  const n = Math.round(P.steps), dt = P.T / n, u = Math.exp(P.sig / 100 * Math.sqrt(dt)), d = 1 / u;
  const r = P.r / 100, q = (Math.exp(r * dt) - d) / (u - d), disc = Math.exp(-r * dt), put = P.put > 0.5, am = P.am > 0.5;
  const S = [], V = [], E = [];
  for (let i = 0; i <= n; i++) { S[i] = []; for (let j = 0; j <= i; j++) S[i][j] = P.S * u ** (i - j) * d ** j; }
  const pay = s => Math.max(0, put ? P.K - s : s - P.K);
  V[n] = S[n].map(pay); E[n] = V[n].map(v => v > 0);
  for (let i = n - 1; i >= 0; i--) {
    V[i] = []; E[i] = [];
    for (let j = 0; j <= i; j++) {
      const hold = disc * (q * V[i + 1][j] + (1 - q) * V[i + 1][j + 1]), xv = pay(S[i][j]);
      const early = am && xv > hold + 1e-9; V[i][j] = early ? xv : hold; E[i][j] = early;
    }
  }
  return { n, S, V, E, q, u, d, delta: (V[1][0] - V[1][1]) / (S[1][0] - S[1][1]) };
}

export default {
  id: 'binomial-tree',
  intro: 'Each sphere is a possible stock price. Option values flow backward from expiry to today, one column at a time. Orange nodes are where an American option is exercised early.',
  params: [
    { key: 'S', label: 'Stock price today', min: 50, max: 150, step: 1, value: 100, unit: '$', dp: 0 },
    { key: 'K', label: 'Strike price', min: 50, max: 150, step: 1, value: 100, unit: '$', dp: 0 },
    { key: 'sig', label: 'Volatility', min: 5, max: 80, step: 1, value: 25, unit: '%', dp: 0 },
    { key: 'r', label: 'Risk-free rate', min: 0, max: 10, step: 0.1, value: 4, unit: '%', dp: 1 },
    { key: 'T', label: 'Years to expiry', min: 0.1, max: 3, step: 0.05, value: 1, dp: 2 },
    { key: 'steps', label: 'Tree steps', min: 2, max: MAXN, step: 1, value: 10, dp: 0 },
    { key: 'put', label: 'Call (0) or put (1)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
    { key: 'am', label: 'European (0) or American (1)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
  ],
  scenarios: [
    { name: 'ATM call', values: { S: 100, K: 100, sig: 25, put: 0, am: 0, r: 4 }, desc: 'At-the-money European call. The tree converges to Black–Scholes as steps rise.' },
    { name: 'American put', values: { S: 85, K: 110, sig: 30, put: 1, am: 1, r: 6 }, desc: 'Deep in-the-money American put with high rates: early exercise pays.' },
    { name: 'High vol', values: { S: 100, K: 120, sig: 70, put: 0, am: 0, r: 2 }, desc: 'Volatility widens the tree and lifts the value of out-of-the-money options.' },
  ],
  metrics: [
    { key: 'v', label: 'Option value (tree)', unit: '$', dp: 3 },
    { key: 'bs', label: 'Black–Scholes (European)', unit: '$', dp: 3 },
    { key: 'delta', label: 'Delta', dp: 3 },
    { key: 'q', label: 'Risk-neutral up probability', dp: 3 },
    { key: 'early', label: 'Early-exercise nodes', dp: 0 },
    { key: 'col', label: 'Column being priced', dp: 0 },
  ],
  chart: { key: 'v', label: 'Tree value as the scenario changes' },
  camera: { pos: [6, 4, 17], target: [6, 0, 0] },
  notes: [
    ['Building the tree', 'Each step the price moves up by u = e^(σ√Δt) or down by d = 1/u. After n steps there are n + 1 possible prices.'],
    ['Pricing backward', 'At expiry the value is the payoff. Each earlier node is the discounted risk-neutral average of its two children, with probability q = (e^(rΔt) − d)/(u − d).'],
    ['American exercise', 'An American option can be exercised at any node, so its value is the larger of holding and exercising now. Early exercise matters most for in-the-money puts.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    const nmax = (MAXN + 1) * (MAXN + 2) / 2;
    nodes = ctx.inst(new THREE.SphereGeometry(0.17, 16, 12), nmax, '#ffffff');
    edges = ctx.line([], '#3a4864', ctx.scene, { segments: true });
    for (let i = 0; i < 3; i++) lbls.push(ctx.label('', '#e9edf5', 0.5));
    ctx.floor(30, 30, -5);
  },
  rebuild(ctx) {
    res = lattice(ctx.P); this._built = ctx.t;
  },
  update(ctx) {
    const { n, S, V, E } = res, P = ctx.P, lo = Math.log(P.S) - 4 * P.sig / 100 * Math.sqrt(P.T) - 0.01;
    const sx = 12 / n, y = s => (Math.log(s) - Math.log(P.S)) * 6;
    const vmax = Math.max(...V[n], ...V[0], 1e-6);
    const col = n - Math.floor(((ctx.t * 1.6) % (n + 3)));
    let k = 0; const seg = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= i; j++) {
      const done = i >= col, c = !done ? new ctx.THREE.Color('#2a3248') : E[i][j] && P.am > .5 && i < n ? new ctx.THREE.Color('#ff8c5a') : ctx.ramp(V[i][j] / vmax);
      const sc = done ? 0.6 + 0.9 * Math.sqrt(V[i][j] / vmax) : 0.5;
      ctx.setInst(nodes, k++, i * sx, y(S[i][j]), 0, sc, sc, sc, c);
      if (i < n) seg.push([i * sx, y(S[i][j]), 0], [(i + 1) * sx, y(S[i + 1][j]), 0], [i * sx, y(S[i][j]), 0], [(i + 1) * sx, y(S[i + 1][j + 1]), 0]);
    }
    nodes.count = k; ctx.setLine(edges, seg);
    ctx.setLabel(lbls[0], 'Today ' + ctx.fmt(V[0][0], 2, '$')); lbls[0].position.set(-0.4, 1.2, 0);
    ctx.setLabel(lbls[1], 'Top $' + S[n][0].toFixed(0)); lbls[1].position.set(n * sx + 1.2, y(S[n][0]), 0);
    ctx.setLabel(lbls[2], 'Bottom $' + S[n][n].toFixed(0)); lbls[2].position.set(n * sx + 1.2, y(S[n][n]), 0);
    const early = E.reduce((a, r, i) => a + (i < n ? r.filter(Boolean).length : 0), 0);
    return { v: V[0][0], bs: bs(P.S, P.K, P.sig / 100, P.r / 100, P.T, P.put > .5), delta: res.delta, q: res.q, early: P.am > .5 ? early : 0, col: Math.max(0, col) };
  },
};
