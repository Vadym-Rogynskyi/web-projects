// The 600-cell — the 4D analogue of the icosahedron: 120 vertices, 720 edges, 1200 triangles, 600 tetrahedra.
// Vertices: 8 of (±1,0,0,0), 16 of (±½,±½,±½,±½) and 96 even permutations of ½(±φ,±1,±1/φ,0). Edge length 1/φ.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { rotate4, angles, project, stereo, edgeSet, nodeSet, edgesByLength, wColor } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 0.2, planes: 1, proj: 1, thick: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05040a, starsN: 500, starsR: 200, cam: { radius: 24, posterRadius: 12, phi: 1.2, theta: 0.4, auto: 0.025 }, hemi: [0xffffff, 0x221133, 1.2], sun: [0xffffff, 1.4, 10, 15, 8] });
  const phi = (1 + Math.sqrt(5)) / 2, V = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const v = [0, 0, 0, 0]; v[i] = s; V.push(v); }
  for (let m = 0; m < 16; m++) V.push([0, 1, 2, 3].map((k) => (m >> k & 1 ? 0.5 : -0.5)));
  const perms = []; const permute = (a, l = 0) => { if (l === 4) { let inv = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (a[i] > a[j]) inv++; if (inv % 2 === 0) perms.push(a.slice()); return; } for (let i = l; i < 4; i++) { [a[l], a[i]] = [a[i], a[l]]; permute(a, l + 1); [a[l], a[i]] = [a[i], a[l]]; } }; permute([0, 1, 2, 3]);
  const base = [phi / 2, 0.5, 1 / phi / 2, 0];
  for (const p of perms) for (let m = 0; m < 8; m++) { const b = base.map((c, k) => (k < 3 && (m >> k & 1) ? -c : c)); const v = [0, 0, 0, 0]; p.forEach((src, dst) => (v[dst] = b[src])); V.push(v); }
  const E = edgesByLength(V, 1 / phi, 1e-6);
  const es = edgeSet(E.length, 0.025, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 })), ns = nodeSet(V.length, 0.07, new THREE.MeshStandardMaterial({ roughness: 0.3 }));
  st.scene.add(es.mesh, ns.mesh); let T = mode === 'poster' ? 1.3 : 0; if (mode === 'poster') P.proj = 0;
  function draw() {
    const a = angles(T, Math.round(P.planes)); const R4 = V.map((v) => rotate4(v, a));
    const P3 = R4.map((v) => (Math.round(P.proj) ? stereo(v, 2.6) : project(v, 2.2, 4.2)));
    const far = (p) => Math.hypot(...p) > 40;
    E.forEach(([i, j], k) => { const A = P3[i], B = P3[j]; if (far(A) || far(B)) es.set(k, [0, 0, 0], [0, 0, 0], 0x000000); else es.set(k, A, B, wColor((R4[i][3] + R4[j][3]) / 2)); }); es.done();
    R4.forEach((v, i) => ns.set(i, P3[i], far(P3[i]) ? 0.001 : P.thick * (0.5 + 0.6 * (1 - v[3]) / 2) * (Math.round(P.proj) ? Math.min(2.5, 1 / Math.max(0.3, 1 - v[3])) : 1), wColor(v[3]))); ns.done();
  }
  draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; draw(); },
    action(a) { if (a === 'one') P.planes = 0; if (a === 'two') P.planes = 1; if (a === 'all') P.planes = 2; if (a === 'stereo') P.proj = 1 - Math.round(P.proj); if (a === 'pause') P.speed = P.speed ? 0 : 0.2; },
    readouts: () => [['Vertices', String(V.length)], ['Edges', String(E.length)], ['Triangles · cells', '1200 · 600 tetrahedra'], ['Edge length', '1/φ ≈ ' + fmt(1 / phi, 3)], ['Projection', Math.round(P.proj) ? 'stereographic (from the pole)' : 'perspective']] });
}
