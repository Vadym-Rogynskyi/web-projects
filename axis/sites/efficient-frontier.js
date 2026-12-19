// Markowitz mean-variance with three assets. Random long-only portfolios are
// drawn as points (x = risk, z = return, y = Sharpe); the frontier is traced
// by minimising variance for each target return over a weight grid.
const N = 2000;
let pts, front, best, bestLbl, assets = [], axes, st;

function stats(w, P) {
  const mu = [P.mu1 / 100, P.mu2 / 100, P.mu3 / 100], s = [P.s1 / 100, P.s2 / 100, P.s3 / 100];
  const r = [[1, P.rho, P.rho * 0.5], [P.rho, 1, P.rho], [P.rho * 0.5, P.rho, 1]];
  let m = 0, v = 0;
  for (let i = 0; i < 3; i++) { m += w[i] * mu[i]; for (let j = 0; j < 3; j++) v += w[i] * w[j] * s[i] * s[j] * r[i][j]; }
  return [m, Math.sqrt(Math.max(v, 0))];
}

export default {
  id: 'efficient-frontier',
  intro: 'Every dot is a portfolio of three assets. The bright curve is the efficient frontier: the lowest risk for each return. The autopilot changes how the assets move together.',
  params: [
    { key: 'rho', label: 'Correlation between assets', min: -0.4, max: 0.95, step: 0.01, value: 0.3 },
    { key: 'mu1', label: 'Bonds expected return', min: 1, max: 8, step: 0.1, value: 4, unit: '%', dp: 1 },
    { key: 's1', label: 'Bonds volatility', min: 2, max: 15, step: 0.5, value: 6, unit: '%', dp: 1 },
    { key: 'mu2', label: 'Stocks expected return', min: 3, max: 14, step: 0.1, value: 8, unit: '%', dp: 1 },
    { key: 's2', label: 'Stocks volatility', min: 8, max: 30, step: 0.5, value: 16, unit: '%', dp: 1 },
    { key: 'mu3', label: 'Emerging markets return', min: 4, max: 18, step: 0.1, value: 11, unit: '%', dp: 1 },
    { key: 's3', label: 'Emerging markets volatility', min: 10, max: 40, step: 0.5, value: 26, unit: '%', dp: 1 },
    { key: 'rf', label: 'Risk-free rate', min: 0, max: 6, step: 0.1, value: 3, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'Normal', values: { rho: 0.3 }, desc: 'Moderate co-movement: diversification bends the frontier left.' },
    { name: 'Crisis', values: { rho: 0.9 }, desc: 'In a crisis assets move together and the diversification benefit nearly vanishes.' },
    { name: 'Hedged', values: { rho: -0.3 }, desc: 'Negative correlation: a mix can be less risky than any single asset.' },
  ],
  metrics: [
    { key: 'ret', label: 'Best Sharpe: return', unit: '%', dp: 2 },
    { key: 'vol', label: 'Best Sharpe: risk', unit: '%', dp: 2 },
    { key: 'sharpe', label: 'Best Sharpe ratio', dp: 3 },
    { key: 'minv', label: 'Minimum-risk portfolio', unit: '%', dp: 2 },
    { key: 'w', label: 'Best mix B / S / EM', dp: 0 },
    { key: 'div', label: 'Diversification benefit', unit: '%', dp: 2 },
  ],
  chart: { key: 'sharpe', label: 'Best Sharpe ratio as the scenario changes' },
  camera: { pos: [16, 9, 2], target: [5, 1, 7] },
  notes: [
    ['Portfolio maths', 'Return is the weighted average of asset returns. Risk is √(wᵀΣw), where Σ uses each volatility and the correlation, so risk is usually less than the weighted average of risks.'],
    ['The frontier', 'For 40 target returns the model searches a 1% weight grid for the least-risky long-only mix. Those points form the bright curve.'],
    ['Sharpe ratio', '(Return − risk-free rate) ÷ risk. The gold sphere is the highest-Sharpe portfolio, the tangency portfolio of the capital market line.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    ctx.floor(16, 16);
    pts = ctx.points(N, 0.09);
    front = ctx.line([], '#ffffff');
    best = ctx.ball(0.22, '#ffd166');
    bestLbl = ctx.label('Max Sharpe', '#ffd166', 0.5);
    ['Bonds', 'Stocks', 'EM'].forEach((n, i) => { const b = ctx.ball(0.16, ['#8fb4ff', '#7cf0c5', '#ff8fb1'][i]); assets.push([b, ctx.label(n, '#e9edf5', 0.42)]); });
    axes = [ctx.label('Risk →', '#8d97ab', 0.45), ctx.label('Return ↑', '#8d97ab', 0.45)];
    axes[0].position.set(9, 0.2, 2); axes[1].position.set(0.5, 0.2, 12);
    const r = ctx.rng(7); st = [];
    for (let i = 0; i < N; i++) { const a = -Math.log(r()), b = -Math.log(r()), c = -Math.log(r()), s = a + b + c; st.push([a / s, b / s, c / s]); }
  },
  rebuild(ctx) {
    const P = ctx.P, K = 0.35, KZ = 0.9; // risk 1% → 0.35 units, return 1% → 0.9 units
    let bestS = -1e9, bw, bm, bv, minv = 1e9;
    st.forEach((w, i) => {
      const [m, v] = stats(w, P), sh = (m - P.rf / 100) / v;
      ctx.setPoint(pts, i, v * 100 * K, Math.max(0, sh) * 3, m * 100 * KZ, ctx.ramp(w[2] * 0.7 + w[1] * 0.4));
      if (sh > bestS) { bestS = sh; bw = w; bm = m; bv = v; }
      if (v < minv) minv = v;
    });
    const fr = [], g = [];
    for (let a = 0; a <= 100; a += 2) for (let b = 0; b <= 100 - a; b += 2) { const w = [a / 100, b / 100, (100 - a - b) / 100]; g.push([w, ...stats(w, P)]); }
    const lo = Math.min(...g.map(x => x[1])), hi = Math.max(...g.map(x => x[1]));
    for (let k = 0; k <= 40; k++) {
      const tr = lo + (hi - lo) * k / 40; let bvv = 1e9, pick;
      for (const x of g) if (Math.abs(x[1] - tr) < (hi - lo) / 60 && x[2] < bvv) { bvv = x[2]; pick = x; }
      if (pick) fr.push([pick[2] * 100 * K, Math.max(0, (pick[1] - P.rf / 100) / pick[2]) * 3, pick[1] * 100 * KZ]);
    }
    fr.sort((a, b) => a[2] - b[2]); ctx.setLine(front, fr);
    best.position.set(bv * 100 * K, bestS * 3, bm * 100 * KZ); bestLbl.position.copy(best.position).add(new ctx.THREE.Vector3(0, 0.7, 0));
    [[P.s1, P.mu1], [P.s2, P.mu2], [P.s3, P.mu3]].forEach(([s, m], i) => {
      const y = Math.max(0, (m - P.rf) / s) * 3;
      assets[i][0].position.set(s * K, y, m * KZ); assets[i][1].position.set(s * K, y + 0.55, m * KZ);
    });
    const wavg = bw[0] * P.s1 + bw[1] * P.s2 + bw[2] * P.s3;
    this._m = { ret: bm * 100, vol: bv * 100, sharpe: bestS, minv: minv * 100, w: bw.map(x => Math.round(x * 100)).join(' / '), div: wavg - bv * 100 };
  },
  update() { return this._m; },
};
