// Overfitting — fit polynomials of growing degree to a few noisy samples of a smooth curve. Low degrees miss the shape
// (underfitting); high degrees thread every point and swing wildly in between (overfitting). Training error always falls,
// test error falls then rises: the U-shaped curve at the heart of machine learning. Fits are exact least squares.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { degree: 3, n: 14, noise: 0.25, ridge: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 30, posterRadius: 25, phi: 1.3, theta: 0.15, target: [3, 3, 0], auto: 0.005 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const truth = (x) => Math.sin(2 * Math.PI * x) * 0.9;
  const ax = axes({ x: [0, 1, 'x'], y: [-2, 2, 'y'], size: [14, 8, 0], ticksY: 4 }); ax.group.position.set(-9, 4, 0); scene.add(ax.group);
  const ax2 = axes({ x: [0, 15, 'Polynomial degree'], y: [0, 1.2, 'Error (RMSE)'], size: [9, 6, 0], ticksY: 3 }); ax2.group.position.set(8, 4, -2); ax2.group.rotation.y = -0.4; scene.add(ax2.group);
  const tl = polyline(200, 0x5a6a8a, { opacity: 0.6 }), fl = polyline(400, 0xffd23a); ax.group.add(tl, fl); const tr = polyline(16, 0x4ab0ff), te = polyline(16, 0xff5a7a); ax2.group.add(tr, te);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0x4ab0ff }), 60); dots.frustumCulled = false; ax.group.add(dots); const mark = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); ax2.group.add(mark);
  let train = [], test = [], coef = [], errs = [];
  const g = () => { let u = 0; for (let i = 0; i < 12; i++) u += Math.random(); return u - 6; };
  function gen() { const n = Math.round(P.n); train = Array.from({ length: n }, (_, i) => { const x = (i + 0.5) / n + (Math.random() - 0.5) * 0.5 / n; return [x, truth(x) + g() * P.noise]; }); test = Array.from({ length: 200 }, () => { const x = Math.random(); return [x, truth(x) + g() * P.noise]; }); tl.setPoints(Array.from({ length: 200 }, (_, i) => ax.map(i / 199, truth(i / 199), 0))); }
  function fit(deg) { const m = deg + 1; const A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0); train.forEach(([x, y]) => { const t = 2 * x - 1; const p = Array.from({ length: m }, (_, k) => Math.cos(k * Math.acos(Math.max(-1, Math.min(1, t))))); for (let i = 0; i < m; i++) { b[i] += p[i] * y; for (let j = 0; j < m; j++) A[i][j] += p[i] * p[j]; } }); for (let i = 0; i < m; i++) A[i][i] += P.ridge + 1e-9;
    for (let i = 0; i < m; i++) { let pv = i; for (let k = i + 1; k < m; k++) if (Math.abs(A[k][i]) > Math.abs(A[pv][i])) pv = k; [A[i], A[pv]] = [A[pv], A[i]]; [b[i], b[pv]] = [b[pv], b[i]]; for (let k = i + 1; k < m; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < m; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; } } const c = new Array(m); for (let i = m - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < m; j++) s -= A[i][j] * c[j]; c[i] = s / A[i][i]; } return c; }
  const ev = (c, x) => { const t = Math.acos(Math.max(-1, Math.min(1, 2 * x - 1))); return c.reduce((s, v, k) => s + v * Math.cos(k * t), 0); };
  const rmse = (c, d) => Math.sqrt(d.reduce((s, [x, y]) => s + (ev(c, x) - y) ** 2, 0) / d.length);
  function run() { const deg = Math.round(P.degree); coef = fit(deg); fl.setPoints(Array.from({ length: 400 }, (_, i) => { const x = i / 399; return ax.map(x, Math.max(-2, Math.min(2, ev(coef, x))), 0.05); })); const m4 = new THREE.Matrix4(); train.forEach(([x, y], i) => { dots.setMatrixAt(i, m4.makeTranslation(...ax.map(x, y, 0.1).toArray())); }); dots.count = train.length; dots.instanceMatrix.needsUpdate = true;
    errs = []; for (let d = 0; d <= 15; d++) { const c = fit(d); errs.push([rmse(c, train), rmse(c, test)]); } tr.setPoints(errs.map((e, d) => ax2.map(d, Math.min(1.2, e[0]), 0))); te.setPoints(errs.map((e, d) => ax2.map(d, Math.min(1.2, e[1]), 0))); mark.position.copy(ax2.map(deg, Math.min(1.2, errs[deg][1]), 0.1)); }
  gen(); run(); let t = 0;
  return sim({ st, P, set(k) { if (k === 'n' || k === 'noise') gen(); run(); },
    step(dt) { if (mode === 'poster') return; t += dt; if (t > 2) { t = 0; P.degree = (Math.round(P.degree) + 1) % 16; run(); } },
    action(a) { if (a === 'under') P.degree = 1; if (a === 'right') P.degree = 4; if (a === 'over') P.degree = 14; if (a === 'ridge') P.ridge = 0.05; if (a === 'more') { P.n = 50; gen(); } if (a === 'resample') gen(); run(); },
    readouts: () => { const d = Math.round(P.degree); const best = errs.reduce((b, e, i) => (e[1] < errs[b][1] ? i : b), 0); return [['Degree', String(d)], ['Training error (blue)', fmt(errs[d][0], 3)], ['Test error (pink)', fmt(errs[d][1], 3)], ['Best degree on test', String(best)], ['Diagnosis', d < best - 1 ? 'underfitting' : d > best + 2 ? 'overfitting' : 'about right']]; } });
}
