// K-fold cross-validation for choosing a polynomial degree. For each degree
// d = 1…12, the data is split into K folds; the model is fitted on K − 1 folds
// by least squares and scored on the held-out fold. Training error always
// falls with d; validation error is U-shaped.
const N = 60, DMAX = 12;
let pts, fitL, truthL, trBars, cvBars, lbl, rand, X, Y, res, acc = 0, cur = 1, fold = 0;
const f = x => Math.sin(2.6 * x) + 0.4 * x;

function fit(xs, ys, d) {
  const n = d + 1, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
  xs.forEach((x, k) => { const p = []; for (let i = 0; i < n; i++) p.push(x ** i); for (let i = 0; i < n; i++) { b[i] += p[i] * ys[k]; for (let j = 0; j < n; j++) A[i][j] += p[i] * p[j]; } });
  for (let i = 0; i < n; i++) A[i][i] += 1e-8;
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]]; for (let r = c + 1; r < n; r++) { const q = A[r][c] / A[c][c]; for (let k = c; k < n; k++) A[r][k] -= q * A[c][k]; b[r] -= q * b[c]; } }
  const w = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[i][k] * w[k]; w[i] = s / A[i][i]; } return w;
}
const ev = (w, x) => w.reduce((s, c, i) => s + c * x ** i, 0);
const rmse = (w, xs, ys) => Math.sqrt(xs.reduce((s, x, k) => s + (ev(w, x) - ys[k]) ** 2, 0) / xs.length);

export default {
  id: 'cv-folds',
  intro: 'Sixty noisy points from a hidden curve. The autopilot tries polynomials of rising degree, refitting on each fold while one fold (pink) is held out. Bars on the right compare training error with cross-validated error: the lowest blue bar is the honest best choice.',
  params: [
    { key: 'K', label: 'Folds K', min: 2, max: 10, step: 1, value: 5, dp: 0 },
    { key: 'noise', label: 'Noise', min: 0.05, max: 1, step: 0.01, value: 0.3, dp: 2 },
    { key: 'n', label: 'Points used', min: 15, max: 60, step: 1, value: 40, dp: 0 },
  ],
  scenarios: [
    { name: 'Standard', values: { K: 5, noise: 0.3, n: 40 }, desc: 'Five folds pick a middle degree that captures the curve without the noise.' },
    { name: 'Few points', values: { K: 5, noise: 0.3, n: 15 }, desc: 'With little data, high degrees blow up on the held-out fold.' },
    { name: 'Noisy', values: { K: 10, noise: 0.8, n: 60 }, desc: 'Heavy noise pushes the best degree down: simpler is safer.' },
  ],
  metrics: [
    { key: 'd', label: 'Degree being tested', dp: 0 },
    { key: 'tr', label: 'Training error', dp: 3 },
    { key: 'cv', label: 'Cross-validated error', dp: 3 },
    { key: 'best', label: 'Best degree by CV', dp: 0 },
    { key: 'fold', label: 'Fold held out', dp: 0 },
    { key: 'gap', label: 'CV minus training error', dp: 3 },
  ],
  chart: { key: 'cv', label: 'Cross-validated error by degree' },
  camera: { pos: [5, 5, 18], target: [3.5, 1.5, 0] },
  notes: [
    ['Folds', 'Points are shuffled into K equal folds. Each fold takes a turn as the validation set while the model is fitted on the rest; the K validation errors are averaged.'],
    ['Bias and variance', 'Low degrees cannot bend enough (high bias). High degrees bend through the noise and swing wildly between points (high variance). CV finds the balance.'],
    ['Fitting', 'Each fit solves the least-squares normal equations for the polynomial coefficients on x scaled to [−1, 1].'],
  ],
  setup(ctx) {
    pts = ctx.inst(new ctx.THREE.SphereGeometry(0.09, 10, 8), N, '#ffffff'); fitL = ctx.line([], '#ffd166'); truthL = ctx.line([], '#ffffff', ctx.scene, { opacity: 0.25 });
    trBars = ctx.inst(new ctx.THREE.BoxGeometry(0.22, 1, 0.3), DMAX, '#7cf0c5'); cvBars = ctx.inst(new ctx.THREE.BoxGeometry(0.22, 1, 0.3), DMAX, '#8fb4ff');
    lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 4.2, 0);
    const a = [ctx.label('training', '#7cf0c5', 0.4), ctx.label('cross-validated', '#8fb4ff', 0.4)]; a[0].position.set(7.4, 3.6, 0); a[1].position.set(9.6, 3.6, 0);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(179); const n = Math.round(P.n);
    X = Array.from({ length: n }, () => rand() * 2 - 1); Y = X.map(x => f(x) + P.noise * rand.normal());
    const K = Math.round(P.K), idx = X.map((_, i) => i).sort(() => rand() - 0.5), folds = idx.map((_, k) => k % K); this._folds = []; idx.forEach((i, k) => this._folds[i] = folds[k]);
    res = []; for (let d = 1; d <= DMAX; d++) { let cv = 0; for (let k = 0; k < K; k++) { const tx = [], ty = [], vx = [], vy = []; X.forEach((x, i) => (this._folds[i] === k ? (vx.push(x), vy.push(Y[i])) : (tx.push(x), ty.push(Y[i])))); cv += rmse(fit(tx, ty, d), vx, vy) ** 2 * vx.length; } res.push({ tr: rmse(fit(X, Y, d), X, Y), cv: Math.sqrt(cv / n) }); }
  },
  update(ctx, dt) {
    const P = ctx.P, K = Math.round(P.K); acc += dt;
    if (acc > 0.5) { acc = 0; fold++; if (fold >= K) { fold = 0; cur = cur % DMAX + 1; } }
    const tx = [], ty = []; X.forEach((x, i) => { if (this._folds[i] !== fold) { tx.push(x); ty.push(Y[i]); } });
    const w = fit(tx, ty, cur), XS = x => x * 6 - 1, YS = y => y * 1.6 + 1.5;
    for (let i = 0; i < N; i++) ctx.setInst(pts, i, i < X.length ? XS(X[i]) : 0, i < X.length ? YS(Y[i]) : -50, 0, 1, 1, 1, this._folds[i] === fold ? '#ff5a8a' : '#e9edf5');
    const c = [], t = []; for (let k = 0; k <= 120; k++) { const x = -1 + k / 60; c.push([XS(x), ctx.clamp(YS(ev(w, x)), -3, 6), 0.05]); t.push([XS(x), YS(f(x)), -0.05]); }
    ctx.setLine(fitL, c); ctx.setLine(truthL, t);
    const mx = Math.max(...res.map(r => Math.min(r.cv, 2)));
    let best = 1; res.forEach((r, i) => { if (r.cv < res[best - 1].cv) best = i + 1; const htr = r.tr / mx * 3, hcv = Math.min(r.cv, 2) / mx * 3; ctx.setInst(trBars, i, 7 + i * 0.5, htr / 2, 0, 1, htr, 1, i + 1 === cur ? '#ffffff' : '#7cf0c5'); ctx.setInst(cvBars, i, 7.22 + i * 0.5, hcv / 2, 0, 1, hcv, 1, i + 1 === best ? '#ffd166' : '#8fb4ff'); });
    ctx.setLabel(lbl, `degree ${cur} · fold ${fold + 1} of ${K} held out`);
    const r = res[cur - 1]; return { d: cur, tr: r.tr, cv: r.cv, best, fold: fold + 1, gap: r.cv - r.tr };
  },
};
