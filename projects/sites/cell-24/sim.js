// The 24-cell — a regular 4D polytope with no 3D analogue. 24 vertices (all permutations of (±1,±1,0,0)), 96 edges,
// 96 triangles and 24 octahedral cells. It is self-dual. We rotate it in 4D planes and project it into 3D with perspective.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { rotate4, angles, project, stereo, edgeSet, nodeSet, edgesByLength, wColor } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 0.35, planes: 1, dist: 3, proj: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x06060c, starsN: 600, starsR: 200, cam: { radius: 15, posterRadius: 12, phi: 1.15, theta: 0.5, auto: 0.03 }, hemi: [0xffffff, 0x222244, 1.2], sun: [0xffffff, 1.5, 10, 15, 8] });
  const V = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (const a of [-1, 1]) for (const b of [-1, 1]) { const v = [0, 0, 0, 0]; v[i] = a; v[j] = b; V.push(v); }
  const E = edgesByLength(V, Math.SQRT2);
  const es = edgeSet(E.length, 0.05, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 })), ns = nodeSet(V.length, 0.14, new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: 0x222222 }));
  st.scene.add(es.mesh, ns.mesh); let T = mode === 'poster' ? 2.2 : 0;
  function draw() {
    const a = angles(T, Math.round(P.planes)); const R4 = V.map((v) => rotate4(v, a)); const S = 2.4;
    const P3 = R4.map((v) => (Math.round(P.proj) ? stereo(v.map((c) => c / Math.SQRT2), S * 1.3) : project(v, P.dist, S)));
    E.forEach(([i, j], k) => es.set(k, P3[i], P3[j], wColor((R4[i][3] + R4[j][3]) / 2, -1.4, 1.4))); es.done();
    R4.forEach((v, i) => ns.set(i, P3[i], 0.6 + 0.5 * (v[3] + 1.4) / 2.8, wColor(v[3], -1.4, 1.4))); ns.done();
  }
  draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; draw(); },
    action(a) { if (a === 'one') P.planes = 0; if (a === 'two') P.planes = 1; if (a === 'all') P.planes = 2; if (a === 'stereo') P.proj = 1 - Math.round(P.proj); if (a === 'pause') P.speed = P.speed ? 0 : 0.35; },
    readouts: () => [['Vertices', '24'], ['Edges', String(E.length)], ['Triangles · cells', '96 · 24 octahedra'], ['Rotation planes', ['xw', 'xw + yz (double)', 'xw, yw, zw, xy'][Math.round(P.planes)]], ['Projection', Math.round(P.proj) ? 'stereographic' : 'perspective, eye at w = ' + fmt(P.dist, 1)]] });
}
