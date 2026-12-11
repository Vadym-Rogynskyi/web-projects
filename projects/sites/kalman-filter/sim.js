// Kalman Filter — a GPS-style sensor gives noisy positions of a moving car. The Kalman filter blends a motion
// prediction with each new measurement, weighting them by their uncertainties, and tracks the true path far better than
// the raw readings. The shaded ellipse is the filter's own 2σ uncertainty. This is the textbook constant-velocity filter.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { noise: 3, q: 0.5, rate: 5, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 40, posterRadius: 34, phi: 0.55, theta: 0.0, target: [0, 0, 0], auto: 0.0 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; scene.add(new THREE.GridHelper(60, 30, 0x2a3040, 0x1a2030));
  const car = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.9), new THREE.MeshStandardMaterial({ color: 0xffffff })); scene.add(car);
  const est = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0x5affb0 })); scene.add(est);
  const ell = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5affb0, transparent: true, opacity: 0.18, depthWrite: false })); ell.position.y = 0.05; scene.add(ell);
  const meas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4a6a }), 120); meas.frustumCulled = false; scene.add(meas);
  const mkLine = (c) => { const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c })); l.frustumCulled = false; scene.add(l); return l; }; const trueL = mkLine(0xffffff), estL = mkLine(0x5affb0);
  let t = 0, x = [0, 0, 0, 0], Pm = [[100, 0, 0, 0], [0, 100, 0, 0], [0, 0, 10, 0], [0, 0, 0, 10]], ms = [], tr = [], es = [], acc = 0, errM = 0, errE = 0, nE = 0;
  const truth = (t) => [16 * Math.sin(t * 0.25), 10 * Math.sin(t * 0.5)];
  const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))); const T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  const g = () => { let u = 0; for (let i = 0; i < 12; i++) u += Math.random(); return u - 6; };
  function kstep(dt, z) { const F = [[1, 0, dt, 0], [0, 1, 0, dt], [0, 0, 1, 0], [0, 0, 0, 1]]; const q = P.q; const Qm = [[q * dt ** 3 / 3, 0, q * dt ** 2 / 2, 0], [0, q * dt ** 3 / 3, 0, q * dt ** 2 / 2], [q * dt ** 2 / 2, 0, q * dt, 0], [0, q * dt ** 2 / 2, 0, q * dt]];
    x = F.map((r) => r.reduce((s, v, k) => s + v * x[k], 0)); Pm = mul(mul(F, Pm), T(F)).map((r, i) => r.map((v, j) => v + Qm[i][j]));
    const R = P.noise ** 2; const S = [[Pm[0][0] + R, Pm[0][1]], [Pm[1][0], Pm[1][1] + R]]; const det = S[0][0] * S[1][1] - S[0][1] * S[1][0]; const Si = [[S[1][1] / det, -S[0][1] / det], [-S[1][0] / det, S[0][0] / det]];
    const K = Pm.map((r) => [r[0] * Si[0][0] + r[1] * Si[1][0], r[0] * Si[0][1] + r[1] * Si[1][1]]); const y = [z[0] - x[0], z[1] - x[1]]; x = x.map((v, i) => v + K[i][0] * y[0] + K[i][1] * y[1]);
    const KH = K.map((r) => [r[0], r[1], 0, 0]); Pm = Pm.map((row, i) => row.map((_, j) => Pm[i][j] - KH[i].reduce((s, v, k) => s + v * Pm[k][j], 0))); }
  function tick(dt) { t += dt; const tp = truth(t); acc += dt; if (acc > 1 / P.rate) { const z = [tp[0] + g() * P.noise, tp[1] + g() * P.noise]; kstep(acc, z); acc = 0; ms.push(z); if (ms.length > 120) ms.shift(); errM += Math.hypot(z[0] - tp[0], z[1] - tp[1]); errE += Math.hypot(x[0] - tp[0], x[1] - tp[1]); nE++; } tr.push(new THREE.Vector3(tp[0], 0.1, tp[1])); es.push(new THREE.Vector3(x[0], 0.15, x[1])); if (tr.length > 400) { tr.shift(); es.shift(); } }
  function draw() { const tp = truth(t); car.position.set(tp[0], 0.4, tp[1]); const v = truth(t + 0.05); car.rotation.y = -Math.atan2(v[1] - tp[1], v[0] - tp[0]); est.position.set(x[0], 0.5, x[1]); ell.position.x = x[0]; ell.position.z = x[1]; ell.scale.set(2 * Math.sqrt(Math.max(0.01, Pm[0][0])), 1, 2 * Math.sqrt(Math.max(0.01, Pm[1][1])));
    const m4 = new THREE.Matrix4(); ms.forEach((z, i) => { m4.makeTranslation(z[0], 0.25, z[1]); meas.setMatrixAt(i, m4); }); meas.count = ms.length; meas.instanceMatrix.needsUpdate = true; [trueL, estL].forEach((l, k) => { l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(k ? es : tr); }); }
  if (mode === 'poster') for (let i = 0; i < 1200; i++) tick(0.02);
  draw();
  return sim({ st, P, set(k) { if (k === 'noise') { errM = errE = nE = 0; } },
    step(dt) { if (mode !== 'poster') tick(dt); draw(); },
    action(a) { if (a === 'noisy') P.noise = 7; if (a === 'precise') P.noise = 1; if (a === 'stiff') P.q = 0.05; if (a === 'nervous') P.q = 20; errM = errE = nE = 0; },
    readouts: () => [['Sensor noise (σ)', fmt(P.noise, 1) + ' m'], ['Process noise q', fmt(P.q, 2)], ['Avg error of raw readings', nE ? fmt(errM / nE, 2) + ' m' : '—'], ['Avg error of Kalman estimate', nE ? fmt(errE / nE, 2) + ' m' : '—'], ['Improvement', nE ? fmt((1 - errE / errM) * 100, 0) + '%' : '—']] });
}
