// Dupin cyclide in the standard parametrisation with a > c ≥ 0, b² = a² − c²,
// and μ (μ between c and a gives a ring cyclide):
// D = a − c cos u cos v,
// x = (μ (c − a cos u cos v) + b² cos u) / D,
// y = b sin u (a − μ cos v) / D,
// z = b sin v (c cos u − μ) / D.
// c = 0 gives a torus. All lines of curvature (u = const, v = const) are circles.
let surf, wires, lbl;

export default {
  id: 'dupin-cyclide',
  intro: 'A Dupin cyclide is a torus seen through a curved mirror: invert a torus in a sphere and you get this lopsided ring, thick on one side and thin on the other. Every one of the curves that follow its strongest and weakest bending is a perfect circle, drawn here as the grid.',
  params: [
    { key: 'c', label: 'Lopsidedness c', min: 0, max: 0.9, step: 0.01, value: 0.5, dp: 2 },
    { key: 'mu', label: 'Tube size μ', min: 0.1, max: 0.95, step: 0.01, value: 0.75, dp: 2 },
    { key: 'grid', label: 'Circle grid density', min: 6, max: 36, step: 2, value: 18, dp: 0 },
  ],
  scenarios: [
    { name: 'Ring cyclide', values: { c: 0.5, mu: 0.75 }, desc: 'A lopsided ring: thick on one side, thin on the other.' },
    { name: 'Plain torus', values: { c: 0, mu: 0.4 }, desc: 'With c = 0 the cyclide is an ordinary torus.' },
    { name: 'Nearly pinched', values: { c: 0.85, mu: 0.88 }, desc: 'As μ approaches the limit the thin side pinches to a point.' },
  ],
  metrics: [
    { key: 'thick', label: 'Thickest tube width', dp: 3 },
    { key: 'thin', label: 'Thinnest tube width', dp: 3 },
    { key: 'ratio', label: 'Thick / thin', unit: '×', dp: 2 },
    { key: 'type', label: 'Type' },
    { key: 'circles', label: 'Circles drawn', dp: 0 },
    { key: 'genus', label: 'Holes (genus)', dp: 0 },
  ],
  chart: { key: 'ratio', label: 'Thick-to-thin ratio' },
  camera: { pos: [0, 2.4, 3.6], target: [0, 0, 0] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Inversion', 'Inversion in a sphere maps spheres to spheres and keeps angles, so it maps a torus’s circular curvature lines to circles on the cyclide.'],
    ['Dupin', 'Charles Dupin described these surfaces in 1822: the surfaces whose lines of curvature are all circles.'],
    ['Uses', 'Cyclides blend pipes of different sizes smoothly in computer-aided design, because their cross-sections are always circles.'],
  ],
  setup(ctx) { surf = ctx.param(96, 64, null, ctx.scene, { roughness: 0.3, metalness: 0.15 }); wires = ctx.line([], '#e9edf5', ctx.scene, { segments: true, opacity: 0.5 }); lbl = ctx.label('', '#e9edf5', 0.18); lbl.position.set(0, 1.4, 0); surf.scale.setScalar(0.55); wires.scale.setScalar(0.55); },
  rebuild(ctx) {
    const P = ctx.P, a = 1, c = Math.min(P.c, 0.95), b2 = a * a - c * c, b = Math.sqrt(b2), mu = Math.max(c + 0.01, Math.min(a - 0.01, P.mu)) ;
    const f = (u, v) => { const D = a - c * Math.cos(u) * Math.cos(v); return [(mu * (c - a * Math.cos(u) * Math.cos(v)) + b2 * Math.cos(u)) / D, b * Math.sin(v) * (c * Math.cos(u) - mu) / D, b * Math.sin(u) * (a - mu * Math.cos(v)) / D]; };
    ctx.setParam(surf, (s, t) => { const p = f(s * 2 * Math.PI, t * 2 * Math.PI); return [...p, 0.2 + 0.6 * t]; });
    const seg = []; for (let i = 0; i < P.grid; i++) { const k = i / P.grid * 2 * Math.PI; for (let j = 0; j < 64; j++) { const s0 = j / 64 * 2 * Math.PI, s1 = (j + 1) / 64 * 2 * Math.PI; seg.push(f(k, s0), f(k, s1), f(s0, k), f(s1, k)); } }
    ctx.setLine(wires, seg.map(p => p.map(x => x * 1.004)));
    const width = u => { const p = f(u, 0), q = f(u, Math.PI); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
    this._w = [width(0), width(Math.PI)]; this._n = P.grid * 2; this._mu = mu; this._c = c;
  },
  update(ctx) {
    surf.rotation.y = wires.rotation.y = ctx.t * 0.25; const [w1, w2] = this._w, thick = Math.max(w1, w2), thin = Math.min(w1, w2);
    ctx.setLabel(lbl, 'every grid line is a circle');
    return { thick, thin, ratio: thick / Math.max(1e-6, thin), type: this._c < 0.005 ? 'Torus' : 'Ring cyclide', circles: this._n, genus: 1 };
  },
};
