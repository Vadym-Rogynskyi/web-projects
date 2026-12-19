// The m,n-duoprism is the product of an m-gon and an n-gon in 4D:
// vertices (cos 2πi/m, sin 2πi/m, cos 2πj/n, sin 2πj/n). It has mn vertices,
// 2mn edges, mn squares + m n-gons + n m-gons as faces, and m + n prism cells.
let edgesM, vertsM, lbl, base, E;

export default {
  id: 'duoprism',
  intro: 'Multiply a polygon by another polygon in four dimensions and you get a duoprism: a ring of prisms that closes back on itself. Change the two polygons and watch it turn.',
  params: [
    { key: 'm', label: 'First polygon sides m', min: 3, max: 12, step: 1, value: 6, dp: 0 },
    { key: 'n', label: 'Second polygon sides n', min: 3, max: 12, step: 1, value: 4, dp: 0 },
    { key: 'a', label: 'Turn speed x–w', min: 0, max: 1, step: 0.01, value: 0.3, dp: 2 },
    { key: 'b', label: 'Turn speed y–z', min: 0, max: 1, step: 0.01, value: 0.18, dp: 2 },
    { key: 'd', label: 'Projection distance', min: 2.2, max: 8, step: 0.1, value: 3.2, dp: 1 },
  ],
  scenarios: [
    { name: '6 × 4', values: { m: 6, n: 4 }, desc: 'Six square prisms and four hexagonal prisms.' },
    { name: '3 × 3', values: { m: 3, n: 3 }, desc: 'The smallest duoprism: nine vertices, six triangular prisms.' },
    { name: '12 × 12', values: { m: 12, n: 12 }, desc: 'Many sides: it approaches the duocylinder, the product of two circles.' },
  ],
  metrics: [
    { key: 'V', label: 'Vertices mn', dp: 0 },
    { key: 'E', label: 'Edges 2mn', dp: 0 },
    { key: 'F', label: 'Faces mn + m + n', dp: 0 },
    { key: 'C', label: 'Prism cells m + n', dp: 0 },
    { key: 'chi', label: 'V − E + F − C', dp: 0 },
    { key: 'ratio', label: 'Edge length ratio', dp: 3 },
  ],
  chart: { key: 'ratio', label: 'Edge length ratio between the two rings' },
  camera: { pos: [0, 3, 8], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['Product shapes', 'A square is a segment times a segment; a prism is a polygon times a segment. A duoprism is a polygon times a polygon, which needs four dimensions.'],
    ['Cells', 'Its 3D cells are m n-gonal prisms and n m-gonal prisms. Each ring of prisms closes up on itself, like beads on a necklace.'],
    ['Edge lengths', 'Edges in the first ring have length 2 sin(π/m); in the second, 2 sin(π/n). When m = n all edges are equal and the shape is uniform.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    edgesM = ctx.inst(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), 288, '#ffffff');
    vertsM = ctx.inst(new THREE.SphereGeometry(0.06, 12, 8), 144, '#ffffff');
    lbl = ctx.label('', '#c9a2ff', 0.55); lbl.position.set(0, 3.2, 0);
  },
  rebuild(ctx) {
    const m = Math.round(ctx.P.m), n = Math.round(ctx.P.n); base = []; E = [];
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) base.push([Math.cos(2 * Math.PI * i / m), Math.sin(2 * Math.PI * i / m), Math.cos(2 * Math.PI * j / n), Math.sin(2 * Math.PI * j / n)]);
    const id = (i, j) => ((i + m) % m) * n + (j + n) % n;
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { E.push([id(i, j), id(i + 1, j), 0]); E.push([id(i, j), id(i, j + 1), 1]); }
    this._mn = [m, n];
  },
  update(ctx) {
    const P = ctx.P, ang = { xw: ctx.t * P.a, yz: ctx.t * P.b, xy: ctx.t * 0.05 }, up = new ctx.THREE.Vector3(0, 1, 0);
    const pts = base.map(v => { const r = ctx.rot4(v, ang); return [...ctx.proj4(r, P.d).slice(0, 3), r[3]]; });
    for (let k = 0; k < 288; k++) {
      const e = E[k]; if (!e) { ctx.setInst(edgesM, k, 0, -50, 0, 0, 0, 0); continue; }
      const a = new ctx.THREE.Vector3(...pts[e[0]].slice(0, 3)), b = new ctx.THREE.Vector3(...pts[e[1]].slice(0, 3)), mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a);
      ctx.setInst(edgesM, k, mid.x, mid.y, mid.z, 1, d.length(), 1, e[2] ? '#ff8fb1' : '#8fb4ff', new ctx.THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
    }
    for (let k = 0; k < 144; k++) { const p = pts[k]; if (p) ctx.setInst(vertsM, k, p[0], p[1], p[2], 1, 1, 1, ctx.ramp(0.5 + p[3] / 2)); else ctx.setInst(vertsM, k, 0, -50, 0, 0, 0, 0); }
    const [m, n] = this._mn; ctx.setLabel(lbl, `${m},${n}-duoprism`);
    const V = m * n, Ed = 2 * m * n, F = m * n + m + n, C = m + n;
    return { V, E: Ed, F, C, chi: V - Ed + F - C, ratio: Math.sin(Math.PI / m) / Math.sin(Math.PI / n) };
  },
};
