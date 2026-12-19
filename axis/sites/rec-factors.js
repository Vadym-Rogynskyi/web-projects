// Recommendation by matrix factorisation. True ratings come from hidden user
// and item factors (dimension 2) plus noise; only some cells are observed.
// SGD learns k factors per user and item to minimise squared error + λ‖·‖².
// Solid bars are observed ratings; glass bars are predictions for blanks.
const U = 14, I = 14;
let solid, ghost, lbl, rand, R, obs, test, Pu, Qi, epoch, acc = 0;

export default {
  id: 'rec-factors',
  intro: 'Fourteen people rate fourteen films, but most cells are empty. The model learns a few hidden “taste” numbers for each person and film and uses them to fill the blanks (glass bars). Held-back ratings test whether the guesses are right.',
  params: [
    { key: 'k', label: 'Hidden factors k', min: 1, max: 6, step: 1, value: 2, dp: 0 },
    { key: 'obs', label: 'Ratings observed', min: 10, max: 90, step: 1, value: 40, unit: '%', dp: 0 },
    { key: 'lam', label: 'Regularisation λ', min: 0, max: 0.5, step: 0.005, value: 0.05, dp: 3 },
    { key: 'lr', label: 'Learning rate', min: 0.002, max: 0.08, step: 0.001, value: 0.02, dp: 3 },
  ],
  scenarios: [
    { name: 'Right size', values: { k: 2, obs: 40, lam: 0.05 }, desc: 'Two factors match the two hidden tastes: test error falls close to the noise level.' },
    { name: 'Overfit', values: { k: 6, obs: 20, lam: 0 }, desc: 'Too many factors and few ratings: training error falls, test error rises.' },
    { name: 'Sparse', values: { k: 2, obs: 12, lam: 0.1 }, desc: 'With only 12% observed, blanks are hard to fill.' },
  ],
  metrics: [
    { key: 'ep', label: 'Training epochs', dp: 0 },
    { key: 'tr', label: 'Training error (RMSE)', dp: 3 },
    { key: 'te', label: 'Held-back error (RMSE)', dp: 3 },
    { key: 'base', label: 'Baseline: guess each film’s average', dp: 3 },
    { key: 'rec', label: 'Top pick for person 1', dp: 0 },
    { key: 'obs', label: 'Cells observed', dp: 0 },
  ],
  chart: { key: 'te', label: 'Held-back error' },
  camera: { pos: [10, 10, 12], target: [0, 1, 0] },
  notes: [
    ['Factors', 'Each person gets k numbers (how much they like action, romance…) and each film gets k numbers. The predicted rating is their dot product, so tastes are learned, not labelled.'],
    ['Training', 'Stochastic gradient descent loops over observed ratings, nudging both vectors to reduce the error, with λ shrinking them to avoid overfitting.'],
    ['Testing', '15% of the observed ratings are held back and never trained on. The held-back error is the honest score; the Netflix Prize was won with methods built on this idea.'],
  ],
  setup(ctx) {
    solid = ctx.inst(new ctx.THREE.BoxGeometry(0.6, 1, 0.6), U * I, ctx.acc); ghost = ctx.inst(new ctx.THREE.BoxGeometry(0.55, 1, 0.55), U * I, '#c9a2ff', ctx.scene, { transparent: true, opacity: 0.35 });
    lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 6.5, 0); ctx.floor(14, 14, -0.02);
    const a = [ctx.label('people →', '#8d97ab', 0.45), ctx.label('films →', '#8d97ab', 0.45)]; a[0].position.set(0, 0, 5.4); a[1].position.set(-5.6, 0, 0);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(163);
    const uf = Array.from({ length: U }, () => [rand.normal(), rand.normal()]), itf = Array.from({ length: I }, () => [rand.normal(), rand.normal()]);
    R = uf.map(u => itf.map(v => ctx.clamp(3 + 0.9 * (u[0] * v[0] + u[1] * v[1]) + 0.3 * rand.normal(), 1, 5)));
    obs = []; test = []; for (let u = 0; u < U; u++) for (let i = 0; i < I; i++) if (rand() < P.obs / 100) (rand() < 0.15 ? test : obs).push([u, i]);
    const k = Math.round(P.k); Pu = Array.from({ length: U }, () => Array.from({ length: k }, () => 0.1 * rand.normal())); Qi = Array.from({ length: I }, () => Array.from({ length: k }, () => 0.1 * rand.normal())); epoch = 0;
    this._mu = obs.reduce((s, [u, i]) => s + R[u][i], 0) / Math.max(1, obs.length);
  },
  pred(u, i) { return this._mu + Pu[u].reduce((s, v, f) => s + v * Qi[i][f], 0); },
  update(ctx, dt) {
    const P = ctx.P; acc += dt * 20;
    while (acc >= 1 && epoch < 800) { acc--; epoch++; for (let n = 0; n < obs.length; n++) { const [u, i] = obs[Math.floor(rand() * obs.length)], e = R[u][i] - this.pred(u, i); for (let f = 0; f < Pu[u].length; f++) { const pu = Pu[u][f]; Pu[u][f] += P.lr * (e * Qi[i][f] - P.lam * pu); Qi[i][f] += P.lr * (e * pu - P.lam * Qi[i][f]); } } }
    if (epoch >= 800 && (this._w = (this._w || 0) + dt) > 3) { this._w = 0; this.rebuild(ctx); }
    const isObs = new Set(obs.map(([u, i]) => u * I + i));
    for (let u = 0; u < U; u++) for (let i = 0; i < I; i++) {
      const k = u * I + i, x = (u - U / 2 + 0.5) * 0.75, z = (i - I / 2 + 0.5) * 0.75;
      if (isObs.has(k)) { const h = R[u][i]; ctx.setInst(solid, k, x, h / 2, z, 1, h, 1, ctx.ramp(h / 5)); ctx.setInst(ghost, k, 0, -9, 0, 0, 0, 0); }
      else { const h = ctx.clamp(this.pred(u, i), 0.2, 5.5); ctx.setInst(ghost, k, x, h / 2, z, 1, h, 1); ctx.setInst(solid, k, 0, -9, 0, 0, 0, 0); }
    }
    const rm = set => Math.sqrt(set.reduce((s, [u, i]) => s + (R[u][i] - ctx.clamp(this.pred(u, i), 1, 5)) ** 2, 0) / Math.max(1, set.length));
    const itemAvg = Array.from({ length: I }, (_, i) => { const r = obs.filter(o => o[1] === i).map(([u]) => R[u][i]); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : this._mu; });
    const base = Math.sqrt(test.reduce((s, [u, i]) => s + (R[u][i] - itemAvg[i]) ** 2, 0) / Math.max(1, test.length));
    let best = -1, bv = -9; for (let i = 0; i < I; i++) if (!isObs.has(i)) { const v = this.pred(0, i); if (v > bv) { bv = v; best = i; } }
    ctx.setLabel(lbl, 'Epoch ' + epoch + ' · held-back error ' + rm(test).toFixed(2));
    return { ep: epoch, tr: rm(obs), te: rm(test), base, rec: best + 1, obs: obs.length + test.length };
  },
};
