// Decision Tree — the model asks yes/no questions ("is x < 3.2?") chosen to split the data into the purest groups
// (lowest Gini impurity). Deeper trees carve finer regions and fit training data better, until they start memorising
// noise. This is a real CART implementation trained on the points you see; test accuracy uses held-out points.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { depth: 3, noise: 0.12, data: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 22, posterRadius: 18, phi: 0.75, theta: 0.35, target: [0, 0, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const G = 60, S = 14; const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(S / G * 0.98, 1, S / G * 0.98).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), G * G); tiles.frustumCulled = false; scene.add(tiles);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.3 }), 600); dots.frustumCulled = false; scene.add(dots); const walls = new THREE.Group(); scene.add(walls);
  let train = [], test = [], tree = null, nodes = 0;
  const label = (x, y) => { const k = Math.round(P.data); if (k === 0) return (Math.hypot(x, y) < 3.6) ? 1 : 0; if (k === 1) return (x * y > 0) ? 1 : 0; return (y > Math.sin(x * 0.9) * 2.5) ? 1 : 0; };
  function gen() { const mk = (n) => Array.from({ length: n }, () => { const x = (Math.random() - 0.5) * S, y = (Math.random() - 0.5) * S; let c = label(x, y); if (Math.random() < P.noise) c = 1 - c; return [x, y, c]; }); train = mk(300); test = mk(300); }
  const gini = (a) => { if (!a.length) return 0; const p = a.reduce((s, d) => s + d[2], 0) / a.length; return 2 * p * (1 - p); };
  function grow(d, depth, box) { nodes++; const p = d.reduce((s, q) => s + q[2], 0) / Math.max(1, d.length); const leaf = { leaf: true, c: p >= 0.5 ? 1 : 0, p, box }; if (depth >= P.depth || d.length < 4 || gini(d) === 0) return leaf; let best = null; for (const f of [0, 1]) { const vals = [...new Set(d.map((q) => q[f]))].sort((a, b) => a - b); for (let i = 0; i < vals.length - 1; i += Math.max(1, Math.floor(vals.length / 40))) { const th = (vals[i] + vals[i + 1]) / 2; const L = d.filter((q) => q[f] < th), R = d.filter((q) => q[f] >= th); const sc = (L.length * gini(L) + R.length * gini(R)) / d.length; if (!best || sc < best.sc) best = { f, th, sc, L, R }; } } if (!best || best.sc >= gini(d) - 1e-9) return leaf;
    const bl = box.slice(), br = box.slice(); if (best.f === 0) { bl[1] = best.th; br[0] = best.th; } else { bl[3] = best.th; br[2] = best.th; } return { f: best.f, th: best.th, box, l: grow(best.L, depth + 1, bl), r: grow(best.R, depth + 1, br), depth }; }
  const pred = (n, x, y) => n.leaf ? n.c : (([x, y][n.f] < n.th) ? pred(n.l, x, y) : pred(n.r, x, y));
  const acc = (d) => d.filter((q) => pred(tree, q[0], q[1]) === q[2]).length / d.length;
  function train_() { nodes = 0; tree = grow(train, 0, [-S / 2, S / 2, -S / 2, S / 2]); draw(); }
  function draw() { const m4 = new THREE.Matrix4(), col = new THREE.Color(); for (let i = 0; i < G * G; i++) { const x = (i % G + 0.5) / G * S - S / 2, y = (Math.floor(i / G) + 0.5) / G * S - S / 2; const c = pred(tree, x, y); m4.makeScale(1, 0.15 + c * 0.5, 1); m4.setPosition(x, 0, y); tiles.setMatrixAt(i, m4); col.set(c ? 0x3a5a9a : 0x9a4a3a); tiles.setColorAt(i, col); } tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
    train.forEach(([x, y, c], i) => { m4.makeTranslation(x, 1.2, y); dots.setMatrixAt(i, m4); col.set(c ? 0x6ab0ff : 0xff7a5a); dots.setColorAt(i, col); }); dots.count = train.length; dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
    walls.clear(); const walk = (n) => { if (n.leaf) return; const [x0, x1, y0, y1] = n.box; const h = 3 - n.depth * 0.45; const w = new THREE.Mesh(n.f === 0 ? new THREE.BoxGeometry(0.04, h, y1 - y0) : new THREE.BoxGeometry(x1 - x0, h, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.13 + n.depth * 0.08, 1, 0.6), transparent: true, opacity: 0.35, depthWrite: false })); w.position.set(n.f === 0 ? n.th : (x0 + x1) / 2, h / 2, n.f === 0 ? (y0 + y1) / 2 : n.th); walls.add(w); walk(n.l); walk(n.r); }; walk(tree); }
  gen(); train_(); let t = 0;
  return sim({ st, P, set(k) { if (k !== 'depth') gen(); train_(); },
    step(dt) { if (mode === 'poster') return; t += dt; if (t > 2.5) { t = 0; P.depth = Math.round(P.depth) % 8 + 1; train_(); } },
    action(a) { if (a === 'shallow') P.depth = 1; if (a === 'deep') P.depth = 12; if (a === 'circle') { P.data = 0; gen(); } if (a === 'xor') { P.data = 1; gen(); } if (a === 'wave') { P.data = 2; gen(); } train_(); },
    readouts: () => [['Max depth', String(Math.round(P.depth))], ['Nodes', String(nodes)], ['Training accuracy', fmt(acc(train) * 100, 1) + '%'], ['Test accuracy', fmt(acc(test) * 100, 1) + '%'], ['Label noise', fmt(P.noise * 100, 0) + '%']] });
}
