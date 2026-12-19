// Hyperboloid of one sheet from straight lines: strings join point θ on the
// bottom ring to point θ + φ on the top ring. The surface they sweep is
// x²/a² + z²/a² − y²/c² = 1 with waist radius a = R cos(φ/2) and, for rings
// at ±h, c = h / tan(φ/2). φ = 0 gives a cylinder, φ = 180° a double cone.
const NS = 48;
let rings = [], strings, strings2, surf, lbl, st;

export default {
  id: 'ruled-hyperboloid',
  intro: 'Tie strings between two rings and twist the top ring. The straight strings sweep out a curved waist: a hyperboloid. It is curved in two directions, yet built entirely from straight lines, which is why cooling towers and some steel towers use it — straight beams, strong curved shell.',
  params: [
    { key: 'phi', label: 'Twist of the top ring', min: 0, max: 179, step: 0.5, value: 100, unit: '°', dp: 1 },
    { key: 'h', label: 'Half-height (m)', min: 0.5, max: 3, step: 0.05, value: 1.5, dp: 2 },
    { key: 'R', label: 'Ring radius (m)', min: 0.5, max: 2, step: 0.05, value: 1.2, dp: 2 },
    { key: 'both', label: 'Second family of strings (1 = show)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Cooling tower', values: { phi: 100, h: 1.5, R: 1.2, both: 1 }, desc: 'Two families of straight lines crossing: a strong, cheap shell.' },
    { name: 'No twist', values: { phi: 0 }, desc: 'Untwisted strings make a plain cylinder.' },
    { name: 'Half turn', values: { phi: 179 }, desc: 'At 180° every string passes through the centre: a double cone.' },
  ],
  metrics: [
    { key: 'waist', label: 'Waist radius', unit: 'm', dp: 3 },
    { key: 'ratio', label: 'Waist / ring radius', unit: '%', dp: 1 },
    { key: 'len', label: 'String length', unit: 'm', dp: 3 },
    { key: 'c', label: 'Shape constant c', dp: 3 },
    { key: 'K', label: 'Gaussian curvature at the waist', unit: '1/m²', dp: 3 },
    { key: 'lines', label: 'Straight lines through each point', dp: 0 },
  ],
  chart: { key: 'waist', label: 'Waist radius' },
  camera: { pos: [3.5, 1.5, 4.5], target: [0, 0, 0] },
  sky: ['#16213a', '#070a14'],
  notes: [
    ['Doubly ruled', 'Through every point of a hyperboloid of one sheet pass exactly two straight lines lying in the surface. Only the plane, this surface and the hyperbolic paraboloid have that property.'],
    ['Waist', 'Each string’s closest approach to the axis is at mid-height, at distance R·cos(φ/2). That circle is the waist.'],
    ['Engineering', 'Vladimir Shukhov built the first hyperboloid steel towers in 1896. Concrete cooling towers use the same shape for strength and airflow.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; for (let i = 0; i < 2; i++) rings.push(ctx.mesh(new T.TorusGeometry(1, 0.025, 8, 64), '#c9ced9', { metalness: 0.6 }));
    rings.forEach(r => r.rotation.x = Math.PI / 2); strings = ctx.line([], '#ffd166', ctx.scene, { segments: true }); strings2 = ctx.line([], '#7cf0c5', ctx.scene, { segments: true });
    surf = ctx.param(48, 24, null, ctx.scene, { opacity: 0.25 }); lbl = ctx.label('', '#e9edf5', 0.2);
  },
  rebuild(ctx) {},
  update(ctx) {
    const P = ctx.P, phi = P.phi * Math.PI / 180, spin = ctx.t * 0.2, s1 = [], s2 = [];
    rings[0].scale.set(P.R, P.R, P.R); rings[1].scale.set(P.R, P.R, P.R); rings[0].position.y = -P.h; rings[1].position.y = P.h;
    for (let i = 0; i < NS; i++) { const t = spin + i / NS * 2 * Math.PI; s1.push([P.R * Math.cos(t), -P.h, P.R * Math.sin(t)], [P.R * Math.cos(t + phi), P.h, P.R * Math.sin(t + phi)]); s2.push([P.R * Math.cos(t), -P.h, P.R * Math.sin(t)], [P.R * Math.cos(t - phi), P.h, P.R * Math.sin(t - phi)]); }
    ctx.setLine(strings, s1); ctx.setLine(strings2, P.both ? s2 : []);
    const a = P.R * Math.cos(phi / 2), c = Math.tan(phi / 2) > 1e-6 ? P.h / Math.tan(phi / 2) : Infinity;
    ctx.setParam(surf, (u, v) => { const y = -P.h + 2 * P.h * v, r = Number.isFinite(c) ? a * Math.sqrt(1 + (y / c) ** 2) : P.R, t = u * 2 * Math.PI; return [r * Math.cos(t), y, r * Math.sin(t), 0.2 + 0.6 * v]; });
    ctx.setLabel(lbl, `waist ${a.toFixed(2)} m`); lbl.position.set(0, 0.15, 0);
    const len = Math.sqrt((2 * P.h) ** 2 + (2 * P.R * Math.sin(phi / 2)) ** 2);
    return { waist: a, ratio: a / P.R * 100, len, c: Number.isFinite(c) ? c : '∞', K: Number.isFinite(c) ? -1 / (c * c) : 0, lines: P.phi > 0 ? 2 : 1 };
  },
};
