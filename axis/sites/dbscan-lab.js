// DBSCAN (Ester et al., 1996). A point is a core point if at least minPts
// points lie within distance ε. Clusters grow by flooding from core points;
// points reachable from no core point are noise. The expansion is animated a
// few points per frame so you can watch clusters spread.
const N = 420, COLS = ['#7cf0c5', '#8fb4ff', '#ff8fb1', '#ffd166', '#c9a2ff', '#ff8c5a', '#5ad1ff', '#e6ff5c'];
let pts, ring, lbl, rand, X, lab, queue, cur, order, done, cid, nb;

function gen(P) {
  const out = [];
  for (let i = 0; i < 140; i++) { const t = Math.PI * i / 140; out.push([Math.cos(t) * 3 - 1.5 + rand.normal() * P.noise, Math.sin(t) * 3 - 0.7 + rand.normal() * P.noise]); }
  for (let i = 0; i < 140; i++) { const t = Math.PI * i / 140; out.push([1.5 - Math.cos(t) * 3 + rand.normal() * P.noise, -Math.sin(t) * 3 + 0.7 + rand.normal() * P.noise]); }
  for (let i = 0; i < 90; i++) out.push([-4.2 + rand.normal() * 0.5, 3.6 + rand.normal() * 0.5]);
  for (let i = 0; i < 50; i++) out.push([rand() * 13 - 6.5, rand() * 10 - 5]);
  return out;
}

export default {
  id: 'dbscan-lab',
  intro: 'Two interlocking crescents, a blob and scattered noise. DBSCAN grows clusters outward from crowded points, one neighbour at a time; grey points are left as noise. k-means could never separate these shapes.',
  params: [
    { key: 'eps', label: 'Neighbourhood radius ε', min: 0.2, max: 1.6, step: 0.01, value: 0.6, dp: 2 },
    { key: 'minPts', label: 'Minimum neighbours (minPts)', min: 2, max: 15, step: 1, value: 5, dp: 0 },
    { key: 'noise', label: 'Jitter on the crescents', min: 0, max: 0.6, step: 0.01, value: 0.2, dp: 2 },
    { key: 'speed', label: 'Points processed per second', min: 20, max: 600, step: 10, value: 160, dp: 0 },
  ],
  scenarios: [
    { name: 'Well tuned', values: { eps: 0.6, minPts: 5 }, desc: 'The crescents and blob come out as three clean clusters.' },
    { name: 'ε too big', values: { eps: 1.4, minPts: 5 }, desc: 'A large radius bridges the gaps: clusters merge.' },
    { name: 'ε too small', values: { eps: 0.3, minPts: 6 }, desc: 'A tiny radius breaks clusters apart and labels many points as noise.' },
  ],
  metrics: [
    { key: 'k', label: 'Clusters found', dp: 0 },
    { key: 'noise', label: 'Noise points', dp: 0 },
    { key: 'core', label: 'Core points', dp: 0 },
    { key: 'prog', label: 'Progress', unit: '%', dp: 0 },
    { key: 'big', label: 'Largest cluster', dp: 0 },
    { key: 'eps', label: 'ε', dp: 2 },
  ],
  chart: { key: 'k', label: 'Clusters found so far' },
  camera: { pos: [0, 13, 9], target: [0, 0, 0] },
  notes: [
    ['Core points', 'A point with at least minPts neighbours within ε (itself included) is a core point. The ring shows ε around the point being processed.'],
    ['Growing', 'From an unvisited core point, DBSCAN starts a new cluster and adds every neighbour; any neighbour that is also core adds its own neighbours, and so on.'],
    ['Strengths', 'It finds clusters of any shape and does not need the number of clusters. It struggles when clusters have very different densities.'],
  ],
  setup(ctx) {
    pts = ctx.inst(new ctx.THREE.SphereGeometry(0.09, 10, 8), N, '#ffffff');
    ring = ctx.mesh(new ctx.THREE.TorusGeometry(1, 0.02, 6, 48), '#ffffff'); ring.rotation.x = Math.PI / 2;
    lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 2.5, -6); ctx.floor(16, 16, -0.02);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(139); X = gen(P).slice(0, N);
    nb = X.map(p => X.map((q, j) => j).filter(j => Math.hypot(X[j][0] - p[0], X[j][1] - p[1]) <= P.eps));
    lab = new Array(N).fill(-2); order = X.map((_, i) => i).sort(() => rand() - 0.5); queue = []; cur = -1; cid = -1; done = 0; this._acc = 0; this._wait = 0;
  },
  step(ctx) {
    const P = ctx.P, core = k => nb[k].length >= P.minPts;
    const grow = k => { for (const j of nb[k]) { if (lab[j] === -2) { lab[j] = -3; queue.push(j); } else if (lab[j] === -1) lab[j] = cid; } };
    if (queue.length) { const i = queue.shift(); cur = i; lab[i] = cid; if (core(i)) grow(i); return; }
    while (done < N && lab[order[done]] !== -2) done++;
    if (done >= N) return;
    const i = order[done]; cur = i;
    if (!core(i)) { lab[i] = -1; return; }
    cid++; lab[i] = cid; grow(i);
  },
  update(ctx, dt) {
    const P = ctx.P; this._acc += dt * P.speed;
    while (this._acc >= 1) { this._acc--; this.step(ctx); }
    if (done >= N && !queue.length && (this._wait += dt) > 4) this.rebuild(ctx);
    const sizes = {};
    X.forEach(([x, z], i) => { const l = lab[i], core = nb[i].length >= P.minPts; if (l >= 0) sizes[l] = (sizes[l] || 0) + 1; ctx.setInst(pts, i, x, l >= 0 ? 0.25 : 0.1, z, core && l >= 0 ? 1.3 : 0.9, core && l >= 0 ? 1.3 : 0.9, core && l >= 0 ? 1.3 : 0.9, l >= 0 || l === -3 ? COLS[Math.max(0, l === -3 ? cid : l) % 8] : l === -1 ? '#4b5468' : '#9aa3b5'); });
    if (cur >= 0) { ring.position.set(X[cur][0], 0.05, X[cur][1]); ring.scale.setScalar(P.eps); }
    const k = Object.keys(sizes).length; ctx.setLabel(lbl, k + ' clusters · ' + lab.filter(l => l === -1).length + ' noise');
    return { k, noise: lab.filter(l => l === -1).length, core: nb.filter(n => n.length >= P.minPts).length, prog: done / N * 100, big: Math.max(0, ...Object.values(sizes)), eps: P.eps };
  },
};
