// Boat speed from power balance: η·n·P = k·S·v³, where hull drag area S
// grows with total displaced mass as m^(2/3) (geometric similarity). Calibrated
// so a single sculler at 400 W and 104 kg total runs about 5.1 m/s (≈ 6:32 for
// 2000 m). Bigger crews add power faster than drag, so they go faster.
const CLASSES = [['Single 1x', 1, 14, 0], ['Double 2x', 2, 27, 0], ['Four 4x', 4, 52, 0], ['Eight 8+', 8, 96, 55]];
let boats = [], lbls = [], lanes, st;
function speed(P, n, hull, cox) { const m = n * P.mass + hull + cox, k = (0.75 * 400) / (5.1 ** 3 * (104 ** (2 / 3))); return Math.cbrt(0.75 * n * P.power / (k * m ** (2 / 3))); }

export default {
  id: 'rowing-eight',
  intro: 'Four crews race over 2,000 m: a single, a double, a quad and an eight with cox. Eight rowers have eight times the power but more boat to push through the water, so the eight is only about a quarter faster.',
  params: [
    { key: 'power', label: 'Average power per rower (W)', min: 200, max: 550, step: 5, value: 400, dp: 0 },
    { key: 'mass', label: 'Rower body mass (kg)', min: 55, max: 105, step: 1, value: 90, dp: 0 },
    { key: 'rate', label: 'Stroke rate (strokes per minute)', min: 24, max: 46, step: 1, value: 36, dp: 0 },
  ],
  scenarios: [
    { name: 'Elite men', values: { power: 420, mass: 92, rate: 38 }, desc: 'Elite heavyweight power: the eight finishes in about 5:30.' },
    { name: 'Club crew', values: { power: 260, mass: 78, rate: 30 }, desc: 'Less power: every boat slows, the gaps between classes stay similar.' },
    { name: 'Lightweights', values: { power: 360, mass: 70, rate: 38 }, desc: 'Lighter rowers sit in a smaller-drag boat but bring less power.' },
  ],
  metrics: [
    { key: 'v1', label: 'Single speed', unit: 'm/s', dp: 2 },
    { key: 'v8', label: 'Eight speed', unit: 'm/s', dp: 2 },
    { key: 'gain', label: 'Eight faster than single by', unit: '%', dp: 1 },
    { key: 't8', label: 'Eight 2,000 m time' },
    { key: 't1', label: 'Single 2,000 m time' },
    { key: 'split', label: 'Eight split per 500 m' },
  ],
  chart: { key: 'gain', label: 'Eight vs single speed gain' },
  camera: { pos: [-14, 9, 16], target: [4, 0, 0] },
  sky: ['#6d9fd0', '#cfe2f1'],
  fog: false,
  notes: [
    ['Power balance', 'At steady speed, propulsive power η·P (η ≈ 0.75 for oars) equals drag force × speed. Water drag grows with v², so power needed grows with v³.'],
    ['Scaling', 'Drag also grows with the wetted surface, which scales as displaced mass to the 2/3 power. Eight times the power but about four times the drag area gives (8/4.1)^(1/3) ≈ 1.25: 25% faster.'],
    ['Reality check', 'World-best times are about 6:31 for the men’s single and 5:18 for the men’s eight, a 23% speed difference, close to this model.'],
  ],
  fine: 'A steady-speed model; real boats surge within every stroke and race in varied conditions.',
  setup(ctx) {
    const T = ctx.THREE; const water = ctx.mesh(new T.PlaneGeometry(80, 20), '#2c6fa8', { roughness: 0.25, metalness: 0.2 }); water.rotation.x = -Math.PI / 2; water.position.x = 10;
    lanes = ctx.line([...Array(5)].flatMap((_, i) => [[-20, 0.02, (i - 2) * 2.4], [45, 0.02, (i - 2) * 2.4]]), '#ffffff', ctx.scene, { segments: true, opacity: 0.4 });
    CLASSES.forEach(([name, n], i) => {
      const g = ctx.group(); const L = 2 + n * 1.0; ctx.mesh(new T.CapsuleGeometry(0.22, L, 4, 12), '#f4f6fb', {}, g).rotation.z = Math.PI / 2;
      const rowers = []; for (let r = 0; r < n; r++) { const p = ctx.person(['#d84a4a', '#3a7bff', '#ffd166', '#7cf0c5'][i], g); p.scale.setScalar(0.45); p.position.set(-L / 2 + 0.8 + r * ((L - 1.4) / Math.max(1, n - 1 || 1)) * (n > 1 ? 1 : 0), 0.05, 0); p.rotation.y = -Math.PI / 2; const oar = ctx.mesh(new T.BoxGeometry(0.04, 0.04, 2.6), '#c9ced9', {}, g); oar.position.set(p.position.x, 0.35, 0); rowers.push([p, oar]); }
      boats.push({ g, rowers, z: (i - 1.5) * 2.4 }); lbls.push(ctx.label(name, '#ffffff', 0.5));
    });
  },
  rebuild(ctx) { st = { x: [0, 0, 0, 0], t: 0 }; },
  update(ctx, dt) {
    const P = ctx.P, v = CLASSES.map(([, n, hull, cox]) => speed(P, n, hull, cox)); st.t += dt;
    const fin = 2000 / Math.min(...v); if (st.t * 25 > fin + 40) st.t = 0;
    boats.forEach((b, i) => {
      const dist = Math.min(2000, v[i] * st.t * 25), x = -15 + dist / 2000 * 55; b.g.position.set(x, 0.1, b.z);
      const ph = ctx.t * P.rate / 60 * 2 * Math.PI; b.rowers.forEach(([p, oar]) => { oar.rotation.y = Math.sin(ph) * 0.6; p.rotation.x = Math.sin(ph) * 0.25; });
      ctx.setLabel(lbls[i], CLASSES[i][0] + ' · ' + Math.round(dist) + ' m'); lbls[i].position.set(x, 1.6, b.z);
    });
    const mmss = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
    return { v1: v[0], v8: v[3], gain: (v[3] / v[0] - 1) * 100, t8: mmss(2000 / v[3]), t1: mmss(2000 / v[0]), split: mmss(500 / v[3]) };
  },
};
