// The Clifford torus (cos u, sin u, cos v, sin v)/√2 lies on the unit
// 3-sphere and is intrinsically flat (zero Gaussian curvature). Rotating it
// in 4D and projecting stereographically, p ↦ (x, y, z)/(1 − w), produces a
// torus in 3D that rolls and turns itself inside out.
const N = 72;
let geo, mesh, lines, lbl, base;

export default {
  id: 'flat-torus',
  intro: 'This doughnut is really a flat sheet wrapped around a 4D sphere. Turning it through the fourth dimension and projecting it into our space makes it roll endlessly, turning itself inside out.',
  params: [
    { key: 'xw', label: 'Turn speed in the x–w plane', min: 0, max: 1, step: 0.01, value: 0.3, dp: 2 },
    { key: 'yz', label: 'Turn speed in the y–z plane', min: 0, max: 1, step: 0.01, value: 0.15, dp: 2 },
    { key: 'zw', label: 'Turn speed in the z–w plane', min: 0, max: 1, step: 0.01, value: 0, dp: 2 },
    { key: 'proj', label: 'Stereographic (0) or perspective (1)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
    { key: 'grid', label: 'Grid lines per direction', min: 6, max: 36, step: 1, value: 18, dp: 0 },
  ],
  scenarios: [
    { name: 'Rolling', values: { xw: 0.3, yz: 0.15, zw: 0, proj: 0 }, desc: 'A single 4D rotation: the torus rolls through itself.' },
    { name: 'Double rotation', values: { xw: 0.35, yz: 0, zw: 0.35, proj: 0 }, desc: 'Two planes at once (isoclinic): every point moves at the same speed in 4D.' },
    { name: 'Perspective', values: { xw: 0.3, yz: 0.2, zw: 0, proj: 1 }, desc: 'Plain perspective keeps it compact but loses the stereographic symmetry.' },
  ],
  metrics: [
    { key: 'a4', label: 'True area 2π²', dp: 4 },
    { key: 'a3', label: 'Area of the 3D image', dp: 2 },
    { key: 'k', label: 'Gaussian curvature (in 4D)', dp: 0 },
    { key: 'rad', label: 'Distance from 4D centre', dp: 3 },
    { key: 'wmax', label: 'Largest w on the torus', dp: 3 },
    { key: 'ang', label: 'x–w rotation', unit: '°', dp: 0 },
  ],
  chart: { key: 'a3', label: 'Area of the projected torus' },
  camera: { pos: [0, 6, 12], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['Flat', 'Every point is at distance 1 from the 4D origin and the two circles have equal radius 1/√2. The surface can be unrolled into a square without stretching: zero curvature.'],
    ['Stereographic projection', 'Points of the 3-sphere are projected from its “north pole” (w = 1) onto 3D space. Circles stay circles, so the grid lines stay round even as the torus turns inside out.'],
    ['Area', 'The true area is (2π/√2)² = 2π² ≈ 19.74. The projected image grows and shrinks as parts of the torus pass near the projection pole.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    geo = new THREE.BufferGeometry(); const idx = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) ** 2 * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) ** 2 * 3), 3));
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.55, roughness: 0.4, depthWrite: false })); ctx.scene.add(mesh);
    lines = ctx.line([], '#ffffff', ctx.scene, { segments: true, opacity: 0.7 });
    base = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N * Math.PI * 2, v = j / N * Math.PI * 2; base.push([Math.cos(u) / Math.SQRT2, Math.sin(u) / Math.SQRT2, Math.cos(v) / Math.SQRT2, Math.sin(v) / Math.SQRT2]); }
    lbl = ctx.label('Flat in 4D', '#c9a2ff', 0.55); lbl.position.set(0, 4.2, 0);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, ang = { xw: ctx.t * P.xw, yz: ctx.t * P.yz, zw: ctx.t * P.zw };
    const stereo = P.proj < 0.5, pos = geo.attributes.position, col = geo.attributes.color, img = [];
    let wmax = -1, a3 = 0;
    const map = p => { const v = ctx.rot4(p, ang); wmax = Math.max(wmax, v[3]); if (stereo) { const k = 1 / Math.max(0.02, 1 - v[3]); return [v[0] * k * 0.65, v[2] * k * 0.65, v[1] * k * 0.65, v[3]]; } const k = 3 / (3 - v[3]); return [v[0] * k * 2.4, v[2] * k * 2.4, v[1] * k * 2.4, v[3]]; };
    base.forEach((p, k) => { const q = map(p), lim = 6, s = Math.min(1, lim / Math.max(1e-6, Math.hypot(q[0], q[1], q[2]))); img.push([q[0] * s, q[1] * s, q[2] * s]); pos.setXYZ(k, ...img[k]); const c = ctx.ramp(0.5 + q[3] / 2); col.setXYZ(k, c.r, c.g, c.b); });
    pos.needsUpdate = col.needsUpdate = true; geo.computeVertexNormals();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = img[j * (N + 1) + i], b = img[j * (N + 1) + i + 1], c = img[(j + 1) * (N + 1) + i]; const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; a3 += Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]); }
    const g = Math.round(P.grid), seg = [];
    for (let k = 0; k < g; k++) { const ii = Math.round(k / g * N); for (let j = 0; j < N; j++) seg.push(img[j * (N + 1) + ii], img[(j + 1) * (N + 1) + ii]); for (let i = 0; i < N; i++) seg.push(img[ii * (N + 1) + i], img[ii * (N + 1) + i + 1]); }
    ctx.setLine(lines, seg);
    return { a4: 2 * Math.PI ** 2, a3: a3 / (stereo ? 0.4225 : 5.76), k: 0, rad: 1, wmax, ang: (ang.xw * 180 / Math.PI) % 360 };
  },
};
