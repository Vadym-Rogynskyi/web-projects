// Cornering speed: v_max = sqrt(μ·g·r) on a flat curve. With banking θ and
// downforce (k·v², a share of weight at speed) the limit becomes
// v² = g·r·(sinθ + μcosθ)/(cosθ − μsinθ) at zero downforce, solved here by
// iteration when downforce adds grip. A car laps the curve at the limit.
let car, road, lbl, kerbs = [], trees = [], st;

function vmax(P) {
  // v² = A / (1 − A·df/2500): downforce df×weight at 50 m/s grows with v²
  const th = P.bank * Math.PI / 180, g = 9.81, den = Math.cos(th) - P.mu * Math.sin(th);
  const A = den <= 0.05 ? g * P.r * 20 : g * P.r * (Math.sin(th) + P.mu * Math.cos(th)) / den;
  return Math.min(110, Math.sqrt(A / Math.max(0.15, 1 - A * P.df / 2500)));
}

export default {
  id: 'corner-speed',
  intro: 'How fast can a car take a corner? Tyre grip, the radius, banking and aerodynamic downforce set the limit. The car laps a curve right at that speed; the glow under it shows how much of the grip it is using.',
  params: [
    { key: 'r', label: 'Corner radius (m)', min: 15, max: 300, step: 1, value: 80, dp: 0 },
    { key: 'mu', label: 'Tyre grip μ', min: 0.3, max: 1.8, step: 0.01, value: 1.0, dp: 2 },
    { key: 'bank', label: 'Banking angle', min: 0, max: 35, step: 0.5, value: 0, unit: '°', dp: 1 },
    { key: 'df', label: 'Downforce at 180 km/h (× weight)', min: 0, max: 1.6, step: 0.05, value: 0, dp: 2 },
  ],
  scenarios: [
    { name: 'Road car', values: { r: 80, mu: 1.0, bank: 0, df: 0 }, desc: 'Street tyres on a flat 80 m bend: about 100 km/h.' },
    { name: 'Wet road', values: { r: 80, mu: 0.55, bank: 0, df: 0 }, desc: 'Rain roughly halves grip: the safe speed falls by about a quarter.' },
    { name: 'Formula car', values: { r: 80, mu: 1.5, bank: 0, df: 1.2 }, desc: 'Slick tyres plus downforce: close to double the road car.' },
  ],
  metrics: [
    { key: 'kmh', label: 'Maximum cornering speed', unit: 'km/h', dp: 0 },
    { key: 'mph', label: 'In mph', unit: 'mph', dp: 0 },
    { key: 'g', label: 'Lateral acceleration', unit: 'g', dp: 2 },
    { key: 'flat', label: 'Flat, no downforce', unit: 'km/h', dp: 0 },
    { key: 'gain', label: 'Gain from banking and downforce', unit: '%', dp: 0 },
    { key: 't', label: 'Time for a half circle', unit: 's', dp: 1 },
  ],
  chart: { key: 'kmh', label: 'Max cornering speed' },
  camera: { pos: [0, 60, 110], target: [0, 0, 10] },
  sky: ['#6fa3d6', '#d5e6f3'],
  fog: false,
  notes: [
    ['Grip circle', 'A tyre can push sideways with at most μ times the load on it. Turning at speed v around radius r needs v²/r of sideways acceleration, so v_max = √(μgr).'],
    ['Banking', 'Tilting the road makes part of the normal force point toward the centre, so the car needs less tyre grip. Daytona’s 31° banking lets stock cars run flat out around its turns.'],
    ['Downforce', 'Wings push the car down harder the faster it goes, raising the tyre load and the grip. Formula 1 cars can make more than their own weight in downforce at high speed.'],
  ],
  fine: 'Point-mass model; real cars also shift load between tyres.',
  setup(ctx) {
    const T = ctx.THREE; const g = ctx.mesh(new T.PlaneGeometry(500, 500), '#4c7d43'); g.rotation.x = -Math.PI / 2; g.position.y = -0.05;
    road = ctx.group(); car = ctx.car('#d84a4a'); lbl = ctx.label('', '#1b2433', 4);
    this._glow = ctx.mesh(new T.CircleGeometry(3, 32), '#ffd166', { transparent: true, opacity: 0.6, emissive: '#ffd166' }); this._glow.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 14; i++) { const t = ctx.tree(); t.scale.setScalar(4); trees.push(t); }
  },
  rebuild(ctx) {
    const T = ctx.THREE, P = ctx.P; ctx.clear(road);
    const th = P.bank * Math.PI / 180, ring = new T.RingGeometry(P.r - 6, P.r + 6, 96, 1, 0, Math.PI * 2);
    const m = ctx.mesh(ring, '#3a3f4a', { side: T.DoubleSide }, road); m.rotation.x = -Math.PI / 2; m.position.y = 0.02;
    ctx.line([...Array(97)].map((_, i) => { const a = i / 96 * Math.PI * 2; return [Math.cos(a) * P.r, 0.05, Math.sin(a) * P.r]; }), '#ffffff', road, { opacity: 0.6 });
    const s = Math.max(1, P.r / 80); car.scale.setScalar(s * 4); this._sc = s;
    trees.forEach((t, i) => { const a = i / 14 * Math.PI * 2 + 0.2, rr = P.r + 20 + (i % 3) * 8; t.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); });
    st = { a: 0, v: vmax(P), th };
  },
  update(ctx, dt) {
    const P = ctx.P, v = st.v; st.a += v / P.r * dt * 0.6;
    const x = Math.cos(st.a) * P.r, z = Math.sin(st.a) * P.r; car.position.set(x, 0, z); car.rotation.set(0, -st.a, 0); car.rotateZ(-st.th * 0.5);
    this._glow.position.set(x, 0.06, z); this._glow.scale.setScalar(this._sc * 2.5);
    ctx.setLabel(lbl, Math.round(v * 3.6) + ' km/h'); lbl.position.set(x, 8 * this._sc, z);
    const flat = Math.sqrt(P.mu * 9.81 * P.r);
    return { kmh: v * 3.6, mph: v * 2.23694, g: v * v / P.r / 9.81, flat: flat * 3.6, gain: (v / flat - 1) * 100, t: Math.PI * P.r / v };
  },
};
