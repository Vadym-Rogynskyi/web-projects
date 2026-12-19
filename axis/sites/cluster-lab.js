// k-means (Lloyd's algorithm) on 3D data drawn from several Gaussian blobs.
// One iteration per beat: assign each point to its nearest centroid, then
// move each centroid to the mean of its points. New data every round.
const N = 600, KMAX = 8;
const COLS = ['#7cf0c5', '#8fb4ff', '#ff8fb1', '#ffd166', '#c9a2ff', '#ff8c5a', '#5ad1ff', '#e6ff5c'];
let pts, cents, trails = [], rand, X, A, C, hist, it, moved, conv, acc = 0, hold = 0, round = 0;

function data(P) {
  rand = rand || ((s => s)(null));
  const r = rand, k = Math.round(P.truek), mus = [];
  for (let i = 0; i < k; i++) mus.push([r() * 10 - 5, r() * 6 + 1, r() * 10 - 5]);
  X = Array.from({ length: N }, (_, i) => { const m = mus[i % k]; return [m[0] + r.normal() * P.spread, m[1] + r.normal() * P.spread * 0.7, m[2] + r.normal() * P.spread]; });
}
function init(P) {
  const k = Math.round(P.k); C = []; // k-means++ seeding
  C.push([...X[Math.floor(rand() * N)]]);
  while (C.length < k) {
    const d = X.map(x => Math.min(...C.map(c => (x[0] - c[0]) ** 2 + (x[1] - c[1]) ** 2 + (x[2] - c[2]) ** 2)));
    let u = rand() * d.reduce((a, b) => a + b, 0), j = 0; while (u > d[j] && j < N - 1) { u -= d[j]; j++; } C.push([...X[j]]);
  }
  A = new Array(N).fill(-1); hist = C.map(c => [[...c]]); it = 0; conv = false;
}
function step() {
  moved = 0;
  for (let i = 0; i < N; i++) {
    let b = 0, bd = 1e9; C.forEach((c, j) => { const d = (X[i][0] - c[0]) ** 2 + (X[i][1] - c[1]) ** 2 + (X[i][2] - c[2]) ** 2; if (d < bd) { bd = d; b = j; } });
    if (A[i] !== b) { moved++; A[i] = b; }
  }
  C = C.map((c, j) => { const m = X.filter((_, i) => A[i] === j); return m.length ? [0, 1, 2].map(d => m.reduce((a, x) => a + x[d], 0) / m.length) : c; });
  C.forEach((c, j) => hist[j].push([...c])); it++; if (!moved) conv = true;
}

export default {
  id: 'cluster-lab',
  intro: 'Six hundred points from hidden groups. Coloured spheres are k-means centroids: each beat every point joins its nearest centroid and each centroid moves to the middle of its group. Trails show the path.',
  params: [
    { key: 'k', label: 'Clusters k-means looks for', min: 2, max: KMAX, step: 1, value: 4, dp: 0 },
    { key: 'truek', label: 'True groups in the data', min: 2, max: KMAX, step: 1, value: 4, dp: 0 },
    { key: 'spread', label: 'Group spread', min: 0.3, max: 2.5, step: 0.05, value: 0.9, dp: 2 },
  ],
  scenarios: [
    { name: 'Right k', values: { k: 4, truek: 4, spread: 0.8 }, desc: 'k matches the data: clean clusters and fast convergence.' },
    { name: 'Too few', values: { k: 2, truek: 5, spread: 0.8 }, desc: 'k is too small, so distinct groups are merged.' },
    { name: 'Overlap', values: { k: 4, truek: 4, spread: 2 }, desc: 'Heavy overlap: boundaries are arbitrary and error stays high.' },
  ],
  metrics: [
    { key: 'it', label: 'Iteration', dp: 0 },
    { key: 'wcss', label: 'Within-cluster sum of squares', dp: 0 },
    { key: 'expl', label: 'Variance explained', unit: '%', dp: 1 },
    { key: 'moved', label: 'Points reassigned last step', dp: 0 },
    { key: 'conv', label: 'Status' },
    { key: 'round', label: 'Data sets clustered', dp: 0 },
  ],
  chart: { key: 'wcss', label: 'Within-cluster error' },
  camera: { pos: [14, 11, 14], target: [0, 3, 0] },
  notes: [
    ['Lloyd’s algorithm', 'Assign each point to the nearest centroid, then move each centroid to the mean of its points. Repeat until no point changes cluster. Each step can only lower the error.'],
    ['Seeding', 'Centroids start with k-means++: each new seed is picked with probability proportional to its squared distance from the seeds already chosen.'],
    ['Choosing k', 'Variance explained = 1 − WCSS ÷ total sum of squares. Adding clusters always raises it; the elbow where gains flatten is a common guide.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    pts = ctx.points(N, 0.16); cents = ctx.inst(new THREE.SphereGeometry(0.35, 20, 14), KMAX, '#ffffff');
    for (let i = 0; i < KMAX; i++) trails.push(ctx.line([], COLS[i]));
    ctx.floor(24, 24);
  },
  rebuild(ctx) { rand = ctx.rng(20 + round); data(ctx.P); init(ctx.P); hold = 0; },
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    if (acc > 0.8) { acc = 0; if (!conv) step(); else if ((hold += 1) > 4) { round++; rand = ctx.rng(20 + round); data(P); init(P); hold = 0; } }
    for (let i = 0; i < N; i++) ctx.setPoint(pts, i, X[i][0], X[i][1], X[i][2], A[i] < 0 ? '#5b6477' : COLS[A[i]]);
    for (let j = 0; j < KMAX; j++) {
      if (j < C.length) { ctx.setInst(cents, j, ...C[j], 1, 1, 1, COLS[j]); ctx.setLine(trails[j], hist[j]); }
      else { ctx.setInst(cents, j, 0, -50, 0, 0, 0, 0); ctx.setLine(trails[j], []); }
    }
    const mean = [0, 1, 2].map(d => X.reduce((a, x) => a + x[d], 0) / N);
    const tss = X.reduce((a, x) => a + (x[0] - mean[0]) ** 2 + (x[1] - mean[1]) ** 2 + (x[2] - mean[2]) ** 2, 0);
    const w = X.reduce((a, x, i) => { const c = C[Math.max(0, A[i])]; return a + (x[0] - c[0]) ** 2 + (x[1] - c[1]) ** 2 + (x[2] - c[2]) ** 2; }, 0);
    return { it, wcss: w, expl: (1 - w / tss) * 100, moved: moved ?? N, conv: conv ? 'Converged' : 'Iterating', round };
  },
};
