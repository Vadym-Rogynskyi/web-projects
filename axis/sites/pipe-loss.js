// Darcy–Weisbach head loss h_f = f (L/D) v²/(2g). Friction factor: 64/Re in
// laminar flow (Re < 2300), Swamee–Jain explicit form of Colebrook in
// turbulent flow: f = 0.25 / [log10(ε/(3.7D) + 5.74/Re^0.9)]². Particles
// show the velocity profile: parabolic when laminar, flatter when turbulent.
const G = 9.81;
let pipe, parts, gauges = [], lbl, rand, st, prof;

function fric(Re, rel) { if (Re < 2300) return 64 / Math.max(Re, 1); const ft = 0.25 / Math.log10(rel / 3.7 + 5.74 / Re ** 0.9) ** 2; if (Re < 4000) { const fl = 64 / 2300, w = (Re - 2300) / 1700; return fl + (ft - fl) * w; } return ft; }

export default {
  id: 'pipe-loss',
  intro: 'Water flowing through a long pipe loses pressure to friction with the wall. Slow flow in a thin pipe stays smooth (laminar), with the centre moving twice as fast as the average. Faster flow turns turbulent, mixes, and loses far more pressure.',
  params: [
    { key: 'Q', label: 'Flow rate (L/s)', min: 0.001, max: 20, step: 0.001, value: 2, dp: 3 },
    { key: 'D', label: 'Pipe diameter (mm)', min: 10, max: 200, step: 1, value: 50, dp: 0 },
    { key: 'L', label: 'Pipe length (m)', min: 10, max: 1000, step: 10, value: 100, dp: 0 },
    { key: 'eps', label: 'Wall roughness (mm)', min: 0.0015, max: 1, step: 0.0005, value: 0.045, dp: 4 },
    { key: 'T', label: 'Water temperature (°C)', min: 5, max: 80, step: 1, value: 20, dp: 0 },
  ],
  scenarios: [
    { name: 'Garden main', values: { Q: 2, D: 50, L: 100, eps: 0.045 }, desc: 'Steel pipe, 2 L/s: turbulent, about 2 m of head lost per 100 m.' },
    { name: 'Laminar trickle', values: { Q: 0.005, D: 20, L: 100, eps: 0.0015 }, desc: 'A slow trickle in a narrow pipe stays laminar: Re below 2,300.' },
    { name: 'Old rusty pipe', values: { Q: 2, D: 50, L: 100, eps: 1 }, desc: 'Heavy corrosion more than doubles the friction.' },
  ],
  metrics: [
    { key: 'v', label: 'Mean velocity', unit: 'm/s', dp: 3 },
    { key: 'Re', label: 'Reynolds number', dp: 0 },
    { key: 'regime', label: 'Flow regime' },
    { key: 'f', label: 'Friction factor f', dp: 4 },
    { key: 'hf', label: 'Head loss', unit: 'm', dp: 3 },
    { key: 'dp', label: 'Pressure drop', unit: 'kPa', dp: 2 },
  ],
  chart: { key: 'hf', label: 'Head loss' },
  camera: { pos: [2, 3, 9], target: [2, 0, 0] },
  sky: ['#1c2438', '#0b0f1a'],
  notes: [
    ['Reynolds number', 'Re = vD/ν compares inertia to viscosity. Below about 2,300 flow is laminar; above about 4,000 it is turbulent.'],
    ['Friction factor', 'In laminar flow f = 64/Re exactly. In turbulent flow it depends on roughness too; the Swamee–Jain formula matches the Moody chart within about 1%.'],
    ['Why it matters', 'Halving a pipe’s diameter at the same flow raises the head loss about 32 times, so pumps and pipes are sized together.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; pipe = ctx.mesh(new T.CylinderGeometry(1, 1, 10, 40, 1, true), '#9fb4d8', { transparent: true, opacity: 0.18, side: T.DoubleSide }); pipe.rotation.z = Math.PI / 2; pipe.position.x = 2;
    parts = ctx.points(600, 0.07); prof = ctx.line([], '#ffd166');
    for (let i = 0; i < 3; i++) { const g = ctx.mesh(new T.CylinderGeometry(0.05, 0.05, 1, 8), '#5ab0ff'); gauges.push(g); }
    lbl = ctx.label('', '#ffffff', 0.3); lbl.position.set(2, 2.6, 0);
  },
  rebuild(ctx) { rand = ctx.rng(4); st = { p: [...Array(600)].map(() => { const r = Math.sqrt(rand()) * 0.95, a = rand() * Math.PI * 2; return { x: rand() * 10 - 3, r, a }; }) }; },
  update(ctx, dt) {
    const P = ctx.P, nu = 1.79e-6 / (1 + 0.0337 * P.T + 0.000221 * P.T * P.T), D = P.D / 1000, A = Math.PI * D * D / 4, v = P.Q / 1000 / A, Re = v * D / nu;
    const f = fric(Re, P.eps / P.D), hf = f * P.L / D * v * v / (2 * G), lam = Re < 2300, n = lam ? 0 : Math.max(6, Math.min(10, 1.85 * Math.log10(Re) - 1.7));
    const u = r => lam ? 2 * (1 - r * r) : (n + 1) * (2 * n + 1) / (2 * n * n) * Math.pow(Math.max(0, 1 - r), 1 / n); // ratio to mean velocity
    const vis = 1.2 * Math.min(1, 0.5 / Math.max(v, 0.01)) ;
    st.p.forEach((q, i) => { q.x += u(q.r) * v * dt * vis * 2; if (!lam) { q.r = Math.min(0.95, Math.max(0, q.r + (rand() - 0.5) * 0.05)); q.a += (rand() - 0.5) * 0.3; } if (q.x > 7) q.x -= 10; ctx.setPoint(parts, i, q.x, q.r * Math.cos(q.a), q.r * Math.sin(q.a), ctx.ramp(u(q.r) / (lam ? 2 : 1.3))); });
    const pr = []; for (let r = -1; r <= 1.001; r += 0.05) pr.push([-2.5 + u(Math.abs(r)) * 0.8, r, 0]); ctx.setLine(prof, pr);
    gauges.forEach((g, i) => { const h = Math.max(0.05, 2.2 - hf * (i / 2) / Math.max(hf, 1e-9) * Math.min(2, hf / 5 + 0.4)); g.scale.y = h; g.position.set(-2 + i * 4.5, 1 + h / 2, 0); });
    ctx.setLabel(lbl, `${lam ? 'Laminar' : Re < 4000 ? 'Transitional' : 'Turbulent'} · Re ${Math.round(Re).toLocaleString()}`);
    return { v, Re, regime: lam ? 'Laminar' : Re < 4000 ? 'Transitional' : 'Turbulent', f, hf, dp: hf * 1000 * G / 1000 };
  },
};
