// Gaussian mixture model fitted by expectation–maximisation. E-step: each
// point's responsibility for each component ∝ πₖ·N(x | μₖ, Σₖ). M-step:
// update πₖ, μₖ, Σₖ from the responsibility-weighted points. Each ellipsoid
// is drawn at 2 standard deviations along the covariance's principal axes.
const N = 500, KMAX = 5, COLS = ['#7cf0c5', '#8fb4ff', '#ff8fb1', '#ffd166', '#c9a2ff'].map(c => c);
let pts, ells = [], lbl, rand, X, comp, R, it, ll, prevLL, acc = 0;

const det3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
function inv3(m) { const d = det3(m), [a, b, c] = m[0], [e, f, g] = m[1], [h, i, j] = m[2]; return [[f * j - g * i, c * i - b * j, b * g - c * f], [g * h - e * j, a * j - c * h, c * e - a * g], [e * i - f * h, b * h - a * i, a * f - b * e]].map(r => r.map(v => v / d)); }
function eig(S) { let A = S.map(r => [...r]); const vals = [], vecs = []; for (let k = 0; k < 3; k++) { let u = [0.4 + k, 1 - k * 0.3, 0.3]; for (let t = 0; t < 50; t++) { const w = A.map(r => r[0] * u[0] + r[1] * u[1] + r[2] * u[2]), n = Math.hypot(...w) || 1; u = w.map(q => q / n); } const l = u.reduce((s, a, i) => s + a * A[i].reduce((t, b, j) => t + b * u[j], 0), 0); vals.push(Math.max(1e-4, l)); vecs.push(u); A = A.map((r, i) => r.map((q, j) => q - l * u[i] * u[j])); } return { vals, vecs }; }

