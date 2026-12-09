// Voronoi Cells — every point of the floor belongs to its nearest seed. The result tiles space into convex cells,
// seen in giraffe skin, dragonfly wings and cracked mud. Lloyd relaxation moves each seed to its cell's centre and
// slowly turns chaos into a near-honeycomb.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { seeds: 60, relax: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0a08, cam: { radius: 40, posterRadius: 30, phi: 0.8, theta: 0.5, auto: 0.03 }, hemi: [0xfff2dc, 0x302418, 0.9], sun: [0xfff2dc, 1.4, 20, 40, 10], fog: [0x0b0a08, 60, 120] });
  const { scene } = st; const G = mode === 'embed' ? 90 : 120, S = 30, cell = S / G;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(cell * 0.98, 1, cell * 0.98).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 }), G * G); mesh.frustumCulled = false; scene.add(mesh);
  const sm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 300); scene.add(sm);
  let pts = [], owner = new Int32Array(G * G); const m4 = new THREE.Matrix4(), c = new THREE.Color();
  function seed() { pts = []; for (let i = 0; i < Math.round(P.seeds); i++) pts.push([Math.random() * G, Math.random() * G, 0.6 + Math.random() * 1.6, Math.random()]); }
  function compute() {
    let edge = 0; const n = pts.length;
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let b = 1e9, b2 = 1e9, bi = 0; for (let k = 0; k < n; k++) { const d = (pts[k][0] - x - 0.5) ** 2 + (pts[k][1] - y - 0.5) ** 2; if (d < b) { b2 = b; b = d; bi = k; } else if (d < b2) b2 = d; } owner[y * G + x] = bi; const gap = Math.sqrt(b2) - Math.sqrt(b), crack = gap < 0.9; if (crack) edge++;
      const p = pts[bi], h = crack ? 0.15 : p[2] * (1 - 0.15 * Math.exp(-gap / 3)); m4.makeScale(1, h, 1); m4.setPosition((x + 0.5) * cell - S / 2, 0, (y + 0.5) * cell - S / 2); mesh.setMatrixAt(y * G + x, m4); c.setHSL(0.07 + p[3] * 0.06, 0.55, crack ? 0.12 : 0.35 + p[3] * 0.2); mesh.setColorAt(y * G + x, c); }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    sm.count = n; pts.forEach((p, k) => { m4.makeTranslation(p[0] * cell - S / 2, 0.3 + p[2], p[1] * cell - S / 2); sm.setMatrixAt(k, m4); }); sm.instanceMatrix.needsUpdate = true;
    compute.edge = edge;
  }
  let iters = 0;
  function lloyd() { const sx = new Float64Array(pts.length), sy = new Float64Array(pts.length), cn = new Float64Array(pts.length); for (let i = 0; i < G * G; i++) { const k = owner[i]; sx[k] += i % G + 0.5; sy[k] += ((i / G) | 0) + 0.5; cn[k]++; } pts.forEach((p, k) => { if (cn[k]) { p[0] += (sx[k] / cn[k] - p[0]) * 0.8; p[1] += (sy[k] / cn[k] - p[1]) * 0.8; } }); iters++; }
  seed(); compute(); if (mode === 'poster') { for (let i = 0; i < 6; i++) { lloyd(); compute(); } }
  let acc = 0;
  const spread = () => { const cn = new Float64Array(pts.length); for (let i = 0; i < G * G; i++) cn[owner[i]]++; const m = G * G / pts.length; let v = 0; cn.forEach((x) => (v += (x - m) ** 2)); return Math.sqrt(v / pts.length) / m; };
  return sim({ st, P,
    set(k) { if (k === 'seeds') { seed(); iters = 0; compute(); } },
    action(a) { if (a === 'reseed') { seed(); iters = 0; compute(); } if (a === 'step') { lloyd(); compute(); } if (a === 'relax') P.relax = 1; },
    step(dt) { if (mode === 'poster' || P.relax < 0.5) return; acc += dt; if (acc > 0.35) { acc = 0; lloyd(); compute(); if (iters > 40) P.relax = 0; } },
    readouts: () => [['Seeds', String(pts.length)], ['Relaxation steps', String(iters)], ['Cell size variation', fmt(spread() * 100, 0) + '%'], ['Average neighbours per cell', '≈ 6 (always, on average)'], ['Rule', 'each point joins its nearest seed']] });
}
