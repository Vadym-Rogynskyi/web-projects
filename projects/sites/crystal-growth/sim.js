// Crystal Growth — diffusion-limited aggregation (Witten & Sander, 1981). Particles wander at random and freeze
// the moment they touch the cluster. Tips catch walkers before inner gaps can, so branches grow into a
// fractal; in 3D its dimension is about 2.5.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { stick: 1, rate: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 100, posterRadius: 72, phi: 1.1, theta: 0.6, auto: 0.06 }, hemi: [0xffffff, 0x202040, 0.8], sun: [0xffffff, 1.2, 30, 40, 20], fog: [0x05060c, 80, 180] });
  const { scene } = st; const S = 96, H = S / 2, MAX = mode === 'embed' ? 5000 : 9000;
  const grid = new Uint8Array(S * S * S); const id = (x, y, z) => ((x + H) * S + (y + H)) * S + (z + H);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 }), MAX); mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let n = 0, rmax = 1, sumR2 = 0; const rgAt = {};
  function add(x, y, z) { grid[id(x, y, z)] = 1; m4.makeTranslation(x, y, z); mesh.setMatrixAt(n, m4); col.setHSL(0.55 - 0.45 * Math.min(1, n / MAX), 0.8, 0.6); mesh.setColorAt(n, col); n++; mesh.count = n; const r = Math.sqrt(x * x + y * y + z * z); rmax = Math.max(rmax, r); sumR2 += r * r; if ((n & (n - 1)) === 0 && n >= 256) rgAt[n] = Math.sqrt(sumR2 / n); mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  function reset() { for (const k in rgAt) delete rgAt[k]; grid.fill(0); n = 0; rmax = 1; sumR2 = 0; mesh.count = 0; add(0, 0, 0); }
  const nb = (x, y, z) => grid[id(x + 1, y, z)] || grid[id(x - 1, y, z)] || grid[id(x, y + 1, z)] || grid[id(x, y - 1, z)] || grid[id(x, y, z + 1)] || grid[id(x, y, z - 1)];
  function walker() {
    const R0 = Math.min(H - 3, rmax + 4), Rk = Math.min(H - 2, rmax * 2 + 10);
    const u = Math.random() * 2 - 1, ph = Math.random() * 6.283, s = Math.sqrt(1 - u * u);
    let x = Math.round(R0 * s * Math.cos(ph)), y = Math.round(R0 * s * Math.sin(ph)), z = Math.round(R0 * u);
    for (let k = 0; k < 40000; k++) {
      const d = Math.floor(Math.random() * 6); if (d === 0) x++; else if (d === 1) x--; else if (d === 2) y++; else if (d === 3) y--; else if (d === 4) z++; else z--;
      if (x * x + y * y + z * z > Rk * Rk || Math.abs(x) >= H - 1 || Math.abs(y) >= H - 1 || Math.abs(z) >= H - 1) return false;
      if (!grid[id(x, y, z)] && nb(x, y, z) && Math.random() < P.stick) { add(x, y, z); return true; }
    }
    return false;
  }
  reset();
  if (mode === 'poster') { while (n < 5000) walker(); }
  const dim = () => { const ks = Object.keys(rgAt).map(Number).sort((a, b) => a - b); if (ks.length < 2) return 'measuring…'; const a = ks[ks.length - 2], b = ks[ks.length - 1]; return fmt(Math.log(b / a) / Math.log(rgAt[b] / rgAt[a]), 2); };
  return sim({
    st, P,
    set(k) { if (k === 'stick') reset(); },
    action(a) { if (a === 'reset') reset(); if (a === 'sticky') { P.stick = 1; reset(); } if (a === 'slippery') { P.stick = 0.05; reset(); } },
    step(dt) { if (mode === 'poster' || n >= MAX) return; const t0 = performance.now(); while (performance.now() - t0 < 10 * P.rate && n < MAX) walker(); },
    readouts: () => [
      ['Particles stuck', n.toLocaleString('en-US') + ' / ' + MAX.toLocaleString('en-US')],
      ['Sticking probability', fmt(P.stick, 2)],
      ['Cluster radius', fmt(rmax, 1) + ' cells'],
      ['Fractal dimension (estimate)', dim()],
      ['Expected for 3D DLA', '≈ 2.5'],
    ],
  });
}
