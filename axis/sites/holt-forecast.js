// Additive Holt–Winters smoothing with season length 12.
// level ℓ ← α(y − s₋₁₂) + (1 − α)(ℓ + b); trend b ← β(ℓ − ℓ₋₁) + (1 − β)b;
// season s ← γ(y − ℓ) + (1 − γ)s₋₁₂. Forecast h ahead: ℓ + h·b + s.
// The band is ±1.96 × recent one-step error × √h (a simple approximation).
const M = 12, H = 96, AHEAD = 18;
let act, fitL, fc, band, lbl, rand, st, acc = 0;

export default {
  id: 'holt-forecast',
  intro: 'Monthly sales with a trend and a yearly season arrive one month at a time (white). Holt–Winters smoothing tracks the level, trend and season (gold) and projects 18 months ahead with an error band.',
  params: [
    { key: 'alpha', label: 'Level smoothing α', min: 0.01, max: 1, step: 0.01, value: 0.3, dp: 2 },
    { key: 'beta', label: 'Trend smoothing β', min: 0, max: 0.5, step: 0.01, value: 0.05, dp: 2 },
    { key: 'gamma', label: 'Season smoothing γ', min: 0, max: 0.8, step: 0.01, value: 0.2, dp: 2 },
    { key: 'noise', label: 'Noise', min: 0, max: 15, step: 0.5, value: 4, unit: '%', dp: 1 },
    { key: 'growth', label: 'True growth per year', min: -10, max: 30, step: 1, value: 10, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Steady growth', values: { alpha: 0.3, beta: 0.05, gamma: 0.2, growth: 10 }, desc: 'Moderate smoothing follows the trend and season well.' },
    { name: 'Over-reactive', values: { alpha: 0.95, beta: 0.4, gamma: 0.6, growth: 10 }, desc: 'Weights near 1 chase every bump: forecasts jump around.' },
    { name: 'Downturn', values: { alpha: 0.3, beta: 0.1, gamma: 0.2, growth: -8 }, desc: 'A shrinking market: the trend term learns to point down.' },
  ],
  metrics: [
    { key: 'level', label: 'Level ℓ', dp: 1 },
    { key: 'trend', label: 'Trend b per month', dp: 2 },
    { key: 'mape', label: 'One-step error (MAPE)', unit: '%', dp: 2 },
    { key: 'next', label: 'Next month forecast', dp: 1 },
    { key: 'yr', label: 'Forecast 12 months out', dp: 1 },
    { key: 'month', label: 'Month', dp: 0 },
  ],
  chart: { key: 'mape', label: 'One-step forecast error' },
  clock: 'mo',
  camera: { pos: [1, 4, 14], target: [1, 3, 0] },
  notes: [
    ['Three parts', 'The level is where sales are now, the trend is how fast they are moving and the seasonal terms are how far each month sits above or below the level.'],
    ['Smoothing weights', 'α, β and γ set how much each new month changes those estimates. High weights react fast but chase noise; low weights are steady but slow.'],
    ['Accuracy', 'MAPE is the average absolute one-step-ahead error as a percent of actual sales over the last 24 months.'],
  ],
  setup(ctx) {
    act = ctx.line([], '#ffffff'); fitL = ctx.line([], '#ffd166'); fc = ctx.line([], '#ffd166');
    const g = new ctx.THREE.BufferGeometry(); g.setAttribute('position', new ctx.THREE.BufferAttribute(new Float32Array(AHEAD * 6 * 3), 3));
    band = new ctx.THREE.Mesh(g, new ctx.THREE.MeshBasicMaterial({ color: ctx.acc, transparent: true, opacity: 0.22, side: ctx.THREE.DoubleSide, depthWrite: false })); ctx.scene.add(band);
    lbl = ctx.label('forecast', '#ffd166', 0.5); ctx.floor(30, 30, -0.02);
  },
  rebuild(ctx) {
    rand = ctx.rng(181); st = { t: 0, y: [], f: [], l: 100, b: 1, s: Array.from({ length: M }, (_, k) => 12 * Math.sin(2 * Math.PI * k / M)), err: [] };
    for (let i = 0; i < 36; i++) this.step(ctx);
  },
  step(ctx) {
    const P = ctx.P; st.t++;
    const y = 100 * (1 + P.growth / 100) ** (st.t / 12) * (1 + 0.15 * Math.sin(2 * Math.PI * st.t / 12) + 0.06 * Math.sin(4 * Math.PI * st.t / 12)) * (1 + P.noise / 100 * rand.normal());
    const si = st.t % M, f1 = st.l + st.b + st.s[si];
    st.err.push(Math.abs(y - f1) / y); if (st.err.length > 24) st.err.shift();
    const l0 = st.l; st.l = P.alpha * (y - st.s[si]) + (1 - P.alpha) * (st.l + st.b); st.b = P.beta * (st.l - l0) + (1 - P.beta) * st.b; st.s[si] = P.gamma * (y - st.l) + (1 - P.gamma) * st.s[si];
    st.y.push(y); st.f.push(f1); if (st.y.length > H) { st.y.shift(); st.f.shift(); }
    if (st.t > 240) this.rebuild(ctx);
  },
  update(ctx, dt) {
    acc += dt * 4; while (acc >= 1) { acc--; this.step(ctx); }
    const n = st.y.length, X = i => -9 + i / (H + AHEAD) * 18, top = Math.max(...st.y) * 1.4, Y = v => v / top * 7;
    ctx.setLine(act, st.y.map((v, i) => [X(i), Y(v), 0])); ctx.setLine(fitL, st.f.map((v, i) => [X(i), Y(v), 0.1]));
    const fcs = [], sd = Math.sqrt(st.err.reduce((a, e) => a + e * e, 0) / st.err.length) * st.l;
    for (let h = 1; h <= AHEAD; h++) fcs.push(st.l + h * st.b + st.s[(st.t + h) % M]);
    ctx.setLine(fc, fcs.map((v, h) => [X(n + h), Y(v), 0.1]));
    const a = band.geometry.attributes.position.array; let o = 0;
    for (let h = 0; h < AHEAD - 1; h++) { const w0 = 1.96 * sd * Math.sqrt(h + 1), w1 = 1.96 * sd * Math.sqrt(h + 2), x0 = X(n + h), x1 = X(n + h + 1); for (const p of [[x0, fcs[h] - w0], [x1, fcs[h + 1] - w1], [x1, fcs[h + 1] + w1], [x0, fcs[h] - w0], [x1, fcs[h + 1] + w1], [x0, fcs[h] + w0]]) { a[o++] = p[0]; a[o++] = Y(p[1]); a[o++] = 0; } }
    band.geometry.attributes.position.needsUpdate = true; band.geometry.computeBoundingSphere();
    lbl.position.set(X(n + AHEAD) + 0.8, Y(fcs.at(-1)), 0);
    return { level: st.l, trend: st.b, mape: st.err.reduce((a, b) => a + b, 0) / st.err.length * 100, next: fcs[0], yr: fcs[11], month: st.t };
  },
};
