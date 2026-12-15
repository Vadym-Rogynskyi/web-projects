// Groundwater: rain soaks into an aquifer and the water table (blue surface) slopes toward the river, where water seeps
// out. Water moves by Darcy's law — downhill on the water table, faster through permeable sand. Switch the well on and
// pumping draws a cone of depression around it; pump too hard and the river starts leaking into the aquifer instead.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField } from '../kit/field.js';
export async function create(canvas, { params, mode }) {
  const P = { rain: 1, pumping: 0, permeability: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0b1018, cam: { radius: 34, posterRadius: 28, phi: 1.0, theta: 0.6, auto: 0.025, target: [0, 1, 0] }, hemi: [0xffffff, 0x334, 1.2], sun: [0xffffff, 1.4, 10, 20, 8] });
  const N = 48, SZ = 26, S = SZ / 2; const { scene } = st;
  const ground = heightField(N, SZ, { rough: 0.9 }); ground.material.wireframe = true; ground.material.transparent = true; ground.material.opacity = 0.3; scene.add(ground);
  const wt = heightField(N, SZ, { rough: 0.2 });  scene.add(wt);
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(SZ, 9, SZ)), new THREE.LineBasicMaterial({ color: 0x5a6a88 })); box.position.y = 0.5; scene.add(box);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(SZ, 0.6, SZ), new THREE.MeshStandardMaterial({ color: 0x4a3a30 })); bed.position.y = -4; scene.add(bed);
  const river = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, SZ), new THREE.MeshStandardMaterial({ color: 0x3a9aff, emissive: 0x0a3a6a })); river.position.set(S - 0.8, 0.1, 0); scene.add(river);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 9, 12), new THREE.MeshStandardMaterial({ color: 0xc0c8d8, metalness: 0.6 })); scene.add(well);
  const surf = (u, v) => 2.6 + (1 - (u + 1) / 2) * 1.6 + Math.sin(v * 3 + u * 2) * 0.35; const wi = 16, wj = 24; well.position.set(-S + wi / (N - 1) * SZ, 0.5, -S + wj / (N - 1) * SZ);
  let h = new Float32Array(N * N), h2 = new Float32Array(N * N); const K = (i) => (i > N * 0.35 && i < N * 0.5 ? 0.25 : 1);  // a clay lens
  function reset() { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = 0.5 + (1 - i / N) * 1.5; }
  const NP = 500, pp = []; const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: 0xbfe8ff }), NP); pts.frustumCulled = false; scene.add(pts);
  for (let n = 0; n < NP; n++) pp.push([Math.random() * (N - 1), Math.random() * (N - 1), Math.random()]);
  let inflow = 0, outflowR = 0, wellDraw = 0, minH = 0;
  function step(dt) { const D = 0.18 * P.permeability, rch = 0.00022 * P.rain; outflowR = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (i === N - 1) { h2[k] = 0.4; continue; } const l = h[j * N + Math.max(0, i - 1)], r = h[j * N + i + 1], u = h[Math.max(0, j - 1) * N + i], d = h[Math.min(N - 1, j + 1) * N + i]; h2[k] = h[k] + D * K(i) * (l + r + u + d - 4 * h[k]) + rch; if (i === N - 2) outflowR += (h[k] - 0.4) * D; }
    const pump = P.pumping * 0.09; wellDraw = Math.min(pump, Math.max(0, h2[wj * N + wi] + 3.5)); h2[wj * N + wi] -= wellDraw; for (let k = 0; k < N * N; k++) h2[k] = Math.max(-3.6, Math.min(surf(((k % N) / (N - 1)) * 2 - 1, (Math.floor(k / N) / (N - 1)) * 2 - 1) - 0.05, h2[k])); [h, h2] = [h2, h]; inflow = rch * N * N; minH = h[wj * N + wi]; }
  const m4 = new THREE.Matrix4();
  function particles(dt) { pp.forEach((p, n) => { const i = Math.max(1, Math.min(N - 2, Math.round(p[0]))), j = Math.max(1, Math.min(N - 2, Math.round(p[1]))), k = j * N + i; const gx = h[k + 1] - h[k - 1], gy = h[k + N] - h[k - N]; const v = 6 * P.permeability * K(i); p[0] -= gx * v * dt * 4; p[1] -= gy * v * dt * 4; const nearWell = Math.hypot(p[0] - wi, p[1] - wj) < 0.8 && P.pumping > 0.05; if (p[0] >= N - 1.2 || p[0] < 0 || p[1] < 0 || p[1] > N - 1 || nearWell || Math.random() < 0.002) { p[0] = Math.random() * (N - 6); p[1] = Math.random() * (N - 1); p[2] = Math.random(); } const hh = h[Math.round(Math.min(N - 1, Math.max(0, p[1]))) * N + Math.round(Math.min(N - 1, Math.max(0, p[0])))]; const y = -3.6 + (hh + 3.6) * p[2]; m4.makeTranslation(-S + p[0] / (N - 1) * SZ, y, -S + p[1] / (N - 1) * SZ); pts.setMatrixAt(n, m4); }); pts.instanceMatrix.needsUpdate = true; }
  function draw() { ground.fill((i, j, u, v) => [surf(u, v), 0.45, 0.62, 0.3]); wt.fill((i, j) => { const k = j * N + i; const z = h[k]; const t = Math.max(0, Math.min(1, (z + 1) / 4)); return [z, 0.1, 0.35 + t * 0.3, 0.8 + t * 0.2]; }); }
  reset(); for (let k = 0; k < (mode === 'poster' ? 1500 : 600); k++) step(1); draw(); particles(0);
  return sim({ st, P, step(dt) { if (mode === 'poster') return; const n = Math.round(6 * P.speed); for (let k = 0; k < n; k++) step(1); draw(); particles(Math.min(dt, 0.05) * P.speed); },
    action(a) { if (a === 'pump') P.pumping = 1; if (a === 'overpump') P.pumping = 3; if (a === 'off') P.pumping = 0; if (a === 'drought') P.rain = 0.1; if (a === 'wet') P.rain = 2.5; if (a === 'reset') { reset(); P.pumping = 0; P.rain = 1; } },
    readouts: () => [['Rain recharge', fmt(P.rain, 1) + '×'], ['Well pumping', P.pumping > 0.05 ? fmt(P.pumping, 1) + '×' : 'off'], ['Water level at well', fmt(minH, 2) + ' m'], ['River exchange', outflowR > 0 ? 'aquifer feeds river' : 'river leaks into aquifer'], ['Clay lens', 'slows flow (blue band)'], ['Law', 'Darcy: q = −K ∇h']] });
}
