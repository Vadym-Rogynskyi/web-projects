// A 3×3 matrix M maps the unit cube to a parallelepiped spanned by its
// columns. Its signed volume is det M. The autopilot morphs between matrices;
// when det < 0 the box is mirrored (orientation flips) and turns red.
let box, edges, axes, lbl, st;
const MATS = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  [[1.5, 0.6, 0], [0, 1, 0.4], [0, 0, 0.8]],
  [[1, 0.8, 0.3], [0.2, 1, 0.9], [0.1, 0.3, 1]],
  [[1, 1, 0], [0, 1, 1], [1, 2, 1]],      // singular: det 0
  [[1, 0, 0], [0, 1, 0], [0, 0, -1]],     // reflection
  [[0.6, -0.8, 0], [0.8, 0.6, 0], [0, 0, 1.6]],
];
const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

export default {
  id: 'determinant-box',
  intro: 'A matrix is a machine that moves space. Feed it the unit cube and its three columns tell you where the cube’s edges go. The volume of the box that comes out is the determinant. When the box collapses flat the determinant is zero; when it turns inside out the determinant goes negative.',
  params: [
    { key: 'a', label: 'Shear x by y', min: -1.5, max: 1.5, step: 0.01, value: 0.5, dp: 2 },
    { key: 'b', label: 'Stretch z', min: -2, max: 2, step: 0.01, value: 1.2, dp: 2 },
    { key: 'c', label: 'Rotate in x–y (°)', min: -180, max: 180, step: 1, value: 20, dp: 0 },
    { key: 'auto', label: 'Autopilot tours famous matrices (1)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Matrix tour', values: { auto: 1 }, desc: 'Identity, shear, general, singular, mirror, rotation-and-stretch.' },
    { name: 'Flip it', values: { auto: 0, a: 0.3, b: -1, c: 0 }, desc: 'A negative stretch mirrors the box: determinant below zero.' },
    { name: 'Squash flat', values: { auto: 0, a: 0.8, b: 0, c: 30 }, desc: 'Zero stretch in z: the box has no volume and the matrix has no inverse.' },
  ],
  metrics: [
    { key: 'det', label: 'Determinant (signed volume)', dp: 3 },
    { key: 'orient', label: 'Orientation' },
    { key: 'inv', label: 'Invertible?' },
    { key: 'm00', label: 'Column 1', dp: 2 },
    { key: 'm01', label: 'Column 2', dp: 2 },
    { key: 'm02', label: 'Column 3', dp: 2 },
  ],
  chart: { key: 'det', label: 'Determinant' },
  camera: { pos: [3.5, 2.8, 4.2], target: [0.6, 0.6, 0.6] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Columns', 'M times (1,0,0) is the first column, and so on. The cube’s three edges from the origin land on the three columns; the rest follows by linearity.'],
    ['Volume', 'The parallelepiped spanned by the columns has volume |det M|. A matrix with det 2 doubles every volume it touches.'],
    ['Sign', 'A negative determinant means the right-hand rule now gives a left hand: space has been reflected.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; box = ctx.mesh(new T.BoxGeometry(1, 1, 1), '#5ab0ff', { transparent: true, opacity: 0.45, side: T.DoubleSide }); box.matrixAutoUpdate = false;
    edges = ctx.line([], '#e9edf5', ctx.scene, { segments: true }); axes = ctx.line([], '#ffd166', ctx.scene, { segments: true }); ctx.floor(8, 16); lbl = ctx.label('', '#ffffff', 0.25);
    ctx.line([[0, 0, 0], [1, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 1, 1], [0, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0], [0, 0, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1], [0, 1, 0], [0, 1, 1]], '#3a4258', ctx.scene, { segments: true });
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P; let M;
    if (P.auto) { const k = ctx.t / 3, i = Math.floor(k) % MATS.length, j = (i + 1) % MATS.length, f = Math.min(1, (k % 1) * 1.6), e = f * f * (3 - 2 * f); M = MATS[i].map((r, a) => r.map((x, b) => x + (MATS[j][a][b] - x) * e)); }
    else { const c = P.c * Math.PI / 180; M = [[Math.cos(c), -Math.sin(c) + P.a, 0], [Math.sin(c), Math.cos(c), 0], [0, 0, P.b]]; }
    const m4 = new ctx.THREE.Matrix4().set(M[0][0], M[0][1], M[0][2], 0, M[1][0], M[1][1], M[1][2], 0, M[2][0], M[2][1], M[2][2], 0, 0, 0, 0, 1).multiply(new ctx.THREE.Matrix4().makeTranslation(0.5, 0.5, 0.5));
    box.matrix.copy(m4); const d = det(M); box.material.color.set(d < -1e-3 ? '#ff5a6e' : Math.abs(d) < 1e-3 ? '#8d97ab' : '#5ab0ff');
    const ap = p => [M[0][0] * p[0] + M[0][1] * p[1] + M[0][2] * p[2], M[1][0] * p[0] + M[1][1] * p[1] + M[1][2] * p[2], M[2][0] * p[0] + M[2][1] * p[1] + M[2][2] * p[2]];
    const E = [[0, 0, 0], [1, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 1, 1], [0, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0], [0, 0, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1], [0, 1, 0], [0, 1, 1]].map(ap);
    ctx.setLine(edges, E); ctx.setLine(axes, [[0, 0, 0], ap([1, 0, 0]), [0, 0, 0], ap([0, 1, 0]), [0, 0, 0], ap([0, 0, 1])]);
    ctx.setLabel(lbl, `det = ${d.toFixed(2)}`); lbl.position.set(...ap([0.5, 1.4, 0.5]));
    const col = j => `(${M[0][j].toFixed(2)}, ${M[1][j].toFixed(2)}, ${M[2][j].toFixed(2)})`;
    return { det: d, orient: d < -1e-3 ? 'Flipped' : Math.abs(d) < 1e-3 ? 'Flattened' : 'Kept', inv: Math.abs(d) < 1e-3 ? 'No' : 'Yes', m00: col(0), m01: col(1), m02: col(2) };
  },
};
