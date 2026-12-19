// AdaBoost (Freund & Schapire) with decision stumps. Each round fits the
// one-split rule with the lowest weighted error ε, gives it vote
// α = ½ ln((1 − ε)/ε), and multiplies the weights of misclassified points by
// e^α. The surface shows the boosted score Σ αₜ hₜ(x).
const N = 240, G = 40, S = 8, MAXR = 60;
let surf, ptsM, lbl, rand, D, Te, wts, model, acc = 0;

function stump(D, w) {
  let best = { e: 1 };
  for (const f of [0, 1]) for (let t = -2.4; t <= 2.4; t += 0.1) for (const s of [1, -1]) {
    let e = 0; for (let i = 0; i < D.length; i++) if ((D[i][f] > t ? s : -s) !== D[i][2]) e += w[i];
    if (e < best.e) best = { e, f, t, s };
  }
  return best;
}
const score = (x, z) => model.reduce((a, m) => a + m.a * ((m.f ? z : x) > m.t ? m.s : -m.s), 0);

export default {
  id: 'boost-stumps',
  intro: 'Each weak learner is a single straight cut. AdaBoost adds them one by one, and after every round it enlarges the points it got wrong so the next cut focuses on them. Together, dozens of crude cuts carve out a ring.',
  params: [
    { key: 'shape', label: 'Data (0 ring, 1 diagonal, 2 checker)', min: 0, max: 2, step: 1, value: 0, dp: 0 },
    { key: 'noise', label: 'Label noise', min: 0, max: 25, step: 1, value: 5, unit: '%', dp: 0 },
    { key: 'speed', label: 'Rounds per second', min: 0.5, max: 10, step: 0.5, value: 3, dp: 1 },
  ],
  scenarios: [
    { name: 'Ring', values: { shape: 0, noise: 5 }, desc: 'A circle has to be built from many axis-aligned cuts: a staircase ring.' },
    { name: 'Diagonal', values: { shape: 1, noise: 5 }, desc: 'A slanted boundary needs a staircase of stumps.' },
    { name: 'Noisy checker', values: { shape: 2, noise: 18 }, desc: 'Boosting keeps chasing mislabelled points: their weights grow huge.' },
  ],
  metrics: [
    { key: 'r', label: 'Rounds', dp: 0 },
    { key: 'tr', label: 'Training error', unit: '%', dp: 1 },
    { key: 'te', label: 'Test error', unit: '%', dp: 1 },
    { key: 'eps', label: 'Last stump’s weighted error', unit: '%', dp: 1 },
    { key: 'alpha', label: 'Last stump’s vote α', dp: 3 },
    { key: 'wmax', label: 'Heaviest point weight (×average)', dp: 1 },
  ],
  chart: { key: 'te', label: 'Test error' },
  camera: { pos: [9, 9, 9], target: [0, 0, 0] },
  notes: [
    ['Weak learners', 'A stump splits on one feature at one threshold. Alone it is barely better than guessing on a ring.'],
    ['Reweighting', 'After each round, misclassified points are weighted up by e^α and correct ones down, then weights are normalised. Point size shows the weight.'],
    ['Margins', 'Test error often keeps falling after training error hits zero, because boosting keeps widening the margins of the votes. With noisy labels it eventually overfits.'],
  ],
  setup(ctx) { surf = ctx.surface(G, G, S, S, ctx.scene, { opacity: 0.85 }); ptsM = ctx.inst(new ctx.THREE.SphereGeometry(0.08, 10, 8), N, '#ffffff'); lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 3.5, -4); },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(173);
    const lab = (x, z) => { const s = Math.round(P.shape); return (s === 0 ? x * x + z * z < 2 : s === 1 ? x + 0.6 * z > 0.3 : (Math.floor(x + 2.5) + Math.floor(z + 2.5)) % 2 === 0) ? 1 : -1; };
    const gen = () => Array.from({ length: N }, () => { const x = rand() * 5 - 2.5, z = rand() * 5 - 2.5; let y = lab(x, z); if (rand() < P.noise / 100) y = -y; return [x, z, y]; });
    D = gen(); Te = gen(); wts = new Array(N).fill(1 / N); model = []; acc = 0; this._last = {};
  },
  update(ctx, dt) {
    const P = ctx.P; acc += dt * P.speed;
    while (acc >= 1) {
      acc--; if (model.length >= MAXR) { this.rebuild(ctx); break; }
      const st = stump(D, wts), e = Math.max(1e-6, Math.min(0.4999, st.e)), a = 0.5 * Math.log((1 - e) / e);
      model.push({ ...st, a }); this._last = { e, a };
      let z = 0; for (let i = 0; i < N; i++) { const h = (D[i][st.f] > st.t ? st.s : -st.s); wts[i] *= Math.exp(-a * D[i][2] * h); z += wts[i]; } for (let i = 0; i < N; i++) wts[i] /= z;
    }
    ctx.setSurface(surf, (u, v) => { const sc = model.length ? score((u - 0.5) * 5, (v - 0.5) * 5) : 0, t = Math.tanh(sc); return [t * 1.2, 0.5 + t * 0.5]; });
    D.forEach(([x, z, y], i) => { const r = Math.sqrt(wts[i] * N) * 0.9 + 0.2; ctx.setInst(ptsM, i, x / 5 * S, 1.4, z / 5 * S, r, r, r, y > 0 ? '#ff5a8a' : '#5a8cff'); });
    const err = set => set.filter(([x, z, y]) => Math.sign(score(x, z) || -1) !== y).length / set.length * 100;
    ctx.setLabel(lbl, 'Round ' + model.length);
    return { r: model.length, tr: err(D), te: err(Te), eps: (this._last.e || 0) * 100, alpha: this._last.a || 0, wmax: Math.max(...wts) * N };
  },
};