export default {
  id: 'gmm-em',
  intro: 'A cloud drawn from overlapping groups. EM fits glass ellipsoids that stretch and turn to match the groups; each point’s colour is a blend of how much each ellipsoid claims it. Unlike k-means, points can belong partly to several groups.',
  params: [
    { key: 'k', label: 'Components fitted', min: 1, max: KMAX, step: 1, value: 3, dp: 0 },
    { key: 'truek', label: 'Groups in the data', min: 1, max: KMAX, step: 1, value: 3, dp: 0 },
    { key: 'stretch', label: 'How elongated the groups are', min: 1, max: 5, step: 0.1, value: 3, unit: '×', dp: 1 },
  ],
  scenarios: [
    { name: 'Matched', values: { k: 3, truek: 3, stretch: 3 }, desc: 'Three components for three tilted, elongated groups.' },
    { name: 'Too many', values: { k: 5, truek: 3, stretch: 3 }, desc: 'Extra components split real groups; BIC penalises them.' },
    { name: 'Round groups', values: { k: 3, truek: 3, stretch: 1 }, desc: 'Spherical groups: the case where k-means would also work.' },
  ],
  metrics: [
    { key: 'it', label: 'EM iteration', dp: 0 },
    { key: 'll', label: 'Log-likelihood per point', dp: 3 },
    { key: 'bic', label: 'BIC (lower is better)', dp: 0 },
    { key: 'w', label: 'Mixture weights (%)' },
    { key: 'conv', label: 'Status' },
    { key: 'soft', label: 'Points with mixed membership', unit: '%', dp: 1 },
  ],
  chart: { key: 'll', label: 'Log-likelihood per point' },
  camera: { pos: [11, 8, 12], target: [0, 2, 0] },
  notes: [
    ['E-step', 'Given the current ellipsoids, each point gets a responsibility for each one, proportional to that component’s weight times its Gaussian density at the point.'],
    ['M-step', 'Each component’s weight, centre and covariance are recomputed from the points, weighted by responsibility. The log-likelihood never decreases from one iteration to the next.'],
    ['Choosing k', 'BIC = −2 × log-likelihood + parameters × ln N. A mixture of k 3D Gaussians has 10k − 1 free parameters.'],
  ],
  setup(ctx) {
    pts = ctx.points(N, 0.13);
    for (let k = 0; k < KMAX; k++) { const e = ctx.mesh(new ctx.THREE.SphereGeometry(1, 28, 18), COLS[k], { transparent: true, opacity: 0.2, depthWrite: false }); e.add(new ctx.THREE.LineSegments(new ctx.THREE.WireframeGeometry(new ctx.THREE.SphereGeometry(1.002, 12, 8)), new ctx.THREE.LineBasicMaterial({ color: COLS[k], transparent: true, opacity: 0.35 }))); ells.push(e); }
    lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 7, 0); ctx.floor(20, 20, -0.02);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(197); const g = Math.round(P.truek);
    const G = Array.from({ length: g }, () => ({ m: [rand() * 8 - 4, 2 + rand() * 3, rand() * 8 - 4], a: rand() * Math.PI, b: rand() * 0.8 }));
    X = Array.from({ length: N }, (_, i) => { const c = G[i % g], u = rand.normal() * 0.5 * P.stretch, v = rand.normal() * 0.5, w = rand.normal() * 0.5; return [c.m[0] + u * Math.cos(c.a) - v * Math.sin(c.a), c.m[1] + u * c.b + w * 0.6, c.m[2] + u * Math.sin(c.a) + v * Math.cos(c.a)]; });
    const k = Math.round(P.k); comp = Array.from({ length: k }, () => ({ pi: 1 / k, mu: [...X[Math.floor(rand() * N)]], S: [[2, 0, 0], [0, 2, 0], [0, 0, 2]] }));
    R = X.map(() => new Array(k).fill(1 / k)); it = 0; ll = -Infinity; prevLL = -Infinity; acc = 0;
  },
  em() {
    const k = comp.length; let L = 0;
    const pre = comp.map(c => ({ Si: inv3(c.S), norm: c.pi / Math.sqrt((2 * Math.PI) ** 3 * Math.max(1e-12, det3(c.S))) }));
    X.forEach((x, i) => { let tot = 0; for (let j = 0; j < k; j++) { const d = x.map((v, q) => v - comp[j].mu[q]), m = d.reduce((s, a, p) => s + a * pre[j].Si[p].reduce((t, b, q) => t + b * d[q], 0), 0); R[i][j] = pre[j].norm * Math.exp(-0.5 * m); tot += R[i][j]; } tot = tot || 1e-300; for (let j = 0; j < k; j++) R[i][j] /= tot; L += Math.log(tot); });
    for (let j = 0; j < k; j++) {
      const nk = X.reduce((s, _, i) => s + R[i][j], 0) || 1e-9, mu = [0, 1, 2].map(q => X.reduce((s, x, i) => s + R[i][j] * x[q], 0) / nk);
      const S = [0, 1, 2].map(a => [0, 1, 2].map(b => X.reduce((s, x, i) => s + R[i][j] * (x[a] - mu[a]) * (x[b] - mu[b]), 0) / nk + (a === b ? 1e-3 : 0)));
      comp[j] = { pi: nk / N, mu, S };
    }
    prevLL = ll; ll = L / N; it++;
  },
  update(ctx, dt) {
    acc += dt; if (acc > 0.6) { acc = 0; const conv = Math.abs(ll - prevLL) < 1e-4 && it > 3; if (!conv) this.em(); else if ((this._w = (this._w || 0) + 1) > 6) { this._w = 0; this.rebuild(ctx); } }
    const cols = COLS.map(c => new ctx.THREE.Color(c)); let soft = 0;
    X.forEach((x, i) => { const c = new ctx.THREE.Color(0, 0, 0); let mx = 0; R[i].forEach((r, j) => { c.r += cols[j].r * r; c.g += cols[j].g * r; c.b += cols[j].b * r; mx = Math.max(mx, r); }); if (mx < 0.9) soft++; ctx.setPoint(pts, i, ...x, c); });
    ells.forEach((e, j) => { const c = comp[j]; e.visible = !!c; if (!c) return; const { vals, vecs } = eig(c.S); e.position.set(...c.mu); e.quaternion.setFromRotationMatrix(new ctx.THREE.Matrix4().makeBasis(new ctx.THREE.Vector3(...vecs[0]), new ctx.THREE.Vector3(...vecs[1]), new ctx.THREE.Vector3(...vecs[2]))); e.scale.set(...vals.map(v => 2 * Math.sqrt(v))); });
    const k = comp.length, conv = Math.abs(ll - prevLL) < 1e-4 && it > 3;
    ctx.setLabel(lbl, 'EM iteration ' + it);
    return { it, ll: Number.isFinite(ll) ? ll : 0, bic: Number.isFinite(ll) ? -2 * ll * N + (10 * k - 1) * Math.log(N) : 0, w: comp.map(c => Math.round(c.pi * 100)).join(' / '), conv: conv ? 'Converged' : 'Iterating', soft: soft / N * 100 };
  },
};
