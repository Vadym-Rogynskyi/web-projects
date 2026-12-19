// A Klein bottle embedded in 4D without self-intersection:
// x = (R + r cos v) cos u, y = (R + r cos v) sin u, z = r sin v cos(u/2), w = r sin v sin(u/2).
// It is rotated in 4D and projected to 3D in perspective along w. In 3D the
// projection must pass through itself; in 4D it never does.
const NU = 96, NV = 32;
let mesh, wire, lbls = [], geo, base;

function build(P) {
  base = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const u = i / NU * Math.PI * 2, v = j / NV * Math.PI * 2;
    base.push([(P.R + P.r * Math.cos(v)) * Math.cos(u), (P.R + P.r * Math.cos(v)) * Math.sin(u), P.r * Math.sin(v) * Math.cos(u / 2), P.r * Math.sin(v) * Math.sin(u / 2)]);
  }
}
const area = (pts, d) => { let a = 0; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const k = j * (NU + 1) + i, p = pts[k], q = pts[k + 1], s = pts[k + NU + 1]; const e1 = q.map((x, n) => x - p[n]).slice(0, d), e2 = s.map((x, n) => x - p[n]).slice(0, d); const g11 = e1.reduce((t, x) => t + x * x, 0), g22 = e2.reduce((t, x) => t + x * x, 0), g12 = e1.reduce((t, x, n) => t + x * e2[n], 0); a += Math.sqrt(Math.max(0, g11 * g22 - g12 * g12)); } return a; };

export default {
  id: 'klein-bottle',
  intro: 'A Klein bottle: a closed surface with only one side and no inside. In three dimensions it has to pass through itself, but in four it does not. Here it turns through the fourth dimension; colour shows the hidden w coordinate.',
  params: [
    { key: 'R', label: 'Main radius R', min: 1.5, max: 4, step: 0.05, value: 2.6, dp: 2 },
    { key: 'r', label: 'Tube radius r', min: 0.4, max: 1.4, step: 0.05, value: 0.9, dp: 2 },
    { key: 'xw', label: 'Turn speed in the x–w plane', min: 0, max: 1, step: 0.01, value: 0.35, dp: 2 },
    { key: 'zw', label: 'Turn speed in the z–w plane', min: 0, max: 1, step: 0.01, value: 0.2, dp: 2 },
    { key: 'd', label: 'Projection distance', min: 3, max: 10, step: 0.1, value: 5, dp: 1 },
  ],
  scenarios: [
    { name: 'Classic', values: { R: 2.6, r: 0.9, xw: 0.35, zw: 0.2 }, desc: 'A steady rotation through the fourth dimension.' },
    { name: 'Fat tube', values: { R: 2, r: 1.3, xw: 0.25, zw: 0.4 }, desc: 'A thick tube makes the apparent self-crossing large.' },
    { name: 'Thin ring', values: { R: 3.6, r: 0.5, xw: 0.5, zw: 0.1 }, desc: 'A thin tube shows the half-twist in w along the ring.' },
  ],
  metrics: [
    { key: 'a4', label: 'True surface area (in 4D)', dp: 2 },
    { key: 'a3', label: 'Area of the 3D shadow', dp: 2 },
    { key: 'sides', label: 'Number of sides' },
    { key: 'chi', label: 'Euler characteristic', dp: 0 },
    { key: 'wr', label: 'Range of w', dp: 2 },
    { key: 'ang', label: 'x–w rotation', unit: '°', dp: 0 },
  ],
  chart: { key: 'a3', label: 'Area of the projected shadow' },
  camera: { pos: [0, 6, 11], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['One side', 'Walk along the surface and you come back on the “other side” without crossing an edge. A Klein bottle is the closed-surface cousin of the Möbius strip.'],
    ['Why 4D', 'The extra coordinate w = r·sin v·sin(u/2) lets the tube pass “around” itself instead of through. Only the 3D shadow intersects.'],
    ['Measured', 'The true area is computed from the 4D coordinates and stays constant; the shadow’s area changes as the bottle turns. The Euler characteristic is V − E + F = 0.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    geo = new THREE.BufferGeometry();
    const idx = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3));
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.82, roughness: 0.45 }));
    ctx.scene.add(mesh); wire = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.06 })); ctx.scene.add(wire);
    lbls = [ctx.label('One side · no inside', '#c9a2ff', 0.55)]; lbls[0].position.set(0, 4.4, 0);
  },
  rebuild(ctx) { build(ctx.P); this._a4 = area(base, 4); },
  update(ctx) {
    const P = ctx.P, ang = { xw: ctx.t * P.xw, zw: ctx.t * P.zw, xy: ctx.t * 0.1 };
    const pos = geo.attributes.position, col = geo.attributes.color, pr = []; let wmin = 1e9, wmax = -1e9;
    base.forEach((p, k) => {
      const v = ctx.rot4(p, ang), q = ctx.proj4(v, P.d + P.r + 0.5); pr.push(q);
      pos.setXYZ(k, q[0], q[2], q[1]); wmin = Math.min(wmin, v[3]); wmax = Math.max(wmax, v[3]);
      const c = ctx.ramp(0.5 + v[3] / (2 * (P.R + P.r))); col.setXYZ(k, c.r, c.g, c.b);
    });
    pos.needsUpdate = col.needsUpdate = true; geo.computeVertexNormals();
    if (Math.floor(ctx.t * 4) !== this._wt) { this._wt = Math.floor(ctx.t * 4); wire.geometry.dispose(); wire.geometry = new ctx.THREE.WireframeGeometry(geo); }
    return { a4: this._a4, a3: area(pr, 3), sides: 'One', chi: 0, wr: wmax - wmin, ang: (ang.xw * 180 / Math.PI) % 360 };
  },
};
