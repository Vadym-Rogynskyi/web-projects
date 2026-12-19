// k-nearest-neighbour classification in 3D. Three labelled classes come
// from Gaussian blobs. A probe moves along a Lissajous path; its k nearest
// training points vote. Leave-one-out accuracy scores each k.
const N = 360, COLS = ['#7cf0c5', '#8fb4ff', '#ff8fb1'];
let pts, probe, links, halo, lbl, rand, X, loo;

function knn(p, k, skip = -1) {
  const d = [];
  for (let i = 0; i < N; i++) if (i !== skip) d.push([(X[i][0] - p[0]) ** 2 + (X[i][1] - p[1]) ** 2 + (X[i][2] - p[2]) ** 2, i]);
  d.sort((a, b) => a[0] - b[0]); const nb = d.slice(0, k), votes = [0, 0, 0];
  nb.forEach(([, i]) => votes[X[i][3]]++);
  return { nb, votes, cls: votes.indexOf(Math.max(...votes)) };
}

export default {
  id: 'knn-space',
  intro: 'Three classes of points float in space. The white probe drifts through them; lines join it to its k nearest neighbours, and it takes the colour of the majority vote.',
  params: [
    { key: 'k', label: 'Neighbours k', min: 1, max: 41, step: 2, value: 7, dp: 0 },
    { key: 'spread', label: 'Class overlap', min: 0.5, max: 3, step: 0.05, value: 1.3, dp: 2 },
    { key: 'speed', label: 'Probe speed', min: 0, max: 1.5, step: 0.05, value: 0.5, dp: 2 },
  ],
  scenarios: [
    { name: 'Separated', values: { k: 7, spread: 0.9 }, desc: 'Clear classes: almost any k works.' },
    { name: 'k = 1', values: { k: 1, spread: 2 }, desc: 'One neighbour follows every noisy point: a jagged, overfitted boundary.' },
    { name: 'Large k', values: { k: 35, spread: 2 }, desc: 'Many neighbours smooth the vote but blur real boundaries.' },
  ],
  metrics: [
    { key: 'cls', label: 'Probe classified as' },
    { key: 'share', label: 'Winning vote share', unit: '%', dp: 0 },
    { key: 'r', label: 'Distance to k-th neighbour', dp: 2 },
    { key: 'loo', label: 'Leave-one-out accuracy', unit: '%', dp: 1 },
    { key: 'k', label: 'k', dp: 0 },
    { key: 'tie', label: 'Tied votes' },
  ],
  chart: { key: 'share', label: 'Winning vote share along the path' },
  camera: { pos: [12, 9, 13], target: [0, 2, 0] },
  notes: [
    ['The rule', 'Find the k training points closest to the probe (straight-line distance) and predict the most common class among them.'],
    ['Choosing k', 'Leave-one-out accuracy classifies every training point using all the others. Small k is noisy, large k is biased; the best k is usually in between.'],
    ['The halo', 'The transparent sphere reaches the k-th nearest neighbour. In sparse regions it grows, a sign the prediction rests on far-away data.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    pts = ctx.points(N, 0.24); probe = ctx.ball(0.3, '#ffffff'); links = ctx.line([], '#ffffff', ctx.scene, { segments: true, opacity: 0.6 });
    halo = ctx.mesh(new THREE.SphereGeometry(1, 24, 16), '#ffffff', { transparent: true, opacity: 0.08, depthWrite: false });
    lbl = ctx.label('', '#ffffff', 0.5); ctx.floor(20, 20);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(37);
    const mus = [[-3, 2, -1], [3, 3, -1], [0, 2.5, 3.5]];
    X = Array.from({ length: N }, (_, i) => { const c = i % 3, m = mus[c]; return [m[0] + rand.normal() * P.spread, Math.max(0.1, m[1] + rand.normal() * P.spread * 0.6), m[2] + rand.normal() * P.spread, c]; });
    X.forEach((x, i) => ctx.setPoint(pts, i, x[0], x[1], x[2], COLS[x[3]]));
    const k = Math.round(P.k); let ok = 0; for (let i = 0; i < N; i += 3) if (knn(X[i], k, i).cls === X[i][3]) ok++;
    loo = ok / Math.ceil(N / 3) * 100;
  },
  update(ctx) {
    const P = ctx.P, k = Math.round(P.k), t = ctx.t * P.speed;
    const p = [4.5 * Math.sin(t * 0.9), 2.5 + 1.2 * Math.sin(t * 1.7), 4 * Math.sin(t * 0.6 + 1)];
    const r = knn(p, k);
    probe.position.set(...p); probe.material.color.set(COLS[r.cls]);
    const seg = []; r.nb.forEach(([, i]) => seg.push(p, X[i])); ctx.setLine(links, seg);
    const rad = Math.sqrt(r.nb[r.nb.length - 1][0]); halo.scale.setScalar(rad); halo.position.set(...p);
    const names = ['Green', 'Blue', 'Pink'], mx = Math.max(...r.votes);
    ctx.setLabel(lbl, names[r.cls] + ' · ' + r.votes.join(' / ')); lbl.position.set(p[0], p[1] + 0.9, p[2]);
    return { cls: names[r.cls], share: mx / k * 100, r: rad, loo, k, tie: r.votes.filter(v => v === mx).length > 1 ? 'Yes' : 'No' };
  },
};
