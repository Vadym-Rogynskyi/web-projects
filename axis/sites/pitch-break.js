// Baseball pitch flight from release to home plate (18.44 m minus ~1.7 m of
// stride). Forces: gravity, drag (Cd ≈ 0.35) and Magnus lift with the
// Sawicki-style lift coefficient. The same pitch without spin is shown dashed.
const M = 0.145, R = 0.0366, A = Math.PI * R * R, RHO = 1.2, DIST = 16.8;
let tubes = [], ghost, ball, zone, lbl, n = 0;

function fly(P, spinOn = true) {
  const v0 = P.mph * 0.447, w = P.rpm * 2 * Math.PI / 60 * (spinOn ? 1 : 0), ax = P.axis * Math.PI / 180;
  // spin axis angle: 0° = pure backspin (rises), 180° = topspin, 90° = sidespin
  const sAxis = [Math.cos(ax), 0, 0], omegaDir = [Math.cos(ax), 0, -0], dir = [Math.sin(ax), Math.cos(ax)];
  let p = [0, 1.8, 0], v = [0, -v0 * Math.sin(P.drop * Math.PI / 180), v0 * Math.cos(P.drop * Math.PI / 180)], t = 0; const pts = [[...p]];
  while (p[2] < DIST && t < 1.5) {
    const sp = Math.hypot(...v), S = R * w / sp, cl = 0.78 * (S < 0.1 ? 1.5 * S : 0.09 + 0.6 * S), k = 0.5 * RHO * A / M;
    const lift = k * cl * sp * sp, drag = k * 0.35 * sp;
    const a = [lift * dir[0] - drag * v[0], -9.81 + lift * dir[1] - drag * v[1], -drag * v[2]];
    for (let i = 0; i < 3; i++) { v[i] += a[i] * 0.002; p[i] += v[i] * 0.002; }
    t += 0.002; if (Math.round(t / 0.002) % 5 === 0) pts.push([...p]);
  }
  pts.push([...p]); return { pts, t, x: p[0], y: p[1], vEnd: Math.hypot(...v) };
}

export default {
  id: 'pitch-break',
  intro: 'A pitch is thrown every three seconds from the mound to the plate. The bright path is the real pitch with spin; the faint one is the same throw with no spin. The gap between them is the break.',
  params: [
    { key: 'mph', label: 'Release speed (mph)', min: 65, max: 102, step: 0.5, value: 94, dp: 1 },
    { key: 'rpm', label: 'Spin rate (rpm)', min: 0, max: 3200, step: 25, value: 2300, dp: 0 },
    { key: 'axis', label: 'Spin direction (0° back, 90° side, 180° top)', min: 0, max: 180, step: 1, value: 0, unit: '°', dp: 0 },
    { key: 'drop', label: 'Release angle down', min: -3, max: 6, step: 0.1, value: 1.2, unit: '°', dp: 1 },
  ],
  scenarios: [
    { name: 'Four-seam', values: { mph: 95, rpm: 2350, axis: 0, drop: 1.6 }, desc: 'Backspin lift fights gravity: it seems to “rise” against expectation.' },
    { name: 'Curveball', values: { mph: 78, rpm: 2600, axis: 165, drop: -2 }, desc: 'Topspin adds to gravity: a big downward break.' },
    { name: 'Slider', values: { mph: 86, rpm: 2400, axis: 95, drop: 0.6 }, desc: 'Mostly sidespin: the ball slides sideways late.' },
  ],
  metrics: [
    { key: 't', label: 'Time to plate', unit: 's', dp: 3 },
    { key: 'vb', label: 'Vertical break vs no spin', unit: 'cm', dp: 1 },
    { key: 'hb', label: 'Horizontal break', unit: 'cm', dp: 1 },
    { key: 'plate', label: 'Speed at the plate', unit: 'mph', dp: 1 },
    { key: 'h', label: 'Height crossing plate', unit: 'm', dp: 2 },
    { key: 'strike', label: 'In the zone' },
  ],
  chart: { key: 'vb', label: 'Vertical break' },
  camera: { pos: [-19, 3, 8.4], target: [0, 1.2, 8.4] },
  notes: [
    ['Magnus lift', 'A spinning ball is pushed sideways to its motion by the air it drags around. The lift coefficient follows the Sawicki form (1.5S below S = 0.1, then 0.09 + 0.6S, with S = rω/v), scaled by 0.78 so a 95 mph, 2,350 rpm four-seamer shows about 40 cm of induced vertical break, in line with Statcast averages.'],
    ['Break', 'Break is measured against the same pitch thrown with no spin, so it shows only what spin adds. Gravity alone drops a 94 mph pitch about a metre on its way to the plate.'],
    ['Time', 'A 95 mph fastball reaches the plate in roughly 0.4 s, about the time a batter needs just to swing.'],
  ],
  fine: 'Simplified physics with constant drag; real pitches also depend on seam orientation.',
  setup(ctx) {
    const { THREE } = ctx;
    const g = ctx.mesh(new THREE.PlaneGeometry(14, 26), '#5a3f2a'); g.rotation.x = -Math.PI / 2; g.position.z = 9;
    for (let i = 0; i < 6; i++) tubes.push(ctx.line([], ctx.acc, ctx.scene, { opacity: 1 - i * 0.15 }));
    ghost = ctx.line([], '#8d97ab', ctx.scene, { opacity: 0.5 });
    ball = ctx.ball(0.06, '#ffffff');
    zone = ctx.line([[-0.22, 0.5, DIST], [0.22, 0.5, DIST], [0.22, 1.05, DIST], [-0.22, 1.05, DIST], [-0.22, 0.5, DIST]], '#ffffff');
    ctx.mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.25, 32), '#6b4a31').position.set(0, 0.12, 0);
    lbl = ctx.label('', '#ffffff', 0.35); lbl.position.set(0, 1.55, DIST);
    const pitcher = ctx.person('#e9edf5', ctx.scene, '#e9edf5'); pitcher.position.set(-0.3, 0.25, -0.6);
    const batter = ctx.person('#1b3a78', ctx.scene, '#e9edf5'); batter.position.set(-0.75, 0, DIST + 0.2); batter.rotation.y = Math.PI / 2;
    const catcher = ctx.person('#2a3142', ctx.scene); catcher.position.set(0, -0.45, DIST + 1.2); catcher.rotation.y = Math.PI;
  },
  rebuild(ctx) { this._f = fly(ctx.P); this._g = fly(ctx.P, false); },
  update(ctx) {
    const f = this._f, g = this._g, T = 3;
    const k = ctx.clamp(((ctx.t % T) - 0.3) / f.t, 0, 1), i = Math.floor(k * (f.pts.length - 1));
    ball.position.set(...f.pts[i]); ctx.setLine(tubes[0], f.pts.slice(0, i + 1)); ctx.setLine(ghost, g.pts);
    if (ctx.t % T < 0.05 && ctx.t - (this._last || -9) > 1) { this._last = ctx.t; for (let j = 5; j > 0; j--) ctx.setLine(tubes[j], (this._hist?.[j - 1]) || []); this._hist = [f.pts, ...(this._hist || [])].slice(0, 5); }
    const inZone = Math.abs(f.x) < 0.25 && f.y > 0.46 && f.y < 1.1;
    ctx.setLabel(lbl, k >= 1 ? (inZone ? 'Strike zone' : 'Ball') : ''); lbl.visible = k >= 1;
    return { t: f.t, vb: (f.y - g.y) * 100, hb: (f.x - g.x) * 100, plate: f.vEnd / 0.447, h: f.y, strike: inZone ? 'Yes' : 'No' };
  },
};
