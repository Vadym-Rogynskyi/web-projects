// A strong magnet falling through a conducting tube. Induced eddy currents
// give a drag force proportional to speed, F = k v, with
// k ∝ σ · t_wall · (μ0 m)² / R⁴ (thin-wall estimate). Terminal speed
// v_t = M g / k. Calibrated so a 10 mm N52 magnet in a 15 mm copper pipe with
// 1.5 mm wall falls 1 m in about 6–7 s, as in classroom demos.
const G = 9.81;
let tube, mag, ring, lbl, st, ghost;
const METALS = { 0: ['Copper', 5.96e7, '#c9773d'], 1: ['Aluminium', 3.77e7, '#c9ced9'], 2: ['Brass', 1.5e7, '#d4b14a'], 3: ['Plastic', 0, '#7aa0c8'] };

export default {
  id: 'eddy-brake',
  intro: 'Drop a strong magnet down a copper pipe and it drifts down like a feather. The moving field drives circular currents in the copper, and those currents make their own field that pushes back. A plain steel ball (the ghost) drops straight through.',
  params: [
    { key: 'metal', label: 'Pipe: copper, aluminium, brass, plastic', min: 0, max: 3, step: 1, value: 0, dp: 0 },
    { key: 'wall', label: 'Wall thickness (mm)', min: 0.5, max: 4, step: 0.1, value: 1.5, dp: 1 },
    { key: 'R', label: 'Pipe inner radius (mm)', min: 6, max: 15, step: 0.5, value: 7.5, dp: 1 },
    { key: 'Bm', label: 'Magnet strength (relative to N52)', min: 0.2, max: 1.2, step: 0.01, value: 1, dp: 2 },
    { key: 'M', label: 'Magnet mass (g)', min: 3, max: 40, step: 0.5, value: 6, dp: 1 },
  ],
  scenarios: [
    { name: 'Copper pipe', values: { metal: 0, wall: 1.5, R: 7.5, Bm: 1 }, desc: 'The classic demo: about 6 s to fall one metre.' },
    { name: 'Aluminium', values: { metal: 1, wall: 1.5, R: 7.5, Bm: 1 }, desc: 'Aluminium conducts about 63% as well: the magnet falls faster.' },
    { name: 'Plastic', values: { metal: 3 }, desc: 'No conduction, no eddy currents: plain free fall, 0.45 s.' },
  ],
  metrics: [
    { key: 'vt', label: 'Terminal speed', unit: 'cm/s', dp: 1 },
    { key: 'tfall', label: 'Time to fall 1 m', unit: 's', dp: 2 },
    { key: 'free', label: 'Free fall time for 1 m', unit: 's', dp: 2 },
    { key: 'tau', label: 'Time to reach terminal speed', unit: 'ms', dp: 1 },
    { key: 'P', label: 'Heat made in the pipe', unit: 'mW', dp: 1 },
    { key: 'metalN', label: 'Pipe' },
  ],
  chart: { key: 'y', label: 'Magnet height' },
  camera: { pos: [1.6, 0.6, 2.2], target: [0, 0.5, 0] },
  sky: ['#1c2438', '#0b0f1a'],
  notes: [
    ['Lenz’s law', 'A changing magnetic flux drives currents that oppose the change. Below the falling magnet the flux grows, above it falls, so currents circulate both ways and both push back.'],
    ['Speed-proportional drag', 'The induced current grows with speed, so the force does too. The magnet quickly reaches a terminal speed where the drag equals its weight.'],
    ['Energy', 'At terminal speed all the lost gravitational energy, M·g·v per second, becomes heat in the pipe walls.'],
  ],
  fine: 'A thin-wall estimate calibrated to classroom measurements; real values depend on magnet shape and pipe fit.',
  setup(ctx) {
    const T = ctx.THREE; tube = ctx.mesh(new T.CylinderGeometry(0.1, 0.1, 1, 32, 1, true), '#c9773d', { metalness: 0.7, roughness: 0.3, transparent: true, opacity: 0.45, side: T.DoubleSide }); tube.position.y = 0.5;
    mag = ctx.group(); ctx.mesh(new T.CylinderGeometry(0.06, 0.06, 0.04, 24), '#d84a4a', {}, mag).position.y = 0.01; ctx.mesh(new T.CylinderGeometry(0.06, 0.06, 0.04, 24), '#3a6bd1', {}, mag).position.y = -0.03;
    ring = [0, 1, 2, 3].map(i => ctx.mesh(new T.TorusGeometry(0.105, 0.006, 6, 32), i % 2 ? '#ff8a3d' : '#7cf0c5', { emissive: i % 2 ? '#ff5a1e' : '#2ac08a' }));
    ring.forEach(r => r.rotation.x = Math.PI / 2); ghost = ctx.ball(0.05, '#9aa3b2', ctx.scene, { transparent: true, opacity: 0.6, metalness: 0.8 });
    lbl = ctx.label('', '#ffffff', 0.08); lbl.position.set(0, 1.15, 0);
  },
  rebuild(ctx) {
    const P = ctx.P, [name, sig, col] = METALS[P.metal]; tube.material.color.set(col); tube.material.metalness = sig ? 0.7 : 0.1;
    // k calibrated: copper, 1.5 mm, R 7.5 mm, Bm 1 → vt ≈ 0.16 m/s for 6 g
    const kRef = 0.006 * G / 0.16, k = kRef * (sig / 5.96e7) * (P.wall / 1.5) * P.Bm ** 2 * (7.5 / P.R) ** 4;
    st = { k, name, vt: k > 0 ? P.M / 1000 * G / k : Infinity, y: 1, v: 0, gy: 1, gv: 0, t: 0 };
  },
  update(ctx, dt) {
    const P = ctx.P, m = P.M / 1000; dt *= 0.8; st.t += dt;
    for (let i = 0; i < 20; i++) { const h = dt / 20; st.v += (G - st.k * st.v / m) * h; st.y -= st.v * h; st.gv += G * h; st.gy -= st.gv * h; }
    if (st.y < 0) { st.y = 1.1; st.v = 0; st.gy = 1.1; st.gv = 0; st.t = 0; }
    if (st.gy < -0.05) st.gy = -0.05;
    mag.position.y = st.y; ghost.position.set(0.35, Math.max(0.05, st.gy), 0);
    const glow = Math.min(1, st.v * st.k / (m * G)); ring.forEach((r, i) => { r.position.y = st.y + (i < 2 ? -1 : 1) * (0.05 + 0.04 * (i % 2)); r.visible = st.k > 0 && st.y < 1; r.material.opacity = glow; r.material.transparent = true; });
    const vt = st.vt, tau = st.k > 0 ? m / st.k : Infinity, tfall = st.k > 0 ? 1 / vt + tau : Math.sqrt(2 / G);
    ctx.setLabel(lbl, `${(st.v * 100).toFixed(1)} cm/s`);
    return { vt: Number.isFinite(vt) ? vt * 100 : '—', tfall, free: Math.sqrt(2 / G), tau: Number.isFinite(tau) ? tau * 1000 : '—', P: Number.isFinite(vt) ? m * G * vt * 1000 : 0, metalN: st.name, y: st.y * 100 };
  },
};
