// CART classification tree on two features, grown one level at a time.
// Each split picks the feature and threshold with the lowest weighted
// Gini impurity. Leaves are drawn as blocks: colour = predicted class,
// height = leaf purity. Accuracy is checked on a separate test set.
const NTR = 300, NTE = 300;
let tr, te, leavesM, ptsM, lbl, rand, tree, depth, acc = 0;

function label(P, x, z) {
  const p = Math.round(P.pattern);
  if (p === 0) return (x - 0.5) ** 2 + (z - 0.5) ** 2 < 0.09 ? 1 : 0;
  if (p === 1) return (x > 0.5) !== (z > 0.5) ? 1 : 0;
  return Math.sin(x * 9) * 0.25 + 0.5 > z ? 1 : 0;
}
function gen(P, n) {
  return Array.from({ length: n }, () => { const x = rand(), z = rand(); let y = label(P, x, z); if (rand() < P.noise / 100) y = 1 - y; return [x, z, y]; });
}
const gini = s => { if (!s.length) return 0; const p = s.filter(d => d[2]).length / s.length; return 2 * p * (1 - p); };
function grow(set, box, d, maxD, minLeaf) {
  const p = set.filter(s => s[2]).length / Math.max(1, set.length);
  const node = { box, pred: p >= 0.5 ? 1 : 0, purity: Math.max(p, 1 - p), n: set.length };
  if (d >= maxD || set.length < 2 * minLeaf || gini(set) === 0) return node;
  let best = null;
  for (const f of [0, 1]) {
    const vals = set.map(s => s[f]).sort((a, b) => a - b);
    for (let i = minLeaf; i < vals.length - minLeaf; i += 2) {
      const t = (vals[i] + vals[i - 1]) / 2, L = set.filter(s => s[f] <= t), R = set.filter(s => s[f] > t);
      const g = (L.length * gini(L) + R.length * gini(R)) / set.length;
      if (!best || g < best.g) best = { f, t, g, L, R };
    }
  }
  if (!best || best.g >= gini(set) - 1e-6) return node;
  const bl = [...box], br = [...box];
  if (best.f === 0) { bl[1] = best.t; br[0] = best.t; } else { bl[3] = best.t; br[2] = best.t; }
  return { ...node, f: best.f, t: best.t, l: grow(best.L, bl, d + 1, maxD, minLeaf), r: grow(best.R, br, d + 1, maxD, minLeaf) };
}
const leaves = (n, out = []) => { if (n.l) { leaves(n.l, out); leaves(n.r, out); } else out.push(n); return out; };
const predict = (n, x, z) => n.l ? predict((n.f === 0 ? x : z) <= n.t ? n.l : n.r, x, z) : n.pred;

export default {
  id: 'decision-tree',
  intro: 'Dots are training examples of two classes. The tree grows one level every two seconds, splitting the floor into blocks. Each block predicts its majority class; taller blocks are purer.',
  params: [
    { key: 'pattern', label: 'Pattern (0 circle, 1 checker, 2 wave)', min: 0, max: 2, step: 1, value: 0, dp: 0 },
    { key: 'maxd', label: 'Maximum depth', min: 1, max: 10, step: 1, value: 6, dp: 0 },
    { key: 'minleaf', label: 'Minimum points per leaf', min: 1, max: 30, step: 1, value: 5, dp: 0 },
    { key: 'noise', label: 'Label noise', min: 0, max: 30, step: 1, value: 5, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Circle', values: { pattern: 0, maxd: 6, minleaf: 5, noise: 5 }, desc: 'Axis-aligned splits approximate a circle with a staircase.' },
    { name: 'Checkerboard', values: { pattern: 1, maxd: 4, minleaf: 5, noise: 5 }, desc: 'Greedy splits find the XOR pattern once the tree is deep enough.' },
    { name: 'Overfit', values: { pattern: 2, maxd: 10, minleaf: 1, noise: 22 }, desc: 'Deep trees on noisy labels memorise the noise: training accuracy beats test accuracy.' },
  ],
  metrics: [
    { key: 'depth', label: 'Current depth', dp: 0 },
    { key: 'leaves', label: 'Leaves', dp: 0 },
    { key: 'train', label: 'Training accuracy', unit: '%', dp: 1 },
    { key: 'test', label: 'Test accuracy', unit: '%', dp: 1 },
    { key: 'gap', label: 'Overfitting gap', unit: '%', dp: 1 },
    { key: 'gini', label: 'Weighted leaf Gini', dp: 3 },
  ],
  chart: { key: 'test', label: 'Test accuracy as the tree grows' },
  camera: { pos: [0, 13, 12], target: [0, 0, 0] },
  notes: [
    ['Gini impurity', 'For a group with share p of class 1, Gini = 2p(1 − p). Zero means pure. A split is scored by the size-weighted Gini of its two sides.'],
    ['Growing', 'At each node the tree tries every threshold on both features and keeps the split with the lowest impurity. It stops at the depth limit, the minimum leaf size, or a pure node.'],
    ['Overfitting', 'Test accuracy uses 300 fresh points the tree never saw. A big gap between training and test accuracy means the tree is fitting noise.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    leavesM = ctx.inst(new THREE.BoxGeometry(1, 1, 1), 1100, '#ffffff', ctx.scene, { transparent: true, opacity: 0.55 });
    ptsM = ctx.points(NTR, 0.28); lbl = ctx.label('', '#e9edf5', 0.55); lbl.position.set(0, 6, -6);
    ctx.floor(14, 14, -0.01);
  },
  rebuild(ctx) { rand = ctx.rng(31); tr = gen(ctx.P, NTR); te = gen(ctx.P, NTE); depth = 0; acc = 0; tree = grow(tr, [0, 1, 0, 1], 0, 0, 1); },
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    if (acc > 2) { acc = 0; depth = depth >= P.maxd ? 0 : depth + 1; tree = grow(tr, [0, 1, 0, 1], 0, depth, Math.round(P.minleaf)); }
    const S = 10, L = leaves(tree);
    for (let i = 0; i < 1100; i++) {
      const n = L[i]; if (!n) { ctx.setInst(leavesM, i, 0, -9, 0, 0, 0, 0); continue; }
      const [x0, x1, z0, z1] = n.box, h = 0.2 + (n.purity - 0.5) * 4;
      ctx.setInst(leavesM, i, ((x0 + x1) / 2 - 0.5) * S, h / 2, ((z0 + z1) / 2 - 0.5) * S, (x1 - x0) * S * 0.97, h, (z1 - z0) * S * 0.97, n.pred ? '#ff8fb1' : '#8fb4ff');
    }
    tr.forEach((d, i) => ctx.setPoint(ptsM, i, (d[0] - 0.5) * S, 2.4, (d[1] - 0.5) * S, d[2] ? '#ff5a8a' : '#5a8cff'));
    const accOf = set => set.filter(d => predict(tree, d[0], d[1]) === d[2]).length / set.length * 100;
    const a = accOf(tr), b = accOf(te), g = L.reduce((s, n) => s + n.n * 2 * n.purity * (1 - n.purity), 0) / NTR;
    ctx.setLabel(lbl, 'Depth ' + depth + ' · ' + L.length + ' leaves');
    return { depth, leaves: L.length, train: a, test: b, gap: a - b, gini: g };
  },
};
