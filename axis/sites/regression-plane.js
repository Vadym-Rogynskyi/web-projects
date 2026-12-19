// Ordinary least squares with two predictors: y = b0 + b1·x1 + b2·x2 + ε.
// Solved from the normal equations (XᵀX)β = Xᵀy. One point is replaced by
// a fresh draw every tick, so the fitted plane breathes with the sample.
const NMAX = 300;
let pts, plane, resid, lbl, rand, D, acc = 0, k = 0;

function draw(P) { const x1 = rand() * 10 - 5, x2 = rand() * 10 - 5; let y = P.b0 + P.b1 * x1 + P.b2 * x2 + P.noise * rand.normal(); if (rand() < P.out / 100) y += (rand() < 0.5 ? -1 : 1) * 12; return [x1, x2, y]; }
function solve3(A, b) {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k2 = c; k2 < 4; k2++) M[r][k2] -= f * M[c][k2]; } }
  return M.map((r, i) => r[3] / r[i]);
}
function fit(d) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  for (const [x1, x2, y] of d) { const r = [1, x1, x2]; for (let i = 0; i < 3; i++) { b[i] += r[i] * y; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } }
  return solve3(A, b);
}

export default {
  id: 'regression-plane',
  intro: 'Each dot is an observation with two inputs (floor) and an outcome (height). The glass plane is the least-squares fit, and each thin line is a residual. Points are resampled constantly so you see the sampling noise in the fit.',
  params: [
    { key: 'b0', label: 'True intercept', min: -2, max: 6, step: 0.1, value: 3, dp: 1 },
    { key: 'b1', label: 'True slope on x₁', min: -1.5, max: 1.5, step: 0.05, value: 0.6, dp: 2 },
    { key: 'b2', label: 'True slope on x₂', min: -1.5, max: 1.5, step: 0.05, value: -0.3, dp: 2 },
    { key: 'noise', label: 'Noise σ', min: 0, max: 4, step: 0.05, value: 1, dp: 2 },
    { key: 'n', label: 'Sample size', min: 10, max: NMAX, step: 1, value: 120, dp: 0 },
    { key: 'out', label: 'Outliers', min: 0, max: 15, step: 0.5, value: 0, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'Clean signal', values: { noise: 0.6, n: 150, out: 0 }, desc: 'Low noise and many points: estimates land close to the truth.' },
    { name: 'Small & noisy', values: { noise: 3, n: 20, out: 0 }, desc: 'Few noisy points: the plane swings from sample to sample.' },
    { name: 'Outliers', values: { noise: 0.8, n: 120, out: 10 }, desc: 'Squared errors give outliers a big pull on the fit.' },
  ],
  metrics: [
    { key: 'e1', label: 'Estimated slope x₁', dp: 3 },
    { key: 'e2', label: 'Estimated slope x₂', dp: 3 },
    { key: 'e0', label: 'Estimated intercept', dp: 2 },
    { key: 'r2', label: 'R²', dp: 3 },
    { key: 'rmse', label: 'Residual error (RMSE)', dp: 3 },
    { key: 'err', label: 'Slope error vs truth', dp: 3 },
  ],
  chart: { key: 'e1', label: 'Estimated slope on x₁ (resampling)' },
  camera: { pos: [13, 9, 13], target: [0, 2, 0] },
  notes: [
    ['Least squares', 'The fit chooses b0, b1, b2 to minimise the sum of squared residuals. The solution solves the normal equations (XᵀX)β = Xᵀy.'],
    ['R²', '1 − residual sum of squares ÷ total sum of squares: the share of variation in y the plane explains.'],
    ['Sampling noise', 'Every 0.1 seconds one point is redrawn from the true model. The chart shows how much the slope estimate moves; it shrinks roughly with 1/√n.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    pts = ctx.points(NMAX, 0.28); resid = ctx.line([], '#6b7690', ctx.scene, { segments: true, opacity: 0.7 });
    const g = new THREE.PlaneGeometry(10, 10, 1, 1); g.rotateX(-Math.PI / 2);
    plane = ctx.mesh(g, ctx.acc, { transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    lbl = ctx.label('', '#e9edf5', 0.5); lbl.position.set(0, 9, -5);
    ctx.floor(12, 12, -0.01);
  },
  rebuild(ctx) { rand = ctx.rng(14); D = Array.from({ length: NMAX }, () => draw(ctx.P)); },
  update(ctx, dt) {
    const P = ctx.P, n = Math.round(P.n); acc += dt;
    while (acc > 0.1) { acc -= 0.1; D[k % n] = draw(P); k++; }
    const d = D.slice(0, n), b = fit(d), Y = y => y * 0.6 + 1;
    const q = new ctx.THREE.Quaternion().setFromUnitVectors(new ctx.THREE.Vector3(0, 1, 0), new ctx.THREE.Vector3(-b[1] * 0.6, 1, -b[2] * 0.6).normalize());
    plane.quaternion.copy(q); plane.position.set(0, Y(b[0]), 0);
    const seg = []; let ss = 0, st = 0; const my = d.reduce((a, x) => a + x[2], 0) / n;
    for (let i = 0; i < NMAX; i++) {
      if (i >= n) { ctx.setPoint(pts, i, 0, -50, 0); continue; }
      const [x1, x2, y] = d[i], f = b[0] + b[1] * x1 + b[2] * x2; ss += (y - f) ** 2; st += (y - my) ** 2;
      ctx.setPoint(pts, i, x1, Y(y), x2, y > f ? '#7cf0c5' : '#ff8fb1'); seg.push([x1, Y(y), x2], [x1, Y(f), x2]);
    }
    ctx.setLine(resid, seg);
    ctx.setLabel(lbl, `ŷ = ${b[0].toFixed(2)} ${b[1] < 0 ? '−' : '+'} ${Math.abs(b[1]).toFixed(2)}x₁ ${b[2] < 0 ? '−' : '+'} ${Math.abs(b[2]).toFixed(2)}x₂`);
    return { e1: b[1], e2: b[2], e0: b[0], r2: 1 - ss / st, rmse: Math.sqrt(ss / n), err: Math.hypot(b[1] - P.b1, b[2] - P.b2) };
  },
};
