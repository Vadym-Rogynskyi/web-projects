// Crystal bloom by diffusion-limited aggregation (DLA): random walkers wander until they touch the growing cluster and
// stick. Tiny chance differences get amplified, so the cluster grows branching, coral-like arms with a fractal
// dimension near 2.5 in 3D. Colour shows the order particles arrived.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { rate: 40, sticky: 1, max: 5000, palette: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x06070c, cam: { radius: 30, posterRadius: 24, phi: 1.1, theta: 0.5, auto: 0.04 }, hemi: [0xdfe8ff, 0x202030, 1.0], sun: [0xffffff, 1.6, 10, 20, 8] });
  const MAX = 8000, mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.4, flatShading: true }), MAX); mesh.frustumCulled = false; st.scene.add(mesh);
  const G = 64, grid = new Uint8Array(G * G * G), O = G / 2; const id = (x, y, z) => ((x + O) * G + (y + O)) * G + (z + O);
  let parts = [], Rmax = 1; const m4 = new THREE.Matrix4(), c = new THREE.Color();
  function add(x, y, z) { grid[id(x, y, z)] = 1; const n = parts.length; parts.push([x, y, z]); Rmax = Math.max(Rmax, Math.hypot(x, y, z)); m4.makeRotationY(n).setPosition(x * 0.75, y * 0.75, z * 0.75); mesh.setMatrixAt(n, m4); const t = n / P.max; Math.round(P.palette) === 0 ? c.setHSL(0.55 + t * 0.35, 0.75, 0.6) : c.setHSL(0.02 + t * 0.12, 0.9, 0.55 + t * 0.2); mesh.setColorAt(n, c); mesh.count = parts.length; }
  function reset() { grid.fill(0); parts = []; Rmax = 1; add(0, 0, 0); }
  const near = (x, y, z) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dy && !dz) continue; const X = x + dx, Y = y + dy, Z = z + dz; if (Math.abs(X) < O && Math.abs(Y) < O && Math.abs(Z) < O && grid[id(X, Y, Z)]) return true; } return false; };
  function walker() { const R = Math.min(O - 3, Rmax + 4); const a = Math.random() * 6.283, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u); let x = Math.round(R * s * Math.cos(a)), y = Math.round(R * u), z = Math.round(R * s * Math.sin(a));
    for (let k = 0; k < 4000; k++) { const d = Math.floor(Math.random() * 6); if (d === 0) x++; else if (d === 1) x--; else if (d === 2) y++; else if (d === 3) y--; else if (d === 4) z++; else z--; if (Math.hypot(x, y, z) > R + 6) return false; if (near(x, y, z) && Math.random() < P.sticky) { add(x, y, z); return true; } } return false; }
  reset(); if (mode === 'poster') { while (parts.length < 2500) walker(); }
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; let acc = 0;
  return sim({ st, P, step(dt) { if (mode === 'poster') return; if (parts.length >= Math.min(MAX, P.max)) return; acc += dt * P.rate; let k = 0; while (acc > 1 && k++ < 300) { acc--; walker(); } mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; },
    action(a) { if (a === 'restart') reset(); if (a === 'fast') P.rate = 400; if (a === 'dense') P.sticky = 0.1; if (a === 'branchy') P.sticky = 1; if (a === 'ice') P.palette = 0; if (a === 'ember') P.palette = 1; },
    readouts: () => { const n = parts.length; const D = Rmax > 2 ? Math.log(n) / Math.log(Rmax) : 0; return [['Particles stuck', n.toLocaleString('en-US')], ['Cluster radius', fmt(Rmax, 1) + ' cells'], ['Estimated dimension', fmt(D, 2) + ' (≈ 2.5 for 3D DLA)'], ['Sticking chance', fmt(P.sticky * 100, 0) + '%'], ['Process', 'random walk + stick on contact']]; } });
}
