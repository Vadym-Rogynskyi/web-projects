// Gaussian-process regression with a squared-exponential kernel
// k(x, x′) = σf²·exp(−(x − x′)²/(2ℓ²)) and noise σn². Posterior mean
// μ = K*ᵀ(K + σn²I)⁻¹y, variance = k** − K*ᵀ(K + σn²I)⁻¹K*. Points are added
// one by one from a hidden function; the band is ±2 standard deviations.
const NX = 120, NMAX = 24, NS = 5;
let mean, band, samples = [], truth, dots, lbl, rand, xs, ys, acc = 0;
const f = x => Math.sin(x * 1.3) + 0.4 * Math.sin(x * 3.1 + 1);
const X0 = -5, X1 = 5;

function chol(A) { const n = A.length, L = A.map(r => r.map(() => 0)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j]; } return L; }
function solveL(L, b) { const n = b.length, y = []; for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y.push(s / L[i][i]); } return y; }
function solveLT(L, y) { const n = y.length, x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; }

export default {
  id: 'gaussian-process',
  intro: 'A Gaussian process learns a hidden curve from noisy measurements that arrive one at a time. The gold line is its best guess and the glass band is its uncertainty, tight near data and wide in the gaps. Thin lines behind are plausible curves it might be.',
  params: [
    { key: 'l', label: 'Length scale ℓ', min: 0.2, max: 3, step: 0.05, value: 0.9, dp: 2 },
    { key: 'sf', label: 'Signal size σf', min: 0.3, max: 2, step: 0.05, value: 1, dp: 2 },
    { key: 'sn', label: 'Measurement noise σn', min: 0.01, max: 0.6, step: 0.01, value: 0.1, dp: 2 },
    { key: 'rate', label: 'Points per second', min: 0.3, max: 5, step: 0.1, value: 1.5, dp: 1 },
  ],
  scenarios: [
    { name: 'Good fit', values: { l: 0.9, sf: 1, sn: 0.1 }, desc: 'A length scale matching the curve’s wiggles.' },
    { name: 'Too smooth', values: { l: 2.8, sf: 1, sn: 0.1 }, desc: 'A long length scale cannot bend fast enough and misses detail.' },
    { name: 'Too wiggly', values: { l: 0.25, sf: 1, sn: 0.02 }, desc: 'A short length scale chases noise and returns to the prior between points.' },
  ],
  metrics: [
    { key: 'n', label: 'Measurements', dp: 0 },
    { key: 'rmse', label: 'Error vs the hidden curve', dp: 3 },
    { key: 'unc', label: 'Average uncertainty (2σ)', dp: 3 },
    { key: 'cov', label: 'Truth inside the band', unit: '%', dp: 0 },
    { key: 'lml', label: 'Log marginal likelihood', dp: 2 },
    { key: 'l', label: 'Length scale', dp: 2 },
  ],
  chart: { key: 'unc', label: 'Average uncertainty' },
  camera: { pos: [0, 3, 15], target: [0, 0, -1] },
  notes: [
    ['Prior', 'Before any data, the GP says the curve is smooth on the length scale ℓ with typical size σf. The band starts at ±2σf everywhere.'],
    ['Posterior', 'Each measurement pulls the mean through it and pinches the band, by an amount set by the noise σn. Far from data the GP falls back to its prior.'],
    ['Choosing ℓ', 'The log marginal likelihood scores how well the settings explain the data. It is highest for ℓ near the true wiggle scale; try the scenarios.'],
  ],
  setup(ctx) {
    mean = ctx.line([], '#ffd166'); truth = ctx.line([], '#ffffff', ctx.scene, { opacity: 0.3 });
    const g = new ctx.THREE.BufferGeometry(); g.setAttribute('position', new ctx.THREE.BufferAttribute(new Float32Array(NX * 6 * 3), 3));
    band = new ctx.THREE.Mesh(g, new ctx.THREE.MeshBasicMaterial({ color: ctx.acc, transparent: true, opacity: 0.22, side: ctx.THREE.DoubleSide, depthWrite: false })); ctx.scene.add(band);
    for (let i = 0; i < NS; i++) samples.push(ctx.line([], '#8fb4ff', ctx.scene, { opacity: 0.4 }));
    dots = ctx.inst(new ctx.THREE.SphereGeometry(0.1, 12, 8), NMAX, '#ffffff'); lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 4, 0);
  },
  rebuild(ctx) { rand = ctx.rng(149); xs = []; ys = []; acc = 0; },
  update(ctx, dt) {
    const P = ctx.P; acc += dt * P.rate;
    while (acc >= 1) { acc--; if (xs.length >= NMAX) { xs = []; ys = []; } const x = X0 + rand() * (X1 - X0); xs.push(x); ys.push(f(x) + 0.12 * rand.normal()); }
    const k = (a, b) => P.sf * P.sf * Math.exp(-((a - b) ** 2) / (2 * P.l * P.l)), n = xs.length;
    const grid = Array.from({ length: NX }, (_, i) => X0 + i / (NX - 1) * (X1 - X0));
    let mu, va, lml = 0;
    if (n) {
      const K = xs.map((a, i) => xs.map((b, j) => k(a, b) + (i === j ? P.sn * P.sn : 0))), L = chol(K), alpha = solveLT(L, solveL(L, ys));
      mu = grid.map(x => xs.reduce((s, xi, i) => s + k(x, xi) * alpha[i], 0));
      va = grid.map(x => { const v = solveL(L, xs.map(xi => k(x, xi))); return Math.max(1e-9, k(x, x) - v.reduce((s, q) => s + q * q, 0)); });
      lml = -0.5 * ys.reduce((s, y, i) => s + y * alpha[i], 0) - L.reduce((s, r, i) => s + Math.log(r[i]), 0) - n / 2 * Math.log(2 * Math.PI);
    } else { mu = grid.map(() => 0); va = grid.map(() => P.sf * P.sf); }
    const Y = y => y * 1.6;
    ctx.setLine(mean, grid.map((x, i) => [x * 1.6, Y(mu[i]), 0.05])); ctx.setLine(truth, grid.map(x => [x * 1.6, Y(f(x)), -0.05]));
    const a = band.geometry.attributes.position.array; let o = 0;
    for (let i = 0; i < NX - 1; i++) { const s0 = 2 * Math.sqrt(va[i]), s1 = 2 * Math.sqrt(va[i + 1]), x0 = grid[i] * 1.6, x1 = grid[i + 1] * 1.6; for (const p of [[x0, Y(mu[i] - s0)], [x1, Y(mu[i + 1] - s1)], [x1, Y(mu[i + 1] + s1)], [x0, Y(mu[i] - s0)], [x1, Y(mu[i + 1] + s1)], [x0, Y(mu[i] + s0)]]) { a[o++] = p[0]; a[o++] = p[1]; a[o++] = 0; } }
    band.geometry.attributes.position.needsUpdate = true; band.geometry.computeBoundingSphere();
    for (let sI = 0; sI < NS; sI++) { const ph = sI * 1.7 + ctx.t * 0.4; ctx.setLine(samples[sI], grid.map((x, i) => [x * 1.6, Y(mu[i] + Math.sqrt(va[i]) * Math.sin(x / P.l + ph) * 0.9), -1 - sI * 0.8])); }
    for (let i = 0; i < NMAX; i++) ctx.setInst(dots, i, i < n ? xs[i] * 1.6 : 0, i < n ? Y(ys[i]) : -50, 0.1);
    const err = Math.sqrt(grid.reduce((s, x, i) => s + (mu[i] - f(x)) ** 2, 0) / NX), unc = va.reduce((s, v) => s + 2 * Math.sqrt(v), 0) / NX, cov = grid.filter((x, i) => Math.abs(f(x) - mu[i]) <= 2 * Math.sqrt(va[i])).length / NX * 100;
    ctx.setLabel(lbl, n + ' measurements');
    return { n, rmse: err, unc, cov, lml, l: P.l };
  },
};
