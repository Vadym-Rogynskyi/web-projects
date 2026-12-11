// t-SNE — how do you look at data with 50 dimensions? t-SNE places points in 3D so that neighbours in the original
// space stay neighbours. It matches Gaussian similarities in high dimensions with heavy-tailed Student-t similarities in
// 3D using gradient descent. Here 180 points from 6 hidden clusters in 20 dimensions untangle live (exact t-SNE).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { perp: 20, lr: 60, clusters: 6, ...params };
  const st = stage(canvas, mode, { clear: 0x06060c, cam: { radius: 26, posterRadius: 20, phi: 1.1, theta: 0.4, auto: 0.02 }, hemi: [0xffffff, 0x202040, 1.1], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; const N = 180, DIM = 20; let X, Y, Pm, labels, it = 0, gains, vel;
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.3 }), N); pts.frustumCulled = false; scene.add(pts);
  const g = () => { let u = 0; for (let i = 0; i < 12; i++) u += Math.random(); return u - 6; };
  function setup() { const C = Math.round(P.clusters); const centers = Array.from({ length: C }, () => Array.from({ length: DIM }, () => g() * 3)); labels = Array.from({ length: N }, (_, i) => i % C); X = labels.map((c) => centers[c].map((v) => v + g() * 1.2)); Y = Array.from({ length: N }, () => [g() * 1e-2, g() * 1e-2, g() * 1e-2]); gains = Y.map(() => [1, 1, 1]); vel = Y.map(() => [0, 0, 0]); it = 0;
    const D = X.map((a) => X.map((b) => a.reduce((s, v, k) => s + (v - b[k]) ** 2, 0))); const Pc = D.map((row, i) => { let lo = 1e-20, hi = 1e20, beta = 1, p = []; const H0 = Math.log(P.perp); for (let k = 0; k < 50; k++) { p = row.map((d, j) => (j === i ? 0 : Math.exp(-d * beta))); const s = p.reduce((a, b) => a + b) || 1e-12; const H = Math.log(s) + beta * row.reduce((a, d, j) => a + d * p[j], 0) / s; p = p.map((v) => v / s); if (Math.abs(H - H0) < 1e-5) break; if (H > H0) { lo = beta; beta = hi === 1e20 ? beta * 2 : (beta + hi) / 2; } else { hi = beta; beta = (beta + lo) / 2; } } return p; }); Pm = Pc.map((r, i) => r.map((v, j) => Math.max(1e-12, (v + Pc[j][i]) / (2 * N)))); }
  function step() { const ex = it < 100 ? 12 : 1; const num = Y.map((a) => Y.map((b) => 1 / (1 + (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2))); let Z = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) Z += num[i][j];
    for (let i = 0; i < N; i++) { const gr = [0, 0, 0]; for (let j = 0; j < N; j++) { if (i === j) continue; const m = 4 * (ex * Pm[i][j] - num[i][j] / Z) * num[i][j]; for (let d = 0; d < 3; d++) gr[d] += m * (Y[i][d] - Y[j][d]); } for (let d = 0; d < 3; d++) { gains[i][d] = Math.sign(gr[d]) !== Math.sign(vel[i][d]) ? gains[i][d] + 0.2 : Math.max(0.01, gains[i][d] * 0.8); vel[i][d] = (it < 250 ? 0.5 : 0.8) * vel[i][d] - P.lr * gains[i][d] * gr[d]; Y[i][d] += vel[i][d]; } } it++; }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw() { const c = [0, 1, 2].map((d) => Y.reduce((s, y) => s + y[d], 0) / N); let r = 0; Y.forEach((y) => (r = Math.max(r, Math.hypot(y[0] - c[0], y[1] - c[1], y[2] - c[2])))); const sc = 8 / Math.max(1e-6, r); Y.forEach((y, i) => { m4.makeTranslation((y[0] - c[0]) * sc, (y[1] - c[1]) * sc, (y[2] - c[2]) * sc); pts.setMatrixAt(i, m4); col.setHSL(labels[i] / Math.round(P.clusters), 0.85, 0.6); pts.setColorAt(i, col); }); pts.instanceMatrix.needsUpdate = true; pts.instanceColor.needsUpdate = true; }
  setup(); if (mode === 'poster') for (let k = 0; k < 400; k++) step(); draw();
  return sim({ st, P, set(k) { if (k !== 'lr') setup(); },
    step(dt) { if (mode === 'poster') return; if (it < 1000) { step(); step(); } draw(); },
    action(a) { if (a === 'restart') setup(); if (a === 'lowperp') { P.perp = 5; setup(); } if (a === 'highperp') { P.perp = 50; setup(); } if (a === 'many') { P.clusters = 10; setup(); } },
    readouts: () => [['Points · original dimensions', N + ' · ' + DIM], ['Hidden clusters', String(Math.round(P.clusters))], ['Perplexity', fmt(P.perp, 0)], ['Iteration', String(it) + (it < 100 ? ' (early exaggeration)' : '')], ['Colours', 'true cluster labels (t-SNE never sees them)']] });
}
