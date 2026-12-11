// Random Forest — many decision trees, each trained on a random resample of the data and random features, then voting.
// Each small floating map is one tree: jagged and overconfident. The big floor is the forest's average: smoother and
// more accurate on unseen data. Real CART trees with bootstrap sampling.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { trees: 25, depth: 6, noise: 0.15, ...params };
  const st = stage(canvas, mode, { clear: 0x070a08, cam: { radius: 26, posterRadius: 22, phi: 0.95, theta: 0.3, target: [0, 2, 0], auto: 0.008 }, hemi: [0xffffff, 0x203020, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const S = 12, G = 40, GM = 16; let train = [], test = [], forest = [];
  const big = new THREE.InstancedMesh(new THREE.BoxGeometry(S / G * 0.98, 1, S / G * 0.98).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), G * G); big.frustumCulled = false; scene.add(big);
  const minis = Array.from({ length: 6 }, (_, k) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(4 / GM * 0.95, 0.1, 4 / GM * 0.95), new THREE.MeshBasicMaterial(), GM * GM); m.position.set((k - 2.5) * 4.6, 6.5, -6); m.rotation.x = 0.5; m.frustumCulled = false; scene.add(m); return m; });
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial(), 400); dots.frustumCulled = false; scene.add(dots);
  const truth = (x, y) => (Math.sin(x * 0.8) * 2 + Math.cos(y * 0.6) * 1.5 > 0.3 ? 1 : 0);
  const gen = () => { const mk = (n) => Array.from({ length: n }, () => { const x = (Math.random() - 0.5) * S, y = (Math.random() - 0.5) * S; let c = truth(x, y); if (Math.random() < P.noise) c = 1 - c; return [x, y, c]; }); train = mk(300); test = mk(400); };
  const gini = (a) => { if (!a.length) return 0; const p = a.reduce((s, d) => s + d[2], 0) / a.length; return 2 * p * (1 - p); };
  function grow(d, depth) { const p = d.reduce((s, q) => s + q[2], 0) / Math.max(1, d.length); if (depth >= P.depth || d.length < 3 || gini(d) === 0) return { leaf: true, p }; let best = null; for (const f of [Math.random() < 0.5 ? 0 : 1]) { for (let k = 0; k < 20; k++) { const th = d[Math.floor(Math.random() * d.length)][f]; const L = d.filter((q) => q[f] < th), R = d.filter((q) => q[f] >= th); if (!L.length || !R.length) continue; const sc = (L.length * gini(L) + R.length * gini(R)) / d.length; if (!best || sc < best.sc) best = { f, th, sc, L, R }; } } if (!best) return { leaf: true, p }; return { f: best.f, th: best.th, l: grow(best.L, depth + 1), r: grow(best.R, depth + 1) }; }
  const pt = (n, x, y) => n.leaf ? n.p : ([x, y][n.f] < n.th ? pt(n.l, x, y) : pt(n.r, x, y));
  const pf = (x, y) => forest.reduce((s, t) => s + pt(t, x, y), 0) / forest.length;
  function build() { forest = Array.from({ length: Math.round(P.trees) }, () => grow(Array.from({ length: train.length }, () => train[Math.floor(Math.random() * train.length)]), 0)); draw(); }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw() { for (let i = 0; i < G * G; i++) { const x = (i % G + 0.5) / G * S - S / 2, y = (Math.floor(i / G) + 0.5) / G * S - S / 2; const p = pf(x, y); m4.makeScale(1, 0.1 + p * 1.2, 1); m4.setPosition(x, 0, y); big.setMatrixAt(i, m4); col.setRGB(0.15 + (1 - p) * 0.7, 0.25 + 0.15 * (1 - Math.abs(p - 0.5) * 2), 0.2 + p * 0.7); big.setColorAt(i, col); } big.instanceMatrix.needsUpdate = true; big.instanceColor.needsUpdate = true;
    minis.forEach((mm, k) => { const t = forest[k]; mm.visible = !!t; if (!t) return; for (let i = 0; i < GM * GM; i++) { const x = (i % GM + 0.5) / GM * S - S / 2, y = (Math.floor(i / GM) + 0.5) / GM * S - S / 2; const p = pt(t, x, y); mm.setMatrixAt(i, m4.makeTranslation((i % GM - GM / 2 + 0.5) * 4 / GM, 0, (Math.floor(i / GM) - GM / 2 + 0.5) * 4 / GM)); col.setRGB(0.15 + (1 - p) * 0.7, 0.3, 0.2 + p * 0.7); mm.setColorAt(i, col); } mm.instanceMatrix.needsUpdate = true; mm.instanceColor.needsUpdate = true; });
    train.forEach(([x, y, c], i) => { dots.setMatrixAt(i, m4.makeTranslation(x, 1.6, y)); col.set(c ? 0x8ab0ff : 0xff9a7a); dots.setColorAt(i, col); }); dots.count = train.length; dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true; }
  gen(); build(); let t = 0;
  const acc1 = () => { const t0 = forest[0]; return test.filter(([x, y, c]) => (pt(t0, x, y) >= 0.5 ? 1 : 0) === c).length / test.length; };
  const accF = () => test.filter(([x, y, c]) => (pf(x, y) >= 0.5 ? 1 : 0) === c).length / test.length;
  return sim({ st, P, set(k) { if (k === 'noise') gen(); build(); },
    step(dt) { if (mode === 'poster') return; t += dt; if (t > 3) { t = 0; build(); } },
    action(a) { if (a === 'one') P.trees = 1; if (a === 'many') P.trees = 80; if (a === 'shallow') P.depth = 2; if (a === 'deep') P.depth = 12; if (a === 'regrow') {} build(); },
    readouts: () => [['Trees', String(forest.length)], ['Max depth', String(Math.round(P.depth))], ['One tree, test accuracy', fmt(acc1() * 100, 1) + '%'], ['Whole forest, test accuracy', fmt(accF() * 100, 1) + '%'], ['Label noise', fmt(P.noise * 100, 0) + '%']] });
}
