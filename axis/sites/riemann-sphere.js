// Stereographic projection of the complex plane onto the unit sphere resting
// on it: z = x + iy ↦ (2x, 2y, |z|² − 1)/(|z|² + 1) (here with the sphere's
// south pole at the origin). Circles and lines map to circles; ∞ maps to the
// north pole. The map w = f(z) (Möbius transform) moves a grid on the plane
// and on the sphere together.
let plane, sphere, grid, gridS, pt, ray, lbl, st;

function toSphere(x, y) { const r2 = x * x + y * y, d = r2 + 1; return [2 * x / d, (r2 - 1) / d + 1, 2 * y / d]; } // sphere centred (0,1,0), radius 1
function mob(z, a, t) { // rotation of the sphere: w = (z cos t − sin t)/(z sin t + cos t)  (z complex)
  const [x, y] = z, c = Math.cos(t), s = Math.sin(t), nr = [x * c - s, y * c], dr = [x * s + c, y * s], d = dr[0] ** 2 + dr[1] ** 2;
  const w = [(nr[0] * dr[0] + nr[1] * dr[1]) / d, (nr[1] * dr[0] - nr[0] * dr[1]) / d]; return [w[0] * Math.cos(a) - w[1] * Math.sin(a), w[0] * Math.sin(a) + w[1] * Math.cos(a)];
}

export default {
  id: 'riemann-sphere',
  intro: 'Every point of the flat complex plane is joined by a straight line to the top of a sphere resting on it; where the line crosses the sphere is that point’s image. The whole infinite plane wraps onto the sphere, and the one point left over at the top is infinity. Grid lines become circles.',
  params: [
    { key: 'turn', label: 'Tumble the sphere (Möbius map)', min: 0, max: 1, step: 0.01, value: 0.35, dp: 2 },
    { key: 'twist', label: 'Rotate the plane', min: 0, max: 1, step: 0.01, value: 0, dp: 2 },
    { key: 'grid', label: 'Grid size on the plane', min: 1, max: 6, step: 0.5, value: 3, dp: 1 },
  ],
  scenarios: [
    { name: 'Projection', values: { turn: 0, twist: 0 }, desc: 'The flat grid wrapped onto the sphere; far-away points crowd toward the top.' },
    { name: 'Tumbled', values: { turn: 0.35, twist: 0 }, desc: 'Rolling the sphere is a Möbius transformation of the plane: lines become circles.' },
    { name: 'Infinity in view', values: { turn: 0.5, twist: 0.2 }, desc: 'Half a turn sends infinity down to the plane’s origin and 0 to infinity: w = −1/z.' },
  ],
  metrics: [
    { key: 'zx', label: 'Probe point z (real part)', dp: 3 },
    { key: 'zy', label: 'Probe point z (imaginary part)', dp: 3 },
    { key: 'wx', label: 'Image f(z) (real part)', dp: 3 },
    { key: 'wy', label: 'Image f(z) (imaginary part)', dp: 3 },
    { key: 'lat', label: 'Latitude on the sphere', unit: '°', dp: 1 },
    { key: 'r', label: '|z|', dp: 3 },
  ],
  chart: { key: 'lat', label: 'Probe latitude' },
  camera: { pos: [3.5, 3, 4.5], target: [0, 0.8, 0] },
  sky: ['#121a30', '#05070d'],
  notes: [
    ['Stereographic projection', 'A line from the north pole through the sphere meets the plane exactly once, so plane and sphere-minus-pole match point for point. The pole itself stands for ∞.'],
    ['Circles stay circles', 'The projection keeps angles and sends circles and lines on the plane to circles on the sphere; a line is just a circle through ∞.'],
    ['Möbius maps', 'Rigid rotations of the sphere correspond to maps w = (az + b)/(cz + d) of the plane. Every Möbius map is a combination of such moves and scalings.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; plane = ctx.mesh(new T.PlaneGeometry(10, 10), '#1a2340', { transparent: true, opacity: 0.6, side: T.DoubleSide }); plane.rotation.x = -Math.PI / 2;
    sphere = ctx.mesh(new T.SphereGeometry(0.995, 48, 24), '#2a3a66', { transparent: true, opacity: 0.35 }); sphere.position.y = 1;
    grid = ctx.line([], '#7cf0c5', ctx.scene, { segments: true, opacity: 0.8 }); gridS = ctx.line([], '#ffd166', ctx.scene, { segments: true });
    pt = ctx.ball(0.05, '#ff5a6e'); this._pw = ctx.ball(0.05, '#ff5a6e'); ray = ctx.line([], '#ff5a6e', ctx.scene, { opacity: 0.7 });
    const np = ctx.ball(0.05, '#ffffff'); np.position.set(0, 2, 0); lbl = ctx.label('∞', '#ffffff', 0.25); lbl.position.set(0, 2.25, 0);
  },
  rebuild(ctx) {
    const P = ctx.P, a = P.twist * 2 * Math.PI, t = P.turn * Math.PI / 2, G = P.grid, segP = [], segS = [];
    for (let k = -G; k <= G; k += 0.5) for (const dir of [0, 1]) { let prevS = null, prevP = null; for (let i = 0; i <= 160; i++) { const s = -G + i / 160 * 2 * G, z = dir ? [k, s] : [s, k], w = mob(z, a, t), S = toSphere(w[0], w[1]), Pp = [z[0], 0.002, z[1]];
      if (prevS && Math.hypot(S[0] - prevS[0], S[1] - prevS[1], S[2] - prevS[2]) < 0.4) segS.push(prevS, S); if (prevP) segP.push(prevP, Pp); prevS = S; prevP = Pp; } }
    ctx.setLine(grid, segP); ctx.setLine(gridS, segS); st = { a, t };
  },
  update(ctx) {
    const P = ctx.P, th = ctx.t * 0.4, z = [P.grid * 0.8 * Math.cos(th), P.grid * 0.5 * Math.sin(1.3 * th)], w = mob(z, st.a, st.t), S = toSphere(w[0], w[1]);
    pt.position.set(w[0], 0.02, w[1]); this._pw.position.set(...S); ctx.setLine(ray, [[0, 2, 0], [w[0], 0.02, w[1]]]);
    return { zx: z[0], zy: z[1], wx: w[0], wy: w[1], lat: Math.asin(Math.max(-1, Math.min(1, S[1] - 1))) * 180 / Math.PI, r: Math.hypot(z[0], z[1]) };
  },
};
