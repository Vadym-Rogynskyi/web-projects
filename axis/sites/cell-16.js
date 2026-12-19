// The 16-cell (4D cross-polytope): vertices ±e_i, 8 in all. Every pair of
// vertices is joined by an edge except opposite pairs: C(8,2) − 4 = 24 edges.
// Cells: one tetrahedron per choice of sign on each axis, 2⁴ = 16. Rotated in
// two independent 4D planes (a double rotation) and perspective-projected.
let edgesM, vertsM, cellM, lbl, V, E, CELLS;

export default {
  id: 'cell-16',
  intro: 'The 16-cell is the four-dimensional cousin of the octahedron: eight corners, one at each end of four perpendicular axes. Every corner connects to every other except its opposite. It turns here in two separate 4D planes at once, something no 3D object can do, and its shadow in our space keeps folding through itself.',
  params: [
    { key: 'a', label: 'Rotation speed in the x–w plane', min: 0, max: 1, step: 0.01, value: 0.35, dp: 2 },
    { key: 'b', label: 'Rotation speed in the y–z plane', min: 0, max: 1, step: 0.01, value: 0.2, dp: 2 },
    { key: 'd', label: 'Viewing distance in 4D', min: 1.6, max: 6, step: 0.05, value: 2.6, dp: 2 },
    { key: 'cell', label: 'Highlight one tetrahedral cell (0–15)', min: 0, max: 15, step: 1, value: 0, dp: 0 },
  ],
  scenarios: [
    { name: 'Double rotation', values: { a: 0.35, b: 0.2 }, desc: 'Two independent planes turning at different rates.' },
    { name: 'Isoclinic', values: { a: 0.3, b: 0.3 }, desc: 'Equal speeds: every point moves along a great circle at the same rate.' },
    { name: 'Single plane', values: { a: 0.35, b: 0 }, desc: 'One rotation plane: points in the y–z plane stay fixed.' },
  ],
  metrics: [
    { key: 'V', label: 'Vertices', dp: 0 },
    { key: 'E', label: 'Edges', dp: 0 },
    { key: 'F', label: 'Triangle faces', dp: 0 },
    { key: 'C', label: 'Tetrahedral cells', dp: 0 },
    { key: 'chi', label: 'V − E + F − C', dp: 0 },
    { key: 'w', label: 'Highlighted cell’s mean 4D depth', dp: 3 },
  ],
  chart: { key: 'w', label: 'Cell depth in w' },
  camera: { pos: [0, 1.2, 5.5], target: [0, 0, 0] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Cross-polytope', 'In n dimensions the cross-polytope has 2n vertices at ±1 on each axis. n = 2 is a square (diamond), n = 3 the octahedron, n = 4 the 16-cell.'],
    ['Dual', 'The 16-cell is dual to the tesseract: its 8 vertices sit at the centres of the tesseract’s 8 cubic cells, and its 16 cells match the tesseract’s 16 vertices.'],
    ['Double rotation', 'In 4D a rotation can turn two perpendicular planes independently, with no fixed axis at all. Only the origin stays put.'],
  ],
  setup(ctx) {
    V = []; for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const v = [0, 0, 0, 0]; v[i] = s; V.push(v); }
    E = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (Math.floor(i / 2) !== Math.floor(j / 2)) E.push([i, j]);
    CELLS = []; for (let m = 0; m < 16; m++) CELLS.push([0, 1, 2, 3].map(ax => ax * 2 + ((m >> ax) & 1)));
    edgesM = ctx.line([], '#5ab0ff', ctx.scene, { segments: true }); cellM = ctx.line([], '#ffd166', ctx.scene, { segments: true }); vertsM = ctx.points(8, 0.14); lbl = ctx.label('', '#e9edf5', 0.22); lbl.position.set(0, 2.2, 0);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, ang = { xw: ctx.t * P.a, yz: ctx.t * P.b, xy: 0.3, zw: 0.2 }, R = V.map(v => ctx.rot4(v, ang)), Pp = R.map(v => ctx.proj4(v, P.d).slice(0, 3).map(x => x * 1.2));
    ctx.setLine(edgesM, E.flatMap(([i, j]) => [Pp[i], Pp[j]]));
    const c = CELLS[P.cell]; const cs = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) cs.push(Pp[c[i]], Pp[c[j]]); ctx.setLine(cellM, cs);
    R.forEach((v, i) => ctx.setPoint(vertsM, i, ...Pp[i], ctx.ramp((v[3] + 1) / 2)));
    ctx.setLabel(lbl, 'colour = depth in the 4th dimension');
    return { V: 8, E: E.length, F: 32, C: 16, chi: 8 - E.length + 32 - 16, w: c.reduce((s, i) => s + R[i][3], 0) / 4 };
  },
};
