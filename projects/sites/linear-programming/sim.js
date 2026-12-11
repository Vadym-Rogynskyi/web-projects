// Linear programming in 3D. Each constraint aᵢ·x ≤ bᵢ is a half-space; together they carve a convex polyhedron of
// feasible plans. A linear objective c·x is best at a corner. The simplex method walks edge to edge, always uphill,
// until no neighbour is better. A sweeping plane c·x = const shows the objective's level sets.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet, nodeSet } from '../kit/four.js';
const PROB = [
  { n: 'Factory: chairs, tables, desks', A: [[1, 1, 1], [2, 1, 3], [1, 3, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1], [1, 0, 0]], b: [10, 22, 21, 0, 0, 0, 7], c: [3, 4, 5], lab: ['chairs', 'tables', 'desks'] },
  { n: 'Diet: cheapest balanced meal (maximise −cost)', A: [[-2, -1, -1], [-1, -3, -1], [-1, -1, -4], [1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]], b: [-8, -9, -10, 8, 8, 8, 0, 0, 0], c: [-2, -3, -2.5], lab: ['rice', 'beans', 'greens'] },
  { n: 'Gem cut (many faces)', A: Array.from({ length: 14 }, (_, i) => { const z = 1 - 2 * (i + 0.5) / 14, r = Math.sqrt(1 - z * z), a = i * 2.39996; return [r * Math.cos(a), z, r * Math.sin(a)]; }), b: new Array(14).fill(4), c: [0.3, 1, 0.5], lab: ['x', 'y', 'z'] },
];
export async function create(canvas, { params, mode }) {
  const P = { prob: 0, speed: 0.8, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0a0e, cam: { radius: 22, posterRadius: 17, phi: 1.0, theta: 0.7, auto: 0.025 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.4, 10, 14, 8] });
  const { scene } = st; const es = edgeSet(120, 0.05, new THREE.MeshStandardMaterial({ color: 0xbfe8ff })), ns = nodeSet(80, 0.14, new THREE.MeshStandardMaterial()); scene.add(es.mesh, ns.mesh);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3000 * 3), 3)); const faces = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x5a8aff, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, flatShading: true })); faces.frustumCulled = false; scene.add(faces);
  const path = edgeSet(40, 0.11, new THREE.MeshStandardMaterial({ color: 0xff5a7a, emissive: 0x441122 })); scene.add(path.mesh);
  const walker = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd23a })); scene.add(walker);
  const level = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); scene.add(level);
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 4, 0xffd23a, 0.6, 0.35); scene.add(arrow);
  let V = [], act = [], E = [], route = [], T = 0, key = -1, ctr = [0, 0, 0], S = 1;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function solve3(A, b) { const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); const D = det(A); if (Math.abs(D) < 1e-9) return null; return [0, 1, 2].map((k) => det(A.map((r, i) => r.map((v, j) => (j === k ? b[i] : v)))) / D); }
  function build() {
    const pr = PROB[Math.round(P.prob)], m = pr.A.length; V = []; act = [];
    for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) for (let k = j + 1; k < m; k++) { const x = solve3([pr.A[i], pr.A[j], pr.A[k]], [pr.b[i], pr.b[j], pr.b[k]]); if (!x || pr.A.some((a, q) => dot(a, x) > pr.b[q] + 1e-7)) continue; if (V.some((v) => Math.hypot(v[0] - x[0], v[1] - x[1], v[2] - x[2]) < 1e-6)) continue; V.push(x); act.push(new Set(pr.A.map((a, q) => q).filter((q) => Math.abs(dot(pr.A[q], x) - pr.b[q]) < 1e-6))); }
    E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { let s = 0; act[i].forEach((q) => { if (act[j].has(q)) s++; }); if (s >= 2) E.push([i, j]); }
    ctr = [0, 1, 2].map((d) => V.reduce((s, v) => s + v[d], 0) / V.length); const ext = Math.max(...V.map((v) => Math.hypot(v[0] - ctr[0], v[1] - ctr[1], v[2] - ctr[2]))); S = 6 / ext;
    // faces: for each constraint, the active vertices sorted around their centroid
    const pa = fg.attributes.position; let f = 0; pr.A.forEach((a, q) => { const ids = V.map((_, i) => i).filter((i) => act[i].has(q)); if (ids.length < 3) return; const c = [0, 1, 2].map((d) => ids.reduce((s, i) => s + V[i][d], 0) / ids.length); const n = new THREE.Vector3(...a).normalize(), u = new THREE.Vector3(1, 0, 0); if (Math.abs(n.x) > 0.9) u.set(0, 1, 0); u.sub(n.clone().multiplyScalar(u.dot(n))).normalize(); const w = n.clone().cross(u); ids.sort((i, j) => { const pi = new THREE.Vector3(...V[i]).sub(new THREE.Vector3(...c)), pj = new THREE.Vector3(...V[j]).sub(new THREE.Vector3(...c)); return Math.atan2(pi.dot(w), pi.dot(u)) - Math.atan2(pj.dot(w), pj.dot(u)); }); for (let t = 1; t < ids.length - 1; t++) [ids[0], ids[t], ids[t + 1]].forEach((i) => pa.setXYZ(f++, ...W(V[i]))); }); pa.needsUpdate = true; fg.setDrawRange(0, f); fg.computeVertexNormals();
    E.forEach(([a, b], k) => es.set(k, W(V[a]), W(V[b]))); es.done(E.length);
    const c = pr.c; let cur = V.reduce((b, v, i) => (dot(c, v) < dot(c, V[b]) ? i : b), 0); route = [cur]; for (let it = 0; it < 40; it++) { let best = -1, bv = dot(c, V[cur]) + 1e-9; E.forEach(([a, b]) => { const o = a === cur ? b : b === cur ? a : -1; if (o >= 0 && dot(c, V[o]) > bv) { bv = dot(c, V[o]); best = o; } }); if (best < 0) break; route.push(best); cur = best; }
    for (let i = 0; i < route.length - 1; i++) path.set(i, W(V[route[i]]), W(V[route[i + 1]])); path.done(route.length - 1);
    const opt = V[route[route.length - 1]]; V.forEach((v, i) => ns.set(i, W(v), i === route[route.length - 1] ? 1.8 : 1, i === route[route.length - 1] ? 0xffd23a : route.includes(i) ? 0xff5a7a : 0xffffff)); ns.done(V.length);
    const cn = new THREE.Vector3(...c).normalize(); arrow.position.set(...W(ctr)); arrow.setDirection(cn); level.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), cn);
  }
  const W = (v) => [(v[0] - ctr[0]) * S, (v[1] - ctr[1]) * S, (v[2] - ctr[2]) * S];
  function place(t) { const L = route.length - 1, k = Math.min(L, Math.floor(t)), f = Math.min(1, t - k); const a = W(V[route[k]]), b = W(V[route[Math.min(L, k + 1)]]); const p = a.map((x, i) => x + (b[i] - x) * f); walker.position.set(...p); const cn = new THREE.Vector3(...PROB[Math.round(P.prob)].c).normalize(); level.position.copy(cn.clone().multiplyScalar(cn.dot(new THREE.Vector3(...p)))); }
  build(); key = Math.round(P.prob); place(mode === 'poster' ? 99 : 0);
  return sim({ st, P, step(dt) { if (Math.round(P.prob) !== key) { key = Math.round(P.prob); build(); T = 0; } if (mode !== 'poster') { T += dt * P.speed; if (T > route.length + 1.5) T = 0; } place(mode === 'poster' ? 99 : T); },
    action(a) { if (a === 'factory') P.prob = 0; if (a === 'diet') P.prob = 1; if (a === 'gem') P.prob = 2; if (a === 'replay') T = 0; },
    readouts: () => { const pr = PROB[Math.round(P.prob)], opt = V[route[route.length - 1]] || [0, 0, 0]; return [['Problem', pr.n], ['Constraints · corners', pr.A.length + ' · ' + V.length], ['Simplex steps', String(route.length - 1)], ['Optimal plan', pr.lab.map((l, i) => l + ' ' + fmt(Math.abs(opt[i]) < 5e-3 ? 0 : opt[i], 2)).join(', ')], ['Objective c·x', fmt(dot(pr.c, opt), 2)]]; } });
}
