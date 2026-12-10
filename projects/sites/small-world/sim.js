// Small-World Networks — the Watts–Strogatz model: start with people in a ring who only know their neighbours,
// then rewire a few links at random. Just a handful of shortcuts collapses the average number of steps between
// any two people while friends of friends stay friends: the "six degrees of separation" effect.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 160, k: 6, p: 0.05, ...params };
  const st = stage(canvas, mode, { clear: 0x07060e, cam: { radius: 26, posterRadius: 22, phi: 0.9, theta: 0.3, auto: 0.02 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; let nodes = null, lines = null, adj = [], pos = [], stats = { L: 0, C: 0 }, pulse = null, src = 0, dist = [];
  function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function build() { if (nodes) scene.remove(nodes, lines); const n = Math.round(P.n), k = Math.round(P.k / 2) * 2; const r = rng(Math.floor(Math.random() * 1e6) + 1); adj = Array.from({ length: n }, () => new Set());
    for (let i = 0; i < n; i++) for (let j = 1; j <= k / 2; j++) { const a = i, b = (i + j) % n; adj[a].add(b); adj[b].add(a); }
    for (let i = 0; i < n; i++) for (let j = 1; j <= k / 2; j++) { const b = (i + j) % n; if (r() < P.p && adj[i].has(b)) { let c; let tries = 0; do { c = Math.floor(r() * n); tries++; } while ((c === i || adj[i].has(c)) && tries < 50); if (tries < 50) { adj[i].delete(b); adj[b].delete(i); adj[i].add(c); adj[c].add(i); } } }
    pos = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pos.push(new THREE.Vector3(Math.cos(a) * 9, Math.sin(i * 0.9) * 0.4, Math.sin(a) * 9)); }
    nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.3 }), n); nodes.frustumCulled = false; const m4 = new THREE.Matrix4(); pos.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); nodes.setMatrixAt(i, m4); nodes.setColorAt(i, new THREE.Color(0x8a9aff)); }); scene.add(nodes);
    const seg = []; const colA = []; adj.forEach((s, i) => s.forEach((j) => { if (j > i) { const short = Math.min(Math.abs(i - j), n - Math.abs(i - j)) > k / 2; const a = pos[i], b = pos[j]; if (short) { const mid = a.clone().add(b).multiplyScalar(0.5); mid.y += 3 + a.distanceTo(b) * 0.25; const cv = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(16); for (let q = 0; q < 16; q++) { seg.push(cv[q], cv[q + 1]); colA.push(1, 0.75, 0.25, 1, 0.75, 0.25); } } else { seg.push(a, b); colA.push(0.35, 0.4, 0.7, 0.35, 0.4, 0.7); } } }));
    const g = new THREE.BufferGeometry().setFromPoints(seg); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 })); scene.add(lines); measure(); src = 0; ripple(); }
  function bfs(s) { const n = adj.length, d = new Int32Array(n).fill(-1); d[s] = 0; const q = [s]; for (let h = 0; h < q.length; h++) { const u = q[h]; adj[u].forEach((v) => { if (d[v] < 0) { d[v] = d[u] + 1; q.push(v); } }); } return d; }
  function measure() { const n = adj.length; let tot = 0, cnt = 0; const samples = Math.min(n, 60); for (let s = 0; s < samples; s++) { const d = bfs(Math.floor(s * n / samples)); d.forEach((x) => { if (x > 0) { tot += x; cnt++; } }); } let C = 0; adj.forEach((s) => { const a = [...s]; const k = a.length; if (k < 2) return; let e = 0; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (adj[a[i]].has(a[j])) e++; C += 2 * e / (k * (k - 1)); }); stats = { L: tot / Math.max(1, cnt), C: C / n }; }
  let wave = 0; function ripple() { dist = bfs(src); wave = 0; }
  const col = new THREE.Color();
  build(); if (mode === 'poster') wave = 3;
  return sim({ st, P, set(k) { build(); },
    step(dt) { wave += dt * (mode === 'poster' ? 0 : 1.6); const maxd = Math.max(...dist); dist.forEach((d, i) => { if (d < 0) return; const on = d <= wave; col.setHSL(on ? 0.08 + d / Math.max(1, maxd) * 0.5 : 0.65, on ? 0.95 : 0.4, on ? 0.6 : 0.45); nodes.setColorAt(i, col); }); nodes.instanceColor.needsUpdate = true; if (wave > maxd + 2) { src = Math.floor(Math.random() * adj.length); ripple(); } },
    action(a) { if (a === 'regular') P.p = 0; if (a === 'small') P.p = 0.05; if (a === 'random') P.p = 1; if (a === 'rewire') {} build(); },
    readouts: () => { const n = adj.length, k = Math.round(P.k / 2) * 2; return [['People · links each', n + ' · ' + k], ['Rewired fraction p', fmt(P.p, 3)], ['Average separation', fmt(stats.L, 2) + ' steps (ring alone ≈ ' + fmt(n / (2 * k), 1) + ')'], ['Clustering (friends of friends)', fmt(stats.C, 2)], ['Ripple', 'colours spread one step at a time']]; } });
}
