// Cavendish torsion balance (1798). Small spheres m on a beam of length L
// (arm L/2) are pulled by large spheres M at centre distance r. Torque
// τ = 2 · G M m / r² · (L/2) is balanced by the fibre: κ θ = τ, with
// κ = 2π² m L² / T² (from the free period T, two masses at L/2). So
// G = 2π² L r² θ / (M T²). The beam swings and settles at θ.
const G = 6.674e-11;
let beam, small = [], big = [], fiber, mirror, ray, lbl, st;

export default {
  id: 'cavendish-balance',
  intro: 'Henry Cavendish weighed the Earth in a shed. Two small lead balls on a beam hang from a thin fibre; two big lead balls nearby pull them sideways with a force smaller than the weight of a grain of sand. The beam turns a tiny angle, and from it comes G.',
  params: [
    { key: 'M', label: 'Large sphere mass (kg)', min: 10, max: 300, step: 1, value: 158, dp: 0 },
    { key: 'm', label: 'Small sphere mass (kg)', min: 0.05, max: 2, step: 0.01, value: 0.73, dp: 2 },
    { key: 'L', label: 'Beam length (m)', min: 0.2, max: 2, step: 0.01, value: 1.86, dp: 2 },
    { key: 'r', label: 'Centre distance (m)', min: 0.1, max: 0.5, step: 0.005, value: 0.23, dp: 3 },
    { key: 'T', label: 'Free swing period (minutes)', min: 1, max: 20, step: 0.1, value: 7, dp: 1 },
  ],
  scenarios: [
    { name: 'Cavendish 1798', values: { M: 158, m: 0.73, L: 1.86, r: 0.23, T: 7 }, desc: 'His values: 158 kg lead spheres, a 6-foot beam, a 7-minute swing.' },
    { name: 'Classroom kit', values: { M: 1.5, m: 0.015, L: 0.1, r: 0.046, T: 8 }, desc: 'A tabletop kit with 1.5 kg balls deflects by only a fraction of a degree.' },
    { name: 'Stiffer fibre', values: { M: 158, m: 0.73, L: 1.86, r: 0.23, T: 2 }, desc: 'A stiffer fibre swings faster and twists 12 times less.' },
  ],
  metrics: [
    { key: 'F', label: 'Pull on each small ball', unit: 'µN', dp: 3 },
    { key: 'th', label: 'Twist angle', unit: '°', dp: 4 },
    { key: 'spot', label: 'Light spot shift at 5 m', unit: 'mm', dp: 2 },
    { key: 'Gm', label: 'G worked out', unit: '×10⁻¹¹', dp: 3 },
    { key: 'earth', label: 'Earth mass from G', unit: '×10²⁴ kg', dp: 2 },
    { key: 'sand', label: 'Force vs a 1 mg sand grain’s weight', unit: '×', dp: 2 },
  ],
  chart: { key: 'now', label: 'Beam angle' },
  camera: { pos: [0, 2.8, 3], target: [0, 0, 0] },
  sky: ['#1c1a24', '#0b0a10'],
  notes: [
    ['The force', 'Newton’s law F = GMm/r². For 158 kg and 0.73 kg at 23 cm it is about 0.15 µN — roughly the weight of 15 µg.'],
    ['Reading the twist', 'The fibre’s stiffness comes from the swing period: κ = 2π²mL²/T². Balancing torques gives G = 2π²Lr²θ/(MT²).'],
    ['Weighing the Earth', 'With G known, the Earth’s mass follows from g = GM_E/R²: about 5.97×10²⁴ kg. Cavendish reported Earth’s density as 5.48 g/cm³; today’s is 5.51.'],
  ],
  fine: 'The pull of each big ball on the far small ball is ignored, as in the simple textbook analysis.',
  setup(ctx) {
    const T = ctx.THREE; fiber = ctx.line([[0, 0, 0], [0, 2, 0]], '#e9edf5'); beam = ctx.group();
    ctx.mesh(new T.CylinderGeometry(0.01, 0.01, 1, 8), '#c9ced9', {}, beam).rotation.z = Math.PI / 2; this._beamRod = beam.children[0];
    for (const s of [-1, 1]) small.push(ctx.ball(0.05, '#9aa3b2', beam)), big.push(ctx.ball(0.14, '#6b7280', ctx.scene, { metalness: 0.5 }));
    mirror = ctx.box(0.06, 0.06, 0.005, '#9fd0ff', beam); mirror.position.y = 0.05;
    ray = ctx.line([], '#ff5a6e'); const scale = ctx.box(0.02, 0.4, 1.2, '#e9edf5'); scale.position.set(-1.8, 0.05, 0);
    lbl = ctx.label('', '#ffffff', 0.12); lbl.position.set(0, 0.6, 0);
    const box = ctx.mesh(new T.BoxGeometry(2.6, 0.5, 0.7), '#c8a878', { transparent: true, opacity: 0.08, side: T.BackSide }); box.position.y = 0;
  },
  rebuild(ctx) {
    const P = ctx.P, Ts = P.T * 60, kappa = 2 * Math.PI ** 2 * P.m * P.L ** 2 / Ts ** 2, F = G * P.M * P.m / P.r ** 2, tau = 2 * F * P.L / 2, th = tau / kappa;
    st = { F, th, kappa, Ts }; const half = 0.9, sc = half / (P.L / 2);
    this._beamRod.scale.y = 1.8; small[0].position.set(-half, 0, 0); small[1].position.set(half, 0, 0); this._sc = sc;
    const ang = Math.asin(Math.min(0.9, P.r * sc / half)) ; // place big spheres beside small ones, offset sideways
    big[0].position.set(-half, 0, P.r * sc * 0.9); big[1].position.set(half, 0, -P.r * sc * 0.9);
  },
  update(ctx) {
    const P = ctx.P, tt = (ctx.t * 60) % (st.Ts * 6), now = st.th * (1 - Math.exp(-tt / (st.Ts * 1.2)) * Math.cos(2 * Math.PI * tt / st.Ts));
    beam.rotation.y = -now * 400; // twist exaggerated ×400 so it is visible
    const d = 5, spot = Math.tan(2 * now) * d;
    ctx.setLine(ray, [[-1.8, 0.05, 0.4], [0, 0.05, 0], [-1.8, 0.05, -Math.tan(2 * now * 400) * 1.8]]);
    ctx.setLabel(lbl, `twist ${(now * 180 / Math.PI).toFixed(4)}° (shown ×400)`);
    const Gm = 2 * Math.PI ** 2 * P.L * P.r ** 2 * st.th / (P.M * st.Ts ** 2);
    return { F: st.F * 1e6, th: st.th * 180 / Math.PI, spot: Math.tan(2 * st.th) * d * 1000, Gm: Gm * 1e11, earth: 9.81 * 6.371e6 ** 2 / Gm / 1e24, sand: st.F / (1e-6 * 9.81), now: now * 180 / Math.PI };
  },
};
