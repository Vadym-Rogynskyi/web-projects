// Anomaly detection with the Mahalanobis distance. Normal transactions are a
// correlated 3D Gaussian (amount, time of day, distance from home, all
// standardised). d² = (x − μ)ᵀ Σ⁻¹ (x − μ) follows a chi-square with 3
// degrees of freedom, so the flag threshold comes from its quantile.
const N = 900;
let pts, shell, lbl, rand, X, isBad, ptr, stats;
const zq = p => { const q = p < 0.5 ? p : 1 - p, t = Math.sqrt(-2 * Math.log(q)), z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3); return p < 0.5 ? -z : z; };
const chi3 = c => { const z = zq(c), k = 3; return k * (1 - 2 / (9 * k) + z * Math.sqrt(2 / (9 * k))) ** 3; }; // Wilson–Hilferty

function inv3(m) { const [a, b, c] = m[0], [d, e, f] = m[1], [g, h, i] = m[2], A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C; return [[A, -(b * i - c * h), b * f - c * e], [B, a * i - c * g, -(a * f - c * d)], [C, -(a * h - b * g), a * e - b * d]].map(r => r.map(v => v / det)); }

export default {
  id: 'anomaly-scan',
  intro: 'A stream of card transactions, each a dot in 3D. Normal spending forms a tilted cloud. The glass ellipsoid is the alert boundary from the Mahalanobis distance; anything outside turns red. Gold rings mark the real frauds hidden in the stream.',
  params: [
    { key: 'conf', label: 'Alert threshold (confidence)', min: 90, max: 99.95, step: 0.05, value: 99, unit: '%', dp: 2 },
    { key: 'rho', label: 'Correlation between features', min: 0, max: 0.9, step: 0.01, value: 0.6, dp: 2 },
    { key: 'fraud', label: 'Share of transactions that are fraud', min: 0, max: 10, step: 0.1, value: 2, unit: '%', dp: 1 },
    { key: 'size', label: 'How unusual frauds look', min: 1, max: 6, step: 0.1, value: 3.5, dp: 1 },
  ],
  scenarios: [
    { name: 'Balanced', values: { conf: 99, size: 3.5 }, desc: 'A 99% threshold catches most frauds with few false alarms.' },
    { name: 'Strict', values: { conf: 99.95, size: 3.5 }, desc: 'A very high threshold: almost no false alarms, but frauds slip through.' },
    { name: 'Subtle fraud', values: { conf: 99, size: 1.8 }, desc: 'Frauds that look almost normal are hard to separate.' },
  ],
  metrics: [
    { key: 'flag', label: 'Flagged', unit: '%', dp: 2 },
    { key: 'recall', label: 'Frauds caught (recall)', unit: '%', dp: 1 },
    { key: 'prec', label: 'Flags that are fraud (precision)', unit: '%', dp: 1 },
    { key: 'fa', label: 'False alarms', dp: 0 },
    { key: 'thr', label: 'Distance threshold', dp: 2 },
    { key: 'n', label: 'Transactions scanned', dp: 0 },
  ],
  chart: { key: 'recall', label: 'Recall' },
  camera: { pos: [9, 6, 10], target: [0, 0, 0] },
  notes: [
    ['Why not plain distance', 'Features move together: big purchases tend to be far from home. Mahalanobis distance measures distance in units of the cloud’s own spread and tilt, so a point can be unusual even when each feature alone looks normal.'],
    ['Threshold', 'For normal data, d² follows a chi-square distribution with 3 degrees of freedom. The threshold is its quantile at the chosen confidence (Wilson–Hilferty approximation).'],
    ['Trade-off', 'Raising the threshold cuts false alarms but misses more fraud. The mean and covariance are re-estimated from the most recent transactions.'],
  ],
  setup(ctx) {
    pts = ctx.points(N, 0.13);
    shell = ctx.mesh(new ctx.THREE.SphereGeometry(1, 32, 20), '#8fb4ff', { transparent: true, opacity: 0.12, depthWrite: false });
    shell.add(new ctx.THREE.LineSegments(new ctx.THREE.WireframeGeometry(new ctx.THREE.SphereGeometry(1.001, 16, 10)), new ctx.THREE.LineBasicMaterial({ color: '#8fb4ff', transparent: true, opacity: 0.2 })));
    lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 5, 0);
  },
  rebuild(ctx) { rand = ctx.rng(167); X = []; isBad = []; ptr = 0; stats = { n: 0 }; for (let i = 0; i < N; i++) this.draw(ctx); },
  draw(ctx) {
    const P = ctx.P, r = P.rho, z = [rand.normal(), rand.normal(), rand.normal()];
    let x = [z[0], r * z[0] + Math.sqrt(1 - r * r) * z[1], r * z[0] + Math.sqrt(1 - r * r) * z[2]], bad = rand() < P.fraud / 100;
    if (bad) { const s = P.size; x = [z[0] * 0.5 + (rand() < 0.5 ? s : -s) * 0.6, -x[1] * 0.4 + s * 0.6, x[2]]; }
    X[ptr] = x; isBad[ptr] = bad; ptr = (ptr + 1) % N; stats.n++;
  },
  update(ctx, dt) {
    const P = ctx.P; for (let k = 0; k < Math.round(dt * 60); k++) this.draw(ctx);
    const m = [0, 1, 2].map(d => X.reduce((s, x) => s + x[d], 0) / N), S = [0, 1, 2].map(i => [0, 1, 2].map(j => X.reduce((s, x) => s + (x[i] - m[i]) * (x[j] - m[j]), 0) / (N - 1))), Si = inv3(S);
    const thr = chi3(P.conf / 100); let tp = 0, fp = 0, fn = 0, fl = 0;
    X.forEach((x, i) => {
      const d = [x[0] - m[0], x[1] - m[1], x[2] - m[2]], d2 = d.reduce((s, a, p) => s + a * Si[p].reduce((t, b, q) => t + b * d[q], 0), 0), flag = d2 > thr;
      if (flag) { fl++; if (isBad[i]) tp++; else fp++; } else if (isBad[i]) fn++;
      ctx.setPoint(pts, i, x[0] * 1.5, x[1] * 1.5, x[2] * 1.5, flag ? '#ff5a6e' : isBad[i] ? '#ffd166' : '#8fb4ff');
    });
    // ellipsoid: principal axes of S scaled by sqrt(thr)
    const M = new ctx.THREE.Matrix4().set(S[0][0], S[0][1], S[0][2], 0, S[1][0], S[1][1], S[1][2], 0, S[2][0], S[2][1], S[2][2], 0, 0, 0, 0, 1);
    let v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], vals = [];
    let A = S.map(r => [...r]); const vecs = [];
    for (let k = 0; k < 3; k++) { let u = [0.3 + k, 1, 0.5 - k * 0.2]; for (let it = 0; it < 60; it++) { const w = A.map(r => r[0] * u[0] + r[1] * u[1] + r[2] * u[2]), n = Math.hypot(...w) || 1; u = w.map(q => q / n); } const lam = u.reduce((s, a, i) => s + a * A[i].reduce((t, b, j) => t + b * u[j], 0), 0); vals.push(Math.max(1e-6, lam)); vecs.push(u); A = A.map((r, i) => r.map((q, j) => q - lam * u[i] * u[j])); }
    const basis = new ctx.THREE.Matrix4().makeBasis(new ctx.THREE.Vector3(...vecs[0]), new ctx.THREE.Vector3(...vecs[1]), new ctx.THREE.Vector3(...vecs[2]));
    shell.quaternion.setFromRotationMatrix(basis); shell.scale.set(...vals.map(l => Math.sqrt(l * thr) * 1.5)); shell.position.set(m[0] * 1.5, m[1] * 1.5, m[2] * 1.5);
    const recall = tp + fn ? tp / (tp + fn) * 100 : 100;
    ctx.setLabel(lbl, `${fl} flagged · ${tp} real frauds caught`);
    return { flag: fl / N * 100, recall, prec: fl ? tp / fl * 100 : 0, fa: fp, thr: Math.sqrt(thr), n: stats.n };
  },
};
