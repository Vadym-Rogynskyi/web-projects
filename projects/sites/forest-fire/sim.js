// Forest Fire — a percolation model. Each tree catches fire if a burning neighbour is next to it. Below a
// critical tree density (about 59% on a square grid) fires stay small; just above it they sweep the forest.
import { stage, sim, THREE, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { density: 0.6, regrow: 0, speed: 1, ...params };
  const N = mode === 'embed' ? 90 : 120; let cell = new Uint8Array(N * N); // 0 empty, 1 tree, 2 burning, 3 ash
  let burned = 0, trees0 = 0, fires = 0, steps = 0, active = 0;
  function plant() { const r = rand((Math.random() * 1e6) | 0); trees0 = 0; for (let i = 0; i < N * N; i++) { cell[i] = r() < P.density ? 1 : 0; trees0 += cell[i]; } burned = 0; steps = 0; }
  function ignite() { for (let y = 0; y < N; y++) if (cell[y * N] === 1) cell[y * N] = 2; fires++; } // light the whole west edge
  function step() {
    const nx = cell.slice(); active = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (cell[i] === 2) { nx[i] = 3; burned++; }
      else if (cell[i] === 1) { if ((x > 0 && cell[i - 1] === 2) || (x < N - 1 && cell[i + 1] === 2) || (y > 0 && cell[i - N] === 2) || (y < N - 1 && cell[i + N] === 2)) { nx[i] = 2; active++; } }
      else if (cell[i] === 3 && P.regrow > 0 && Math.random() < P.regrow * 0.002) nx[i] = 1;
    }
    cell = nx; steps++;
  }
  const st = stage(canvas, mode, { clear: 0x1a1612, cam: { radius: 120, posterRadius: 95, phi: 0.82, theta: 0.4, auto: 0.012 }, hemi: [0xfff2e0, 0x2a2016, 0.9], sun: [0xffe9c8, 1.6, -40, 80, 30], fog: [0x1a1612, 140, 300] });
  const { scene } = st;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(N + 6, N + 6), new THREE.MeshStandardMaterial({ color: 0x5a4a30, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 2.2, 6).translate(0, 1.1, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), N * N); trees.frustumCulled = false; scene.add(trees);
  const fireLight = new THREE.PointLight(0xff7a2a, 0, 120, 1.4); fireLight.position.y = 12; scene.add(fireLight);
  const m4 = new THREE.Matrix4(), c = new THREE.Color(), green = new THREE.Color(0x2f6b2a), flame = new THREE.Color(0xff7a1a), ash = new THREE.Color(0x3a3530);
  function draw() {
    let fx = 0, fz = 0, nf = 0;
    for (let i = 0; i < N * N; i++) {
      const x = i % N - N / 2, z = (i / N | 0) - N / 2, s = cell[i];
      if (s === 0) { m4.makeScale(0, 0, 0); trees.setMatrixAt(i, m4); continue; }
      const h = s === 3 ? 0.25 : s === 2 ? 1.1 + Math.random() * 0.3 : 0.9 + ((i * 7919) % 13) / 30;
      m4.makeScale(1, h, 1); m4.setPosition(x, 0, z); trees.setMatrixAt(i, m4); trees.setColorAt(i, s === 1 ? c.copy(green).offsetHSL(((i * 31) % 7) / 200, 0, 0) : s === 2 ? flame : ash);
      if (s === 2) { fx += x; fz += z; nf++; }
    }
    trees.instanceMatrix.needsUpdate = true; if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
    fireLight.intensity = Math.min(60, nf * 0.4); if (nf) fireLight.position.set(fx / nf, 12, fz / nf);
  }
  plant(); ignite(); for (let k = 0; k < (mode === 'poster' ? 60 : 1); k++) step(); draw();
  let acc = 0;
  return sim({
    st, P,
    set(k) { if (k === 'density') { plant(); ignite(); } },
    action(a) { if (a === 'replant') { plant(); ignite(); } if (a === 'ignite') ignite(); if (a === 'critical') { P.density = 0.593; plant(); ignite(); } },
    step(dt) { if (mode === 'poster') return; acc += dt * 20 * P.speed; let ch = false; while (acc >= 1) { step(); acc--; ch = true; } if (ch) draw(); },
    readouts: () => [
      ['Tree density', fmt(P.density * 100, 1) + '%'],
      ['Critical density (square grid)', '≈ 59.3%'],
      ['Forest burned', fmt(burned / Math.max(1, trees0) * 100, 1) + '%'],
      ['Trees burning now', String(active)],
      ['Steps', String(steps)],
    ],
  });
}
