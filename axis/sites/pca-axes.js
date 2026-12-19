// Principal component analysis on a 3D cloud. The sample covariance matrix
// is decomposed with power iteration and deflation; each principal axis is
// drawn with length 2·√(eigenvalue). The cloud slowly rotates in space.
const N = 700;
let pts, arrows = [], lbls = [], ell, rand, Z;
const COL = ['#ffd166', '#7cf0c5', '#ff8fb1'];

function eig(S) {
  let M = S.map(r => [...r]); const vals = [], vecs = [];
  for (let k = 0; k < 3; k++) {
    let v = [1, 0.7, 0.4];
    for (let i = 0; i < 80; i++) { const w = M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]); const n = Math.hypot(...w) || 1; v = w.map(x => x / n); }
    const lam = v.reduce((a, x, i) => a + x * M[i].reduce((s, y, j) => s + y * v[j], 0), 0);
    vals.push(Math.max(lam, 0)); vecs.push(v);
    M = M.map((r, i) => r.map((x, j) => x - lam * v[i] * v[j]));
  }
  return { vals, vecs };
}

export default {
  id: 'pca-axes',
  intro: 'A cloud of 700 correlated points, slowly turning. The three arrows are its principal components: the directions of most, middle and least spread, found from the covariance matrix in your browser.',
  params: [
    { key: 'a', label: 'Spread along main direction', min: 0.5, max: 5, step: 0.05, value: 3.5, dp: 2 },
    { key: 'b', label: 'Spread along second direction', min: 0.2, max: 4, step: 0.05, value: 1.5, dp: 2 },
    { key: 'c', label: 'Spread along third direction', min: 0.05, max: 3, step: 0.05, value: 0.4, dp: 2 },
    { key: 'spin', label: 'Rotation speed', min: 0, max: 1, step: 0.01, value: 0.25, dp: 2 },
  ],
  scenarios: [
    { name: 'Cigar', values: { a: 4, b: 0.8, c: 0.6 }, desc: 'One direction dominates: PC1 explains most of the variance.' },
    { name: 'Pancake', values: { a: 3.5, b: 3.2, c: 0.3 }, desc: 'Data lives near a plane: two components are enough.' },
    { name: 'Ball', values: { a: 2, b: 1.9, c: 1.8 }, desc: 'No preferred direction: dimension reduction loses a lot.' },
  ],
  metrics: [
    { key: 'p1', label: 'PC1 variance share', unit: '%', dp: 1 },
    { key: 'p2', label: 'PC2 variance share', unit: '%', dp: 1 },
    { key: 'p3', label: 'PC3 variance share', unit: '%', dp: 1 },
    { key: 'two', label: 'Kept by 2 components', unit: '%', dp: 1 },
    { key: 'tot', label: 'Total variance', dp: 2 },
    { key: 'ang', label: 'PC1 tilt from vertical', unit: '°', dp: 1 },
  ],
  chart: { key: 'ang', label: 'PC1 direction as the cloud turns' },
  camera: { pos: [11, 8, 12], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['Covariance', 'The 3 × 3 covariance matrix holds the variance of each coordinate and how pairs move together. It is recomputed from the points every frame.'],
    ['Power iteration', 'Multiplying any vector by the matrix again and again turns it toward the direction of largest variance. Removing that component (deflation) reveals the next one.'],
    ['Why it matters', 'Keeping the first components compresses data with the least loss of variance. The variance shares tell you how many components you need.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    pts = ctx.points(N, 0.13);
    for (let i = 0; i < 3; i++) { const m = ctx.mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 10), COL[i]); arrows.push(m); lbls.push(ctx.label('PC' + (i + 1), COL[i], 0.5)); }
    ell = ctx.mesh(new THREE.SphereGeometry(1, 28, 18), '#8fb4ff', { wireframe: true, transparent: true, opacity: 0.18 });
    rand = ctx.rng(17); Z = Array.from({ length: N }, () => [rand.normal(), rand.normal(), rand.normal()]);
  },
  rebuild() {},
  update(ctx, dt) {
    const P = ctx.P, t = ctx.t * P.spin;
    const e1 = new ctx.THREE.Euler(t * 0.7, t, t * 0.4), q = new ctx.THREE.Quaternion().setFromEuler(e1), v = new ctx.THREE.Vector3();
    const X = Z.map(z => v.set(z[0] * P.a, z[1] * P.b, z[2] * P.c).applyQuaternion(q).toArray());
    const m = [0, 1, 2].map(d => X.reduce((a, x) => a + x[d], 0) / N);
    const S = [0, 1, 2].map(i => [0, 1, 2].map(j => X.reduce((a, x) => a + (x[i] - m[i]) * (x[j] - m[j]), 0) / (N - 1)));
    X.forEach((x, i) => ctx.setPoint(pts, i, ...x, ctx.ramp(0.5 + x[1] / 8)));
    const { vals, vecs } = eig(S), tot = vals.reduce((a, b) => a + b, 0);
    vecs.forEach((u, i) => {
      const L = 2 * Math.sqrt(vals[i]) * 2, dir = new ctx.THREE.Vector3(...u);
      arrows[i].scale.set(1, L, 1); arrows[i].quaternion.setFromUnitVectors(new ctx.THREE.Vector3(0, 1, 0), dir);
      lbls[i].position.copy(dir.clone().multiplyScalar(L / 2 + 0.6));
    });
    ell.quaternion.copy(q); ell.scale.set(P.a * 2, P.b * 2, P.c * 2);
    const ang = Math.acos(Math.abs(vecs[0][1])) * 180 / Math.PI;
    return { p1: vals[0] / tot * 100, p2: vals[1] / tot * 100, p3: vals[2] / tot * 100, two: (vals[0] + vals[1]) / tot * 100, tot, ang };
  },
};
