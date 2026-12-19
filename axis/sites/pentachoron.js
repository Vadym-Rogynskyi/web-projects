// Regular 4D polytopes with triangular faces: the 5-cell (simplex) and the
// 16-cell (cross-polytope). Vertices are rotated in two 4D planes and
// projected in perspective; edges are drawn as tubes, faces as glass.
const S5 = Math.sqrt(5);
const P5 = [[1, 1, 1, -1 / S5], [1, -1, -1, -1 / S5], [-1, 1, -1, -1 / S5], [-1, -1, 1, -1 / S5], [0, 0, 0, 4 / S5]];
const P16 = []; for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const v = [0, 0, 0, 0]; v[i] = s * 1.6; P16.push(v); }
let edgesM, vertsM, faces, lbl, shape;

function build(which) {
  const V = which ? P16 : P5, E = [], Fc = [];
  const d = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), el = which ? 1.6 * Math.SQRT2 : 2 * Math.SQRT2;
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(d(V[i], V[j]) - el) < 1e-6) E.push([i, j]);
  const adj = (a, b) => E.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) if (adj(i, j) && adj(j, k) && adj(i, k)) Fc.push([i, j, k]);
  const C = which ? 16 : 5;
  return { V, E, F: Fc, C };
}

export default {
  id: 'pentachoron',
  intro: 'The simplest shapes of the fourth dimension, built from triangles. The 5-cell is the 4D version of a tetrahedron; the 16-cell is the 4D version of an octahedron. Both turn through two 4D planes at once.',
  params: [
    { key: 'which', label: '5-cell (0) or 16-cell (1)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
    { key: 'a', label: 'Turn speed x–w', min: 0, max: 1, step: 0.01, value: 0.4, dp: 2 },
    { key: 'b', label: 'Turn speed y–z', min: 0, max: 1, step: 0.01, value: 0.25, dp: 2 },
    { key: 'd', label: 'Projection distance', min: 2.5, max: 8, step: 0.1, value: 4, dp: 1 },
  ],
  scenarios: [
    { name: '5-cell', values: { which: 0, a: 0.4, b: 0.25 }, desc: 'Five tetrahedra meet three at every edge: the 4D simplex.' },
    { name: '16-cell', values: { which: 1, a: 0.4, b: 0.25 }, desc: 'Sixteen tetrahedra; the dual of the tesseract.' },
    { name: 'Close view', values: { which: 0, a: 0.6, b: 0, d: 2.7 }, desc: 'A short projection distance exaggerates the 4D perspective.' },
  ],
  metrics: [
    { key: 'V', label: 'Vertices', dp: 0 },
    { key: 'E', label: 'Edges', dp: 0 },
    { key: 'F', label: 'Triangular faces', dp: 0 },
    { key: 'C', label: 'Tetrahedral cells', dp: 0 },
    { key: 'chi', label: 'V − E + F − C', dp: 0 },
    { key: 'near', label: 'Nearest vertex in w', dp: 3 },
  ],
  chart: { key: 'near', label: 'w of the vertex nearest the viewer' },
  camera: { pos: [0, 2.5, 8], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['Counting', 'The 5-cell has 5 vertices, 10 edges, 10 triangles and 5 tetrahedral cells. The 16-cell has 8, 24, 32 and 16. For both, V − E + F − C = 0, the Euler characteristic of a 3-sphere boundary.'],
    ['Found, not typed', 'The program finds edges as vertex pairs at the shortest distance and faces as triangles of mutually connected vertices, then reports the counts.'],
    ['Projection', 'After rotation each point is scaled by d/(d − w): parts nearer the viewer in 4D look larger, like perspective in a photograph.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    edgesM = ctx.inst(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), 24, '#ffffff');
    vertsM = ctx.inst(new THREE.SphereGeometry(0.09, 16, 12), 8, '#ffffff');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(32 * 9), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(32 * 9), 3));
    faces = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); ctx.scene.add(faces);
    lbl = ctx.label('', '#c9a2ff', 0.55); lbl.position.set(0, 3.4, 0);
  },
  rebuild(ctx) { shape = build(Math.round(ctx.P.which)); },
  update(ctx) {
    const P = ctx.P, ang = { xw: ctx.t * P.a, yz: ctx.t * P.b, zw: ctx.t * 0.07 }, up = new ctx.THREE.Vector3(0, 1, 0);
    const pts = shape.V.map(v => { const r = ctx.rot4(v, ang); return [...ctx.proj4(r, P.d).slice(0, 3), r[3]]; });
    for (let i = 0; i < 24; i++) {
      const e = shape.E[i]; if (!e) { ctx.setInst(edgesM, i, 0, -50, 0, 0, 0, 0); continue; }
      const a = new ctx.THREE.Vector3(...pts[e[0]].slice(0, 3)), b = new ctx.THREE.Vector3(...pts[e[1]].slice(0, 3)), m = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a);
      ctx.setInst(edgesM, i, m.x, m.y, m.z, 1, d.length(), 1, ctx.ramp(0.5 + (pts[e[0]][3] + pts[e[1]][3]) / 4), new ctx.THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
    }
    for (let i = 0; i < 8; i++) { const p = pts[i]; if (p) ctx.setInst(vertsM, i, p[0], p[1], p[2], 1, 1, 1, ctx.ramp(0.5 + p[3] / 2)); else ctx.setInst(vertsM, i, 0, -50, 0, 0, 0, 0); }
    const pa = faces.geometry.attributes.position, ca = faces.geometry.attributes.color;
    for (let f = 0; f < 32; f++) for (let k = 0; k < 3; k++) { const tri = shape.F[f], p = tri ? pts[tri[k]] : [0, -50, 0]; pa.setXYZ(f * 3 + k, p[0], p[1], p[2]); const c = ctx.ramp(f / Math.max(1, shape.F.length)); ca.setXYZ(f * 3 + k, c.r, c.g, c.b); }
    pa.needsUpdate = ca.needsUpdate = true; faces.geometry.computeBoundingSphere();
    ctx.setLabel(lbl, Math.round(P.which) ? '16-cell' : '5-cell (pentachoron)');
    const V = shape.V.length, E = shape.E.length, F = shape.F.length;
    return { V, E, F, C: shape.C, chi: V - E + F - shape.C, near: Math.max(...pts.map(p => p[3])) };
  },
};
