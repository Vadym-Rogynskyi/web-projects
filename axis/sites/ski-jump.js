// Ski jump flight with drag and lift: a = −g ŷ + (½ρ/m)(−CdA·|v|v + ClA·|v|v⊥),
// where v is velocity relative to the air (headwind adds lift). The landing
// hill is a smooth profile steepening toward ~36°; distance is along the slope.
const RHO = 1.15;
let inrun, hill, path, jumper, lbl, kmarks, jump;
// Hill: steepens to a constant 35° landing slope (tan = 0.7) at 60 m, then flattens into the outrun after 150 m.
const hillY = x => x < 60 ? -3 - 0.1 * x - 0.005 * x * x : x < 150 ? -27 - 0.7 * (x - 60) : -90 - 0.7 * (x - 150) + 0.004 * (x - 150) ** 2;

function fly(P) {
  const m = P.mass, v0 = P.v / 3.6, a0 = -10.5 * Math.PI / 180;
  let p = [0, 0], v = [v0 * Math.cos(a0), v0 * Math.sin(a0) + 2.4], t = 0, maxH = 0; const pts = [[0, 0]];
  while (t < 12) {
    const rv = [v[0] + P.wind, v[1]], s = Math.hypot(...rv), k = 0.5 * RHO / m;
    const ax = -k * P.cd * s * rv[0] + k * P.cl * s * -rv[1], ay = -9.81 - k * P.cd * s * rv[1] + k * P.cl * s * rv[0];
    v[0] += ax * 0.01; v[1] += ay * 0.01; p[0] += v[0] * 0.01; p[1] += v[1] * 0.01; t += 0.01;
    maxH = Math.max(maxH, p[1] - hillY(p[0])); pts.push([...p]);
    if (p[1] <= hillY(p[0]) && t > 0.3) break;
  }
  let d = 0; for (let x = 0; x < p[0]; x += 0.5) d += Math.hypot(0.5, hillY(x + 0.5) - hillY(x));
  return { pts, t, d, maxH, vl: Math.hypot(...v) * 3.6 };
}

export default {
  id: 'ski-jump',
  intro: 'A jumper leaves the table and flies. Speed, the lift and drag of the flight position, and the wind decide how far down the hill they land. A new jump launches every few seconds.',
  params: [
    { key: 'v', label: 'Take-off speed (km/h)', min: 80, max: 100, step: 0.5, value: 91, dp: 1 },
    { key: 'cl', label: 'Lift area ClA (m²)', min: 0.3, max: 0.9, step: 0.005, value: 0.8, dp: 3 },
    { key: 'cd', label: 'Drag area CdA (m²)', min: 0.3, max: 0.9, step: 0.01, value: 0.55, dp: 2 },
    { key: 'wind', label: 'Headwind (+) or tailwind (−), m/s', min: -3, max: 3, step: 0.1, value: 0, dp: 1 },
    { key: 'mass', label: 'Jumper + skis mass (kg)', min: 55, max: 80, step: 0.5, value: 65, dp: 1 },
  ],
  scenarios: [
    { name: 'Clean V-style', values: { cl: 0.81, cd: 0.52, wind: 0 }, desc: 'A wide V gives more lift for little extra drag: close to the 120 m K-point.' },
    { name: 'Upright', values: { cl: 0.45, cd: 0.72, wind: 0 }, desc: 'An upright, draggy position: the jumper drops short.' },
    { name: 'Headwind', values: { cl: 0.81, cd: 0.52, wind: 2.5 }, desc: 'Air coming up the hill adds lift; judges compensate with wind points.' },
  ],
  metrics: [
    { key: 'd', label: 'Distance along the hill', unit: 'm', dp: 1 },
    { key: 't', label: 'Flight time', unit: 's', dp: 2 },
    { key: 'h', label: 'Highest point above the hill', unit: 'm', dp: 2 },
    { key: 'vl', label: 'Landing speed', unit: 'km/h', dp: 1 },
    { key: 'ld', label: 'Lift-to-drag ratio', dp: 2 },
    { key: 'k', label: 'Versus 120 m K-point', unit: 'm', dp: 1 },
  ],
  chart: { key: 'd', label: 'Jump distance' },
  camera: { pos: [60, 0, 70], target: [60, -35, 0] },
  fog: false,
  sky: ['#6a9fd6', '#dfeaf4'],
  notes: [
    ['Forces', 'Drag acts against the motion through the air and lift acts at right angles to it. Both grow with the square of air speed and depend on the jumper’s posture (ClA and CdA).'],
    ['Wind', 'A headwind raises air speed and lift without changing ground speed, which is why the FIS adjusts scores for wind.'],
    ['The hill', 'The landing slope steepens to 35° so the jumper stays close to the ground. Distance is measured along the slope, like a real measuring line.'],
  ],
  fine: 'An idealised two-dimensional flight model with fixed aerodynamic coefficients.',
  setup(ctx) {
    const pts = []; for (let x = -2; x <= 150; x += 1) pts.push([x, hillY(x), 0]);
    hill = ctx.line(pts, '#e9edf5');
    const fill = []; for (let x = 0; x <= 150; x += 2) fill.push([x, hillY(x), -4], [x, hillY(x), 4]); ctx.line(fill, '#3a4864', ctx.scene, { segments: true });
    inrun = ctx.line([[-60, 30, 0], [-20, 6, 0], [0, 0, 0]], '#8fb4ff');
    path = ctx.line([], ctx.acc); jumper = ctx.group(); const body = ctx.person('#ffd166', jumper, '#d84a4a'); body.rotation.z = -Math.PI / 2; body.scale.setScalar(1.6);
    const skiG = new ctx.THREE.BoxGeometry(4.2, 0.08, 0.18); for (const z of [-0.35, 0.35]) { const s2 = ctx.mesh(skiG, '#e9edf5', {}, jumper); s2.position.set(1.2, -0.25, z); s2.rotation.y = z * 0.5; }
    kmarks = [[90, '#8fb4ff'], [120, '#ff5a6e'], [140, '#ffd166']].map(([d, c]) => { let x = 0, s = 0; while (s < d) { s += Math.hypot(0.5, hillY(x + 0.5) - hillY(x)); x += 0.5; } const l = ctx.label(d + ' m', c, 2.2); l.position.set(x, hillY(x) + 2.5, 0); return l; });
    lbl = ctx.label('', '#ffffff', 3);
    for (let x = 10; x < 150; x += 9) for (const z of [-8, 8]) { const tr = ctx.tree(); tr.scale.setScalar(2.2); tr.position.set(x, hillY(x), z); }
  },
  rebuild(ctx) { this._f = fly(ctx.P); },
  update(ctx) {
    const f = this._f, T = f.t + 1.8, k = ctx.clamp((ctx.t % T) / f.t, 0, 1), i = Math.floor(k * (f.pts.length - 1));
    const p = f.pts[i], q = f.pts[Math.min(i + 1, f.pts.length - 1)];
    jumper.position.set(p[0], p[1] + 0.6, 0); jumper.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0] + 1e-6) + 0.2;
    ctx.setLine(path, f.pts.slice(0, i + 1).map(([x, y]) => [x, y + 0.2, 0]));
    ctx.setLabel(lbl, k >= 1 ? f.d.toFixed(1) + ' m' : ''); lbl.position.set(p[0], p[1] + 6, 0); lbl.visible = k >= 1;
    return { d: f.d, t: f.t, h: f.maxH, vl: f.vl, ld: ctx.P.cl / ctx.P.cd, k: f.d - 120 };
  },
};
