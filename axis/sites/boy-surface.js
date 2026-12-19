// Boy's surface via the Bryant–Kusner parametrisation: for w in the unit disc,
// g1 = −3/2 Im[w(1−w⁴)/D], g2 = −3/2 Re[w(1+w⁴)/D], g3 = Im[(1+w⁶)/D] − 1/2,
// D = w⁶ + √5 w³ − 1, and (x, y, z) = (g1, g2, g3)/(g1² + g2² + g3²).
// The disc's boundary circle is glued antipodally: a one-sided surface with
// a triple point and threefold symmetry. The morph shrinks a hole at the pole.
let surf, wire, lbl;

function cmul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
function cdiv(a, b) { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
function boy(r, t) {
  const w = [r * Math.cos(t), r * Math.sin(t)], w2 = cmul(w, w), w3 = cmul(w2, w), w4 = cmul(w2, w2), w6 = cmul(w3, w3);
  const D = [w6[0] + Math.sqrt(5) * w3[0] - 1, w6[1] + Math.sqrt(5) * w3[1]];
  const a = cdiv(cmul(w, [1 - w4[0], -w4[1]]), D), b = cdiv(cmul(w, [1 + w4[0], w4[1]]), D), c = cdiv([1 + w6[0], w6[1]], D);
  const g1 = -1.5 * a[1], g2 = -1.5 * b[0], g3 = c[1] - 0.5, s = g1 * g1 + g2 * g2 + g3 * g3;
  return [g1 / s, g3 / s, g2 / s];
}

export default {
  id: 'boy-surface',
  intro: 'Boy’s surface is the projective plane — a surface with only one side and no edge — squeezed into ordinary 3D space. It has to pass through itself, but it does so as gently as possible: along three curves that meet at a single triple point. The colours run around the surface so you can follow it through the crossing.',
  params: [
    { key: 'open', label: 'Cut a disc out to see inside', min: 0, max: 0.9, step: 0.01, value: 0, dp: 2 },
    { key: 'spin', label: 'Turning speed', min: 0, max: 1, step: 0.01, value: 0.3, dp: 2 },
    { key: 'wire', label: 'Show the parameter grid', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Whole surface', values: { open: 0, wire: 1 }, desc: 'The closed surface with its threefold symmetry.' },
    { name: 'Opened up', values: { open: 0.6, wire: 1 }, desc: 'Remove a disc and the inside, a Möbius band, shows.' },
    { name: 'Just the band', values: { open: 0.85, wire: 0 }, desc: 'Almost all of the cap removed: a Möbius band remains.' },
  ],
  metrics: [
    { key: 'chi', label: 'Euler characteristic', dp: 0 },
    { key: 'sides', label: 'Sides', dp: 0 },
    { key: 'tp', label: 'Triple points', dp: 0 },
    { key: 'sym', label: 'Rotational symmetry', dp: 0 },
    { key: 'shown', label: 'Share of the surface shown', unit: '%', dp: 0 },
    { key: 'year', label: 'Found by Werner Boy in', dp: 0 },
  ],
  chart: { key: 'shown', label: 'Surface shown' },
  camera: { pos: [0, 1.2, 4], target: [0, 0.2, 0] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Projective plane', 'Take a disc and glue every point of its rim to the opposite point. The result is the real projective plane: closed, one-sided, with Euler characteristic 1.'],
    ['Immersion', 'It cannot sit in 3D without crossing itself. Werner Boy found this smooth immersion in 1901 as a student of David Hilbert, who had suspected none existed.'],
    ['This picture', 'The Bryant–Kusner formula gives the surface as a minimal-energy shape. The centre of the disc is at the top; its rim wraps the lower part.'],
  ],
  setup(ctx) { surf = ctx.param(60, 180, null, ctx.scene, { roughness: 0.35 }); wire = ctx.param(20, 60, null, ctx.scene, { wire: true, opacity: 0.25 }); lbl = ctx.label('', '#e9edf5', 0.18); lbl.position.set(0, 1.9, 0); surf.scale.setScalar(0.62); wire.scale.setScalar(0.625); },
  rebuild(ctx) {
    const P = ctx.P, r0 = P.open * 0.98, f = (u, v) => { const r = r0 + (1 - r0) * u, t = v * 2 * Math.PI, p = boy(Math.min(r, 0.9999), t); return [p[0], p[1], p[2], (v * 3) % 1 * 0.8 + 0.1 * u]; };
    ctx.setParam(surf, f); ctx.setParam(wire, f); wire.visible = !!P.wire;
  },
  update(ctx) {
    const P = ctx.P; surf.rotation.y = wire.rotation.y = ctx.t * P.spin; ctx.setLabel(lbl, P.open > 0.5 ? 'a Möbius band inside' : 'one side, no edge');
    return { chi: 1, sides: 1, tp: 1, sym: 3, shown: (1 - P.open * P.open) * 100, year: 1901 };
  },
};
