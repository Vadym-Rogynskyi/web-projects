// Torricelli: outflow speed v = Cd √(2 g h). For a cylinder of area A with
// hole area a: dh/dt = −(a/A) Cd √(2 g h), so √h falls linearly and the time
// to empty is T = (A/a) √(2 H / g) / Cd.
const G = 9.81;
let tank, water, jet, lbl, st, drops;

export default {
  id: 'tank-drain',
  intro: 'A tank drains through a hole near the bottom. The water jet is fast when the tank is full and weak when it is nearly empty, so the level drops quickly at first and then crawls. The last half of the water takes longer than the first.',
  params: [
    { key: 'H', label: 'Starting water depth (m)', min: 0.3, max: 3, step: 0.05, value: 1.5, dp: 2 },
    { key: 'D', label: 'Tank diameter (m)', min: 0.3, max: 2, step: 0.01, value: 1, dp: 2 },
    { key: 'd', label: 'Hole diameter (mm)', min: 5, max: 80, step: 1, value: 25, dp: 0 },
    { key: 'cd', label: 'Discharge coefficient', min: 0.5, max: 1, step: 0.01, value: 0.62, dp: 2 },
  ],
  scenarios: [
    { name: 'Rain barrel', values: { H: 0.9, D: 0.6, d: 20, cd: 0.62 }, desc: 'A 250-litre barrel through a 2 cm sharp-edged hole: about 10 minutes.' },
    { name: 'Water tank', values: { H: 2, D: 1.5, d: 50, cd: 0.62 }, desc: 'A 3,500-litre tank with a 5 cm outlet.' },
    { name: 'Smooth nozzle', values: { H: 1.5, D: 1, d: 25, cd: 0.97 }, desc: 'A rounded nozzle (Cd ≈ 0.97) drains about 1.5 times faster than a sharp hole.' },
  ],
  metrics: [
    { key: 'T', label: 'Time to empty', unit: 'min', dp: 1 },
    { key: 'half', label: 'Time to drain the first half of the volume', unit: 'min', dp: 1 },
    { key: 'v0', label: 'Jet speed at start', unit: 'm/s', dp: 2 },
    { key: 'Q0', label: 'Flow at start', unit: 'L/s', dp: 2 },
    { key: 'hnow', label: 'Depth now', unit: 'cm', dp: 1 },
    { key: 'vol', label: 'Tank volume', unit: 'L', dp: 0 },
  ],
  chart: { key: 'hnow', label: 'Water depth' },
  camera: { pos: [3, 2.2, 4], target: [0.6, 0.9, 0] },
  sky: ['#7fb2df', '#d9e8f3'],
  fog: false,
  notes: [
    ['Torricelli’s law', 'Water leaves a hole at the speed it would reach falling from the surface: v = √(2gh). A real sharp-edged hole narrows the jet, so flow is about 62% of ideal.'],
    ['Square root', 'Because flow depends on √h, the level falls fast at first and slows as the tank empties. √h decreases at a steady rate.'],
    ['Half and half', 'Draining the first half of the volume takes about 29% of the total time; the second half takes the other 71%.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; const g = ctx.mesh(new T.PlaneGeometry(20, 20), '#8a8f99'); g.rotation.x = -Math.PI / 2;
    tank = ctx.mesh(new T.CylinderGeometry(0.5, 0.5, 1, 40, 1, true), '#cfe6ff', { transparent: true, opacity: 0.2, side: T.DoubleSide });
    water = ctx.mesh(new T.CylinderGeometry(0.49, 0.49, 1, 40), '#2f7fd0', { transparent: true, opacity: 0.75 });
    jet = ctx.line([], '#5ab0ff'); drops = ctx.points(60, 0.04); lbl = ctx.label('', '#1b2433', 0.25);
    const stand = ctx.box(1.2, 0.3, 1.2, '#6b7280'); stand.position.y = 0.15;
  },
  rebuild(ctx) {
    const P = ctx.P, A = Math.PI * P.D ** 2 / 4, a = Math.PI * (P.d / 1000) ** 2 / 4, k = a / A * P.cd * Math.sqrt(2 * G); // d√h/dt = −k/2
    const Tt = 2 * Math.sqrt(P.H) / k; st = { A, a, k, Tt, t: 0 };
    const s = 1.2 / Math.max(P.H, P.D); this._s = s; tank.scale.set(P.D * s, P.H * s * 1.15, P.D * s); tank.position.y = 0.3 + P.H * s * 1.15 / 2;
  },
  update(ctx, dt) {
    const P = ctx.P, s = this._s, speed = st.Tt / 12; st.t += dt * speed; if (st.t > st.Tt * 1.1) st.t = 0;
    const sq = Math.max(0, Math.sqrt(P.H) - st.k / 2 * st.t), h = sq * sq, v = P.cd * Math.sqrt(2 * G * h);
    water.scale.set(P.D * s, Math.max(0.001, h * s), P.D * s); water.position.y = 0.3 + h * s / 2;
    const x0 = P.D * s / 2, y0 = 0.33, jp = []; for (let i = 0; i <= 20; i++) { const tt = i / 20 * 0.6; jp.push([x0 + v * tt * s, y0 - 0.5 * G * tt * tt * s, 0]); }
    ctx.setLine(jet, h > 0.002 ? jp.filter(p => p[1] > 0) : []);
    for (let i = 0; i < 60; i++) { const tt = ((ctx.t * 0.8 + i / 60) % 1) * 0.6, y = y0 - 0.5 * G * tt * tt * s; ctx.setPoint(drops, i, x0 + v * tt * s, h > 0.002 && y > 0 ? y : -5, (i % 5 - 2) * 0.005, '#9fd0ff'); }
    ctx.setLabel(lbl, `${(h * 100).toFixed(0)} cm · ${(st.t / 60).toFixed(1)} min`); lbl.position.set(0, 0.3 + P.H * s * 1.15 + 0.3, 0);
    const T1 = st.Tt, hHalf = P.H / 2, tHalf = 2 * (Math.sqrt(P.H) - Math.sqrt(hHalf)) / st.k;
    return { T: T1 / 60, half: tHalf / 60, v0: P.cd * Math.sqrt(2 * G * P.H), Q0: st.a * P.cd * Math.sqrt(2 * G * P.H) * 1000, hnow: h * 100, vol: st.A * P.H * 1000 };
  },
};
