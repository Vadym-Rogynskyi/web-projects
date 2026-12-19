// Javelin as a point mass with quadratic drag and a simple lift term.
// Without air, the best angle from height h is atan(v/√(v² + 2gh)), a bit
// under 45°. With air resistance it drops further; the model finds it by
// scanning angles 20°–50°.
const M = 0.8, RHO = 1.2;
let path, best, jav, lbls = [], fan = [];

function throwIt(P, deg) {
  const a = deg * Math.PI / 180; let p = [0, P.h], v = [P.v * Math.cos(a), P.v * Math.sin(a)], t = 0, top = P.h; const pts = [[...p]];
  const kd = 0.5 * RHO * P.cda / M, kl = 0.5 * RHO * P.cla / M;
  while (p[1] > 0 && t < 10) { const s = Math.hypot(...v); v[0] += (-kd * s * v[0] - kl * s * v[1]) * 0.005; v[1] += (-9.81 - kd * s * v[1] + kl * s * v[0]) * 0.005; p[0] += v[0] * 0.005; p[1] += v[1] * 0.005; t += 0.005; top = Math.max(top, p[1]); if (Math.round(t / 0.005) % 4 === 0) pts.push([...p]); }
  pts.push([p[0], 0]); return { pts, d: p[0], t, top };
}

export default {
  id: 'javelin-arc',
  intro: 'Throws launch at the chosen angle while faint arcs show the same throw at other angles. The gold arc is the best angle for this speed, height and air resistance — and it is not 45°.',
  params: [
    { key: 'v', label: 'Release speed (m/s)', min: 18, max: 32, step: 0.1, value: 28, dp: 1 },
    { key: 'ang', label: 'Release angle', min: 15, max: 55, step: 0.5, value: 36, unit: '°', dp: 1 },
    { key: 'h', label: 'Release height (m)', min: 1.4, max: 2.4, step: 0.01, value: 1.9, dp: 2 },
    { key: 'cda', label: 'Drag area CdA (m²)', min: 0, max: 0.01, step: 0.0002, value: 0.0025, dp: 4 },
    { key: 'cla', label: 'Lift area ClA (m²)', min: 0, max: 0.006, step: 0.0002, value: 0.0035, dp: 4 },
  ],
  scenarios: [
    { name: 'Elite men', values: { v: 29.5, ang: 35, cda: 0.0025, cla: 0.0035 }, desc: 'A release near 30 m/s, the speed of top throwers: about 86 m, close to world-class distances.' },
    { name: 'No air', values: { v: 28, ang: 44, cda: 0, cla: 0 }, desc: 'In a vacuum the best angle is just under 45° because of release height.' },
    { name: 'Too steep', values: { v: 28, ang: 50, cda: 0.0025, cla: 0.0035 }, desc: 'A steep angle wastes speed climbing into drag.' },
  ],
  metrics: [
    { key: 'd', label: 'Distance', unit: 'm', dp: 2 },
    { key: 'best', label: 'Best angle (with air)', unit: '°', dp: 1 },
    { key: 'vac', label: 'Best angle (no air)', unit: '°', dp: 2 },
    { key: 'bd', label: 'Distance at best angle', unit: 'm', dp: 2 },
    { key: 't', label: 'Flight time', unit: 's', dp: 2 },
    { key: 'top', label: 'Peak height', unit: 'm', dp: 2 },
  ],
  chart: { key: 'd', label: 'Throw distance' },
  camera: { pos: [48, 16, 82], target: [45, 9, 0] },
  fog: false,
  notes: [
    ['No air', 'Range from height h is maximised at θ = atan(v/√(v² + 2gh)). Release height makes the best angle slightly less than 45°.'],
    ['With air', 'Drag slows the javelin in proportion to speed squared; lift pushes it up at right angles. The model scans angles from 20° to 50° and keeps the farthest.'],
    ['Calibration', 'The drag and lift areas are set so a 29.5 m/s release travels about 86 m, in line with elite men’s throws. Athletes release nearer 33–36° because they can throw faster at flatter angles; this model keeps speed fixed.'],
  ],
  fine: 'A point-mass model with constant aerodynamic areas fitted to elite distances; a real javelin pitches and its lift changes with angle of attack.',
  sky: ['#4f86c6', '#bcd7ee'],
  setup(ctx) {
    const g = ctx.mesh(new ctx.THREE.PlaneGeometry(130, 30), '#2b5a3d'); g.rotation.x = -Math.PI / 2; g.position.x = 55;
    const lines = []; for (let x = 0; x <= 110; x += 10) lines.push([x, 0.02, -8], [x, 0.02, 8]); ctx.line(lines, '#4b7a5c', ctx.scene, { segments: true });
    for (let i = 0; i < 7; i++) fan.push(ctx.line([], '#8d97ab', ctx.scene, { opacity: 0.35 }));
    best = ctx.line([], '#ffd166'); path = ctx.line([], ctx.acc);
    ctx.person('#ffd166', ctx.scene).position.set(-0.8, 0, 0.6);
    jav = ctx.mesh(new ctx.THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), '#ffffff'); jav.rotation.z = Math.PI / 2;
    lbls = [ctx.label('', '#ffffff', 2), ctx.label('', '#ffd166', 1.8)];
    for (let x = 20; x <= 100; x += 20) { const l = ctx.label(x + ' m', '#8d97ab', 1.4); l.position.set(x, 0.8, 9); }
  },
  rebuild(ctx) {
    const P = ctx.P; this._f = throwIt(P, P.ang);
    let b = { d: 0, a: 0 }; for (let a = 20; a <= 50; a += 0.5) { const r = throwIt(P, a); if (r.d > b.d) b = { d: r.d, a, r }; }
    this._b = b; ctx.setLine(best, b.r.pts.map(([x, y]) => [x, y, -0.3]));
    [20, 25, 30, 40, 45, 50, 55].forEach((a, i) => ctx.setLine(fan[i], throwIt(P, a).pts.map(([x, y]) => [x, y, 0.3])));
  },
  update(ctx) {
    const P = ctx.P, f = this._f, T = f.t + 1.5, k = ctx.clamp((ctx.t % T) / f.t, 0, 1), i = Math.floor(k * (f.pts.length - 1));
    const p = f.pts[i], q = f.pts[Math.min(i + 1, f.pts.length - 1)];
    jav.position.set(p[0], p[1], 0); jav.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0] + 1e-6) + Math.PI / 2;
    ctx.setLine(path, f.pts.slice(0, i + 1).map(([x, y]) => [x, y, 0]));
    ctx.setLabel(lbls[0], k >= 1 ? f.d.toFixed(2) + ' m' : ''); lbls[0].position.set(f.d, 3, 0); lbls[0].visible = k >= 1;
    ctx.setLabel(lbls[1], 'Best ' + this._b.a.toFixed(1) + '°'); lbls[1].position.set(this._b.d, 5.5, -0.3);
    const vac = Math.atan(P.v / Math.sqrt(P.v * P.v + 2 * 9.81 * P.h)) * 180 / Math.PI;
    return { d: f.d, best: this._b.a, vac, bd: this._b.d, t: f.t, top: f.top };
  },
};
