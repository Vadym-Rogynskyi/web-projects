// Rotating cycling paceline. Power = aero + rolling resistance:
// P = ½ρ·CdA·f(pos)·v³ + Crr·m·g·v, where f(pos) is the drag share at each
// position (1.0 at the front, then lower behind). Riders rotate through.
const RHO = 1.2, G = 9.81, MAXR = 8;
const SHARE = [1, 0.64, 0.55, 0.52, 0.5, 0.5, 0.5, 0.5]; // illustrative drafting fractions
let riders = [], lbls = [], track, order, phase = 0, pullT = 0, energy;

export default {
  id: 'draft-line',
  intro: 'A team rides in a line around a velodrome. The rider in front does most of the work; the rest sit in the slipstream. Every few seconds the leader swings off and drops to the back. Colour shows each rider’s power.',
  params: [
    { key: 'n', label: 'Riders in the line', min: 1, max: MAXR, step: 1, value: 4, dp: 0 },
    { key: 'kmh', label: 'Speed (km/h)', min: 30, max: 65, step: 0.5, value: 55, dp: 1 },
    { key: 'cda', label: 'Rider drag area CdA (m²)', min: 0.18, max: 0.4, step: 0.005, value: 0.23, dp: 3 },
    { key: 'pull', label: 'Time on the front (s)', min: 5, max: 60, step: 1, value: 15, dp: 0 },
    { key: 'mass', label: 'Rider + bike mass (kg)', min: 60, max: 100, step: 0.5, value: 80, dp: 1 },
  ],
  scenarios: [
    { name: 'Team pursuit', values: { n: 4, kmh: 60, cda: 0.21, pull: 12 }, desc: 'Four riders at 60 km/h: everyone takes short, hard turns.' },
    { name: 'Solo', values: { n: 1, kmh: 50, cda: 0.23, pull: 60 }, desc: 'Alone, a rider pays the full aerodynamic cost all the time.' },
    { name: 'Long line', values: { n: 8, kmh: 50, cda: 0.3, pull: 20 }, desc: 'Eight riders in road position: the front is hard, the back is easy.' },
  ],
  metrics: [
    { key: 'lead', label: 'Power on the front', unit: 'W', dp: 0 },
    { key: 'back', label: 'Power sitting in', unit: 'W', dp: 0 },
    { key: 'avg', label: 'Average power per rider', unit: 'W', dp: 0 },
    { key: 'solo', label: 'Solo power at this speed', unit: 'W', dp: 0 },
    { key: 'save', label: 'Average saving vs solo', unit: '%', dp: 1 },
    { key: 'aero', label: 'Aero share of front power', unit: '%', dp: 1 },
  ],
  chart: { key: 'lead', label: 'Power on the front' },
  camera: { pos: [0, 19, 27], target: [0, 0, 0] },
  notes: [
    ['Power', 'Aero power = ½ρ × CdA × v³ and grows with the cube of speed. Rolling power = Crr × m × g × v with Crr = 0.003 on a track.'],
    ['Drafting', 'Riders behind feel a fraction of the leader’s drag: about 64% in second place and around 50–55% further back here. These shares are illustrative; wind tunnel studies vary.'],
    ['Rotation', 'Sharing turns on the front spreads the hardest effort. Average power = (front + positions behind) ÷ riders.'],
  ],
  fine: 'Illustrative drafting fractions; measured values depend on spacing, rider size and position.',
  setup(ctx) {
    const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2; pts.push([Math.cos(a) * 14, 0.02, Math.sin(a) * 8]); }
    track = ctx.line(pts, '#3a4864');
    const inner = pts.map(([x, y, z]) => [x * 0.8, y, z * 0.75]); ctx.line(inner, '#2a3248');
    const wheel = new ctx.THREE.TorusGeometry(0.34, 0.04, 8, 24);
    for (let i = 0; i < MAXR; i++) {
      const g = ctx.group(), m = ctx.person('#ffffff', g, '#1b2433'); m.rotation.x = 0.75; m.position.set(0, 0.15, -0.35); g.userData.m = m;
      for (const z of [-0.55, 0.55]) { const w = ctx.mesh(wheel, '#c9ced9', {}, g); w.rotation.y = Math.PI / 2; w.position.set(0, 0.34, z); }
      ctx.mesh(new ctx.THREE.BoxGeometry(0.05, 0.05, 1.1), '#8d97ab', {}, g).position.set(0, 0.62, 0);
      riders.push(g); lbls.push(ctx.label('', '#e9edf5', 0.55));
    }
    order = [...Array(MAXR).keys()];
  },
  rebuild() {},
  update(ctx, dt) {
    const P = ctx.P, n = Math.round(P.n), v = P.kmh / 3.6;
    const aero = 0.5 * RHO * P.cda * v ** 3, roll = 0.003 * P.mass * G * v, pw = s => aero * s + roll;
    phase += dt * v / 70; pullT += dt;
    if (pullT > P.pull && n > 1) { pullT = 0; const live = order.filter(i => i < n); const lead = live.shift(); live.push(lead); order = [...live, ...order.filter(i => i >= n)]; }
    const live = order.filter(i => i < n);
    for (let i = 0; i < MAXR; i++) {
      const pos = live.indexOf(i), r = riders[i];
      if (pos < 0) { r.visible = false; lbls[i].visible = false; continue; }
      r.visible = lbls[i].visible = true;
      const a = phase * Math.PI * 2 - pos * 0.16, x = Math.cos(a) * 14.6, z = Math.sin(a) * 8.6;
      r.position.set(x, 0, z); r.rotation.set(0, Math.atan2(-Math.sin(a) * 14.6, Math.cos(a) * 8.6), 0);
      const p = pw(SHARE[pos]); r.userData.m.material.color.copy(ctx.ramp(p / pw(1)));
      ctx.setLabel(lbls[i], Math.round(p) + ' W'); lbls[i].position.set(x * 1.12, 2.2, z * 1.12);
    }
    const avg = live.reduce((s, _, k) => s + pw(SHARE[k]), 0) / n;
    return { lead: pw(1), back: n > 1 ? pw(SHARE[n - 1]) : pw(1), avg, solo: pw(1), save: (1 - avg / pw(1)) * 100, aero: aero / pw(1) * 100 };
  },
};
