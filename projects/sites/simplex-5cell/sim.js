// The 5-cell (4-simplex, pentachoron): the simplest 4D polytope. Five points, all equally far apart.
// Lower-dimensional simplices are subsets of its vertices: segment (2), triangle (3), tetrahedron (4), 5-cell (5).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { rotate4, angles, project, edgeSet, nodeSet, wColor } from '../kit/four.js';
const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); };
export async function create(canvas, { params, mode }) {
  const P = { n: 4, speed: 0.4, planes: 2, faces: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x080610, starsN: 500, starsR: 200, cam: { radius: 13, posterRadius: 10.5, phi: 1.1, theta: 0.6, auto: 0.03 }, hemi: [0xffffff, 0x332244, 1.2], sun: [0xffffff, 1.5, 10, 15, 8] });
  const r5 = 1 / Math.sqrt(5); const V0 = [[1, 1, 1, -r5], [1, -1, -1, -r5], [-1, 1, -1, -r5], [-1, -1, 1, -r5], [0, 0, 0, 4 * r5]].map((v) => v.map((c) => c * 0.7));
  const es = edgeSet(10, 0.06, new THREE.MeshStandardMaterial({ roughness: 0.3 })), ns = nodeSet(5, 0.2, new THREE.MeshStandardMaterial({ roughness: 0.25, emissive: 0x111111 }));
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 9), 3));
  const faces = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0xb06aff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); faces.frustumCulled = false;
  st.scene.add(es.mesh, ns.mesh, faces); let T = mode === 'poster' ? 2 : 0;
  function draw() {
    const k = Math.round(P.n) + 1, a = angles(T, Math.round(P.planes));
    const R4 = V0.slice(0, k).map((v) => rotate4(v, k < 5 ? { xy: a.xy || T * P.speed, xz: T * P.speed * 0.7 } : a)); const P3 = R4.map((v) => project(v, 3, 3));
    let e = 0; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) es.set(e++, P3[i], P3[j], wColor((R4[i][3] + R4[j][3]) / 2, -1, 1)); es.done(e);
    R4.forEach((v, i) => ns.set(i, P3[i], 1, wColor(v[3], -1, 1))); ns.done(k);
    const pa = fg.attributes.position; let f = 0; if (P.faces) for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) for (let l = j + 1; l < k; l++) { [i, j, l].forEach((q, m) => pa.setXYZ(f * 3 + m, ...P3[q])); f++; }
    pa.needsUpdate = true; fg.setDrawRange(0, f * 3); fg.computeVertexNormals();
  }
  draw(); let auto = 0;
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; if (auto) { auto += dt; P.n = Math.min(4, 1 + Math.floor(auto / 2.5)); if (auto > 12) auto = 0; } draw(); },
    action(a) { if (a === 'seg') P.n = 1; if (a === 'tri') P.n = 2; if (a === 'tet') P.n = 3; if (a === 'five') P.n = 4; if (a === 'climb') { auto = 0.001; P.n = 1; } },
    readouts: () => { const k = Math.round(P.n) + 1; return [['Shape', ['', 'segment (1-simplex)', 'triangle (2-simplex)', 'tetrahedron (3-simplex)', '5-cell (4-simplex)'][k - 1]], ['Vertices', String(k)], ['Edges', String(C(k, 2))], ['Triangles', String(C(k, 3))], ['Tetrahedra', String(C(k, 4))], ['Euler V−E+F−C', String(k - C(k, 2) + C(k, 3) - C(k, 4))]]; } });
}
