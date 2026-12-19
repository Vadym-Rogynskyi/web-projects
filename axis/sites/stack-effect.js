// Stack effect: inside and outside air columns of different density create a
// pressure difference that varies with height: Δp(z) = (ρ_out − ρ_in) g (z − z_n),
// with the neutral plane z_n at mid-height for evenly spread leaks.
// ρ = p/(R T). Air flows in below z_n and out above it in winter.
const G = 9.81;
let tower, arrows = [], bars, plane, lbl, st, parts;

export default {
  id: 'stack-effect',
  intro: 'In winter, warm air inside a tall building is lighter than the cold air outside, so it rises like air in a chimney. Cold air leaks in at the bottom and warm air pushes out at the top. The bars show how hard the air pushes on each floor’s doors and windows.',
  params: [
    { key: 'Hb', label: 'Building height (m)', min: 20, max: 400, step: 5, value: 150, dp: 0 },
    { key: 'Tin', label: 'Inside temperature (°C)', min: 15, max: 26, step: 0.5, value: 21, dp: 1 },
    { key: 'Tout', label: 'Outside temperature (°C)', min: -30, max: 40, step: 1, value: -10, dp: 0 },
  ],
  scenarios: [
    { name: 'Winter tower', values: { Hb: 150, Tin: 21, Tout: -10 }, desc: 'About 100 Pa pushing in at street level: heavy lobby doors.' },
    { name: 'Supertall', values: { Hb: 400, Tin: 21, Tout: -15 }, desc: 'Over 200 Pa at the base: lift doors can whistle and jam.' },
    { name: 'Summer', values: { Hb: 150, Tin: 22, Tout: 35 }, desc: 'Hot outside: the flow reverses, entering at the top and leaving at the bottom.' },
  ],
  metrics: [
    { key: 'base', label: 'Pressure at ground floor', unit: 'Pa', dp: 1 },
    { key: 'top', label: 'Pressure at top floor', unit: 'Pa', dp: 1 },
    { key: 'door', label: 'Force on a 2 m² lobby door', unit: 'N', dp: 0 },
    { key: 'kg', label: 'Same as a weight of', unit: 'kg', dp: 1 },
    { key: 'dir', label: 'Air flow' },
    { key: 'grad', label: 'Pressure change per floor (3.5 m)', unit: 'Pa', dp: 2 },
  ],
  chart: { key: 'base', label: 'Pressure at ground floor' },
  camera: { pos: [90, 60, 140], target: [0, 60, 0] },
  sky: ['#6d8fb5', '#cbd7e4'],
  fog: false,
  notes: [
    ['Density', 'Air density is p/(RT). At −10 °C outdoor air is about 12% denser than 21 °C indoor air, so the inside column weighs less.'],
    ['Neutral plane', 'With leaks spread evenly, the pressures match halfway up. Below that, outside pushes in; above, inside pushes out.'],
    ['Consequences', 'Stack effect drives drafts, hard-to-open doors, noisy elevators and smoke spread in fires. Revolving doors and sealed shafts help.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; const g = ctx.mesh(new T.PlaneGeometry(500, 500), '#7a8a6a'); g.rotation.x = -Math.PI / 2;
    tower = ctx.building(30, 1, 30, ctx.scene, 5); bars = ctx.inst(new T.BoxGeometry(1, 1, 1), 40, '#ffffff');
    plane = ctx.mesh(new T.PlaneGeometry(60, 60), '#ffd166', { transparent: true, opacity: 0.25, side: T.DoubleSide }); plane.rotation.x = -Math.PI / 2;
    parts = ctx.points(200, 1.2); lbl = ctx.label('', '#1b2433', 6);
    for (let i = 0; i < 6; i++) { const bh = 20 + (i * 13) % 40, b = ctx.building(20, bh, 20, ctx.scene, i + 9); b.position.set(-90 + i * 36, bh / 2, -70); }
  },
  rebuild(ctx) { const P = ctx.P; ctx.scene.remove(tower); tower = ctx.building(30, P.Hb, 30, ctx.scene, 5); st = {}; },
  update(ctx) {
    const P = ctx.P, Rg = 287, p0 = 101325, ri = p0 / (Rg * (P.Tin + 273.15)), ro = p0 / (Rg * (P.Tout + 273.15)), zn = P.Hb / 2, dp = z => (ro - ri) * G * (zn - z); // + = pushes inward
    const nF = 40; for (let i = 0; i < nF; i++) { const z = (i + 0.5) / nF * P.Hb, v = dp(z), L = Math.min(60, Math.abs(v) * 0.6); ctx.setInst(bars, i, v > 0 ? 15 + L / 2 : 15 + L / 2, z, 16, L || 0.01, P.Hb / nF * 0.7, 1, new ctx.THREE.Color(v > 0 ? '#5ab0ff' : '#ff8a3d')); }
    bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true; plane.position.y = zn;
    const winter = ro > ri;
    for (let i = 0; i < 200; i++) { const ph = (ctx.t * 0.15 + i / 200) % 1, x = -12 + (i % 24), z = -12 + ((i * 7) % 24), y = winter ? ph * P.Hb : (1 - ph) * P.Hb; ctx.setPoint(parts, i, x, y, z, ctx.ramp(y / P.Hb)); }
    ctx.setLabel(lbl, `neutral plane at ${Math.round(zn)} m`); lbl.position.set(0, zn + 8, 40);
    const base = dp(0), door = Math.abs(base) * 2;
    return { base, top: dp(P.Hb), door, kg: door / G, dir: winter ? 'In at the bottom, out at the top' : ro < ri ? 'In at the top, out at the bottom' : 'None', grad: Math.abs(ro - ri) * G * 3.5 };
  },
};
