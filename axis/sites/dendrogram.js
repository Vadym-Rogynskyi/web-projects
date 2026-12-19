// Agglomerative hierarchical clustering. Start with every point as its own
// cluster; repeatedly merge the two closest clusters, where "closest" is set by
// the linkage: single (nearest members), complete (farthest), or average.
// The dendrogram above the floor records each merge at its distance.
const N = 36, COLS = ['#7cf0c5', '#8fb4ff', '#ff8fb1', '#ffd166', '#c9a2ff', '#ff8c5a'];
let ptsM, tree, cutPlane, lbl, rand, X, merges, step, acc = 0;

function cluster(link) {
  let C = X.map((_, i) => ({ m: [i], x: i, h: 0, id: i })); const out = []; let nid = N;
  const d = (a, b) => { const ds = []; for (const i of a.m) for (const j of b.m) ds.push(Math.hypot(X[i][0] - X[j][0], X[i][1] - X[j][1])); return link === 0 ? Math.min(...ds) : link === 1 ? Math.max(...ds) : ds.reduce((s, v) => s + v, 0) / ds.length; };
  while (C.length > 1) {
    let bi = 0, bj = 1, bd = Infinity;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const v = d(C[i], C[j]); if (v < bd) { bd = v; bi = i; bj = j; } }
    const a = C[bi], b = C[bj], n = { m: [...a.m, ...b.m], h: bd, a, b, id: nid++ };
    out.push(n); C = C.filter((_, k) => k !== bi && k !== bj); C.push(n);
  }
  return out;
}

export default {
  id: 'dendrogram',
  intro: 'Points on the floor are merged into ever-larger groups, closest first. Each merge is drawn as a bracket in the tree above at the distance it happened. Cutting the tree with the glass plane gives the clusters coloured on the floor.',
  params: [
    { key: 'link', label: 'Linkage (0 single, 1 complete, 2 average)', min: 0, max: 2, step: 1, value: 2, dp: 0 },
    { key: 'cut', label: 'Cut height', min: 0.2, max: 6, step: 0.05, value: 2.2, dp: 2 },
    { key: 'groups', label: 'Groups in the data', min: 2, max: 6, step: 1, value: 4, dp: 0 },
  ],
  scenarios: [
    { name: 'Average linkage', values: { link: 2, cut: 2.2 }, desc: 'A balanced compromise: compact, well-separated clusters.' },
    { name: 'Single linkage', values: { link: 0, cut: 1.2 }, desc: 'Merges by nearest neighbours: long chains form across gaps.' },
    { name: 'Complete linkage', values: { link: 1, cut: 3.5 }, desc: 'Merges by farthest members: tight, round clusters of similar size.' },
  ],
  metrics: [
    { key: 'merges', label: 'Merges done', dp: 0 },
    { key: 'k', label: 'Clusters at the cut', dp: 0 },
    { key: 'last', label: 'Height of the last merge', dp: 2 },
    { key: 'gap', label: 'Biggest jump in merge height', dp: 2 },
    { key: 'sugg', label: 'Clusters suggested by the biggest jump', dp: 0 },
    { key: 'link', label: 'Linkage' },
  ],
  chart: { key: 'last', label: 'Merge height' },
  camera: { pos: [0, 6, 14], target: [0, 2.5, -1.5] },
  notes: [
    ['Merging', 'At each step the two closest clusters join. After N − 1 merges everything is one cluster. The order and heights make the dendrogram.'],
    ['Linkage', 'Single linkage uses the closest pair of members and tends to chain; complete linkage uses the farthest and makes compact groups; average linkage uses the mean distance.'],
    ['Choosing clusters', 'Cutting the tree at a height gives a clustering. A big jump between consecutive merge heights suggests a natural number of clusters.'],
  ],
  setup(ctx) {
    ptsM = ctx.inst(new ctx.THREE.SphereGeometry(0.14, 12, 8), N, '#ffffff'); tree = ctx.line([], '#e9edf5', ctx.scene, { segments: true });
    cutPlane = ctx.mesh(new ctx.THREE.PlaneGeometry(16, 3), '#ffd166', { transparent: true, opacity: 0.15, side: ctx.THREE.DoubleSide, depthWrite: false }); cutPlane.position.z = -3;
    lbl = ctx.label('', '#ffffff', 0.5); ctx.floor(16, 16, -0.02);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(151); const g = Math.round(P.groups), mus = Array.from({ length: g }, () => [rand() * 10 - 5, rand() * 5 - 2]);
    X = Array.from({ length: N }, (_, i) => { const m = mus[i % g]; return [m[0] + rand.normal() * 0.7, m[1] + rand.normal() * 0.7]; });
    merges = cluster(Math.round(P.link)); step = 0; acc = 0;
    const leaves = []; const walk = n => { if (!n.a) { leaves.push(n.m[0]); return; } walk(n.a); walk(n.b); }; walk(merges.at(-1));
    this._pos = {}; leaves.forEach((id, k) => this._pos[id] = -7 + k / (N - 1) * 14);
  },
  update(ctx, dt) {
    const P = ctx.P; acc += dt; if (acc > 0.35) { acc = 0; step++; if (step > N + 8) step = 0; }
    const shown = merges.slice(0, Math.min(step, N - 1)), H = h => 0.6 + h * 1.1, seg = [], xOf = {};
    for (let i = 0; i < N; i++) xOf[i] = this._pos[i];
    const hOf = {}; for (let i = 0; i < N; i++) hOf[i] = 0;
    for (const m of shown) { const xa = xOf[m.a.id], xb = xOf[m.b.id], ha = H(hOf[m.a.id] ?? 0), hb = H(hOf[m.b.id] ?? 0), h = H(m.h); seg.push([xa, ha, -3], [xa, h, -3], [xb, hb, -3], [xb, h, -3], [xa, h, -3], [xb, h, -3]); xOf[m.id] = (xa + xb) / 2; hOf[m.id] = m.h; }
    ctx.setLine(tree, seg); cutPlane.position.y = H(P.cut);
    // clusters at the cut (using all merges below the cut)
    const parent = X.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    for (const m of merges) if (m.h <= P.cut) { const r = find(m.m[0]); for (const j of m.m) parent[find(j)] = r; }
    const roots = [...new Set(X.map((_, i) => find(i)))];
    X.forEach(([x, z], i) => ctx.setInst(ptsM, i, x, 0.15, z, 1, 1, 1, COLS[roots.indexOf(find(i)) % COLS.length]));
    const hs = merges.map(m => m.h); let gap = 0, gi = 0; for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i - 1] > gap) { gap = hs[i] - hs[i - 1]; gi = i; }
    ctx.setLabel(lbl, roots.length + ' clusters at the cut'); lbl.position.set(8.5, H(P.cut), -3);
    return { merges: shown.length, k: roots.length, last: shown.at(-1)?.h ?? 0, gap, sugg: N - gi, link: ['Single', 'Complete', 'Average'][Math.round(P.link)] };
  },
};
