// Bernoulli's principle in a Venturi tube: fluid speeds up where the pipe narrows (continuity, A·v = constant), and
// where it is faster its pressure is lower (p + ½ρv² = constant). Gauge columns rise and fall along the pipe; tracer
// particles race through the throat.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { flow: 1, throat: 0.45, ...params };
  const st = stage(canvas, mode, { clear: 0x07090d, cam: { radius: 22, posterRadius: 18, phi: 1.25, theta: 0.35, target: [0, 1.5, 0], auto: 0.01 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.4, 10, 14, 8] });
  const { scene } = st; const Lx = 20, R0 = 1.6; const rAt = (x) => { const u = Math.exp(-(x * x) / 6); return R0 * (1 - (1 - P.throat) * u); };
  const NX = 120, NT = 36; const g = new THREE.BufferGeometry(); const pos = new Float32Array((NX + 1) * (NT + 1) * 3), col = new Float32Array((NX + 1) * (NT + 1) * 3), idx = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pipe = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, roughness: 0.2 })); scene.add(pipe);
  const gx = [-7, -3.5, 0, 3.5, 7], gauges = gx.map((x) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 16), new THREE.MeshStandardMaterial({ color: 0x5ab0ff })); const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 7, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.15, depthWrite: false })); scene.add(t, glass); return { x, t, glass }; });
  const NP = 900, pts = Array.from({ length: NP }, () => ({ x: -Lx / 2 + Math.random() * Lx, r: Math.sqrt(Math.random()) * 0.9, a: Math.random() * 6.28 })); const pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const parts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12 })); parts.frustumCulled = false; scene.add(parts);
  const c = new THREE.Color(); let key = '', vmax = 1;
  const vAt = (x) => P.flow * (R0 / rAt(x)) ** 2, pAt = (x) => 1 + 0.5 * (P.flow ** 2) - 0.5 * vAt(x) ** 2 * 1; // relative
  function build() { vmax = vAt(0); for (let i = 0; i <= NX; i++) { const x = -Lx / 2 + Lx * i / NX, r = rAt(x), v = vAt(x); c.setHSL(0.62 - 0.62 * Math.min(1, (v - P.flow) / Math.max(0.01, vmax - P.flow)), 0.85, 0.55); for (let j = 0; j <= NT; j++) { const a = j / NT * Math.PI * 2, k = (i * (NT + 1) + j) * 3; pos[k] = x; pos[k + 1] = r * Math.cos(a); pos[k + 2] = r * Math.sin(a); col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; } } g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    gauges.forEach((G) => { const pr = Math.max(0.1, 1.5 + 2.6 * (P.flow ** 2 - vAt(G.x) ** 2) / Math.max(1, vmax ** 2) + 1.5 * P.flow); G.t.scale.y = pr; G.t.position.set(G.x, rAt(G.x) + pr / 2, 0); G.glass.position.set(G.x, rAt(G.x) + 3.5, 0); }); }
  function step(dt) { pts.forEach((q, i) => { q.x += vAt(q.x) * dt * 2; if (q.x > Lx / 2) q.x -= Lx; const r = rAt(q.x) * q.r; pp.set([q.x, r * Math.cos(q.a), r * Math.sin(q.a)], i * 3); }); pg.attributes.position.needsUpdate = true; }
  build(); key = P.flow + ':' + P.throat; step(0.01);
  return sim({ st, P, step(dt) { const k = P.flow + ':' + P.throat; if (k !== key) { key = k; build(); } if (mode !== 'poster') step(Math.min(dt, 0.05)); },
    action(a) { if (a === 'narrow') P.throat = 0.3; if (a === 'wide') P.throat = 0.8; if (a === 'fast') P.flow = 1.8; if (a === 'slow') P.flow = 0.5; },
    readouts: () => { const A = (R0 / rAt(0)) ** 2; return [['Throat area', fmt(1 / A * 100, 0) + '% of the pipe'], ['Speed in throat', fmt(A, 2) + '× inlet speed'], ['Pressure drop', fmt(0.5 * 1000 * ((P.flow * 2) ** 2) * (A * A - 1) / 1000, 2) + ' kPa (water, inlet ' + fmt(P.flow * 2, 1) + ' m/s)'], ['Continuity', 'A₁v₁ = A₂v₂'], ['Bernoulli', 'p + ½ρv² = constant']]; } });
}
