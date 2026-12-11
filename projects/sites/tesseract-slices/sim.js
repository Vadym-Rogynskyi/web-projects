// Slicing a tesseract. A 3D hyperplane n·x = h passes through the 4D hypercube [−1,1]⁴; the cross-section is a 3D
// polyhedron. Head-on (n = w) every slice is a cube. Tilted toward the long diagonal (n = (1,1,1,1)/2) the slices grow
// from a point to a tetrahedron, an octahedron and back. We compute the cut exactly: edges hit by the hyperplane give
// the vertices, squares crossed by it give the edges.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet, nodeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { h: 0, orient: 3, speed: 0.35, ...params };
  const st = stage(canvas, mode, { clear: 0x08070c, starsN: 400, starsR: 200, cam: { radius: 15, posterRadius: 14, phi: 1.1, theta: 0.6, auto: 0.05 }, hemi: [0xffffff, 0x302838, 1.1], sun: [0xffffff, 1.7, 8, 14, 10] });
  const V = []; for (let m = 0; m < 16; m++) V.push([0, 1, 2, 3].map((k) => (m >> k & 1 ? 1 : -1)));
  const E = []; for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { const j = i ^ (1 << k); if (j > i) E.push([i, j]); }
  const Q = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const rest = [0, 1, 2, 3].filter((k) => k !== a && k !== b); for (let m = 0; m < 4; m++) { let base = 0; if (m & 1) base |= 1 << rest[0]; if (m & 2) base |= 1 << rest[1]; const c = [base, base | 1 << a, base | 1 << a | 1 << b, base | 1 << b]; Q.push([[c[0], c[1]], [c[1], c[2]], [c[2], c[3]], [c[3], c[0]]]); } }
  const ekey = (i, j) => Math.min(i, j) * 16 + Math.max(i, j);
  const dirs = [[0, 0, 0, 1], [0, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]].map((d) => { const L = Math.hypot(...d); return d.map((c) => c / L); });
  function basis(n) { const B = []; for (const e of [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]) { let v = e.slice(); for (const u of [n, ...B]) { const d = v.reduce((s, c, k) => s + c * u[k], 0); v = v.map((c, k) => c - d * u[k]); } const L = Math.hypot(...v); if (L > 1e-6 && B.length < 3) B.push(v.map((c) => c / L)); } return B; }
  const es = edgeSet(64, 0.045, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: 0x222222 })), ns = nodeSet(40, 0.09, new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0x332200 }));
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 3 * 3000), 3)); const faces = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x7a8aff, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide, transparent: true, opacity: 0.75, flatShading: true })); faces.frustumCulled = false; st.scene.add(es.mesh, ns.mesh, faces);
  let T = 0, info = { v: 0, e: 0, f: 0, name: '' }, range = 1;
  function draw() {
    const n = dirs[Math.round(P.orient)], B = basis(n); range = n.reduce((s, c) => s + Math.abs(c), 0); const h = P.h * range * 0.999;
    const pts = [], map = {}; const D = V.map((v) => v.reduce((s, c, k) => s + c * n[k], 0) - h);
    E.forEach(([i, j]) => { if ((D[i] > 0) !== (D[j] > 0) || Math.abs(D[i]) < 1e-9) { const t = Math.abs(D[i] - D[j]) < 1e-12 ? 0 : D[i] / (D[i] - D[j]); const p4 = V[i].map((c, k) => c + (V[j][k] - c) * t); const p = B.map((b) => b.reduce((s, c, k) => s + c * p4[k], 0) * 2.6); let id = pts.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-6); if (id < 0) { id = pts.length; pts.push(p); } map[ekey(i, j)] = id; } });
    const segs = new Set(); Q.forEach((sq) => { const ids = [...new Set(sq.map(([i, j]) => map[ekey(i, j)]).filter((x) => x !== undefined))]; if (ids.length === 2) segs.add(Math.min(...ids) * 100 + Math.max(...ids)); });
    let e = 0; segs.forEach((s) => es.set(e++, pts[Math.floor(s / 100)], pts[s % 100])); es.done(e); pts.forEach((p, i) => ns.set(i, p)); ns.done(pts.length);
    const pa = fg.attributes.position; let f = 0; const planes = new Set(); const N = pts.length;
    if (N >= 4) for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) for (let c = b + 1; c < N; c++) { const A = new THREE.Vector3(...pts[a]), Bv = new THREE.Vector3(...pts[b]), C = new THREE.Vector3(...pts[c]); const nr = Bv.clone().sub(A).cross(C.clone().sub(A)); if (nr.length() < 1e-6) continue; nr.normalize(); let pos = 0, neg = 0; for (let d = 0; d < N; d++) { const s = nr.dot(new THREE.Vector3(...pts[d]).sub(A)); if (s > 1e-5) pos++; else if (s < -1e-5) neg++; } if (pos && neg) continue; if (f < 2990) { [a, b, c].forEach((q, m) => pa.setXYZ(f * 3 + m, ...pts[q])); f++; } planes.add((pos ? -1 : 1) * Math.round(nr.x * 1e3) + ',' + Math.round(nr.y * 1e3 * (pos ? -1 : 1)) + ',' + Math.round(nr.z * 1e3 * (pos ? -1 : 1))); }
    pa.needsUpdate = true; fg.setDrawRange(0, f * 3); fg.computeVertexNormals();
    const F = planes.size, Vn = N, En = segs.size; info = { v: Vn, e: En, f: F, name: Vn === 0 ? 'nothing' : Vn === 1 ? 'a point' : Vn === 4 && F === 4 ? 'tetrahedron' : Vn === 6 && F === 8 ? 'octahedron' : Vn === 8 && F === 6 ? (Math.round(P.orient) === 0 ? 'cube' : 'box (cuboid)') : Vn === 6 && F === 5 ? 'triangular prism' : Vn === 12 && F === 8 ? (Math.round(P.orient) === 2 ? 'hexagonal prism' : 'truncated tetrahedron') : Vn === 12 && F === 14 ? 'cuboctahedron' : F + '-faced polyhedron' };
  }
  if (mode === 'poster') P.h = 0.22; draw();
  return sim({ st, P, set(k) { if (k === 'h') P.speed = 0; }, step(dt) { if (mode !== 'poster' && P.speed) { T += dt * P.speed; P.h = 0.98 * Math.sin(T); } draw(); },
    action(a) { if (a === 'cube') P.orient = 0; if (a === 'prism') P.orient = 1; if (a === 'diag') P.orient = 3; if (a === 'mid') { P.speed = 0; P.h = 0; } if (a === 'play') P.speed = 0.35; },
    readouts: () => [['Hyperplane normal', ['w', '(z + w)/√2', '(y + z + w)/√3', '(x + y + z + w)/2'][Math.round(P.orient)]], ['Offset h', fmt(P.h * range, 2) + ' of ±' + fmt(range, 2)], ['Cross-section', info.name], ['Vertices · edges · faces', info.v + ' · ' + info.e + ' · ' + info.f], ['Euler V − E + F', String(info.v - info.e + info.f)]] });
}
