// The Ising model of a magnet: a 3D lattice of spins, each up or down, preferring to match its neighbours. Heat
// flips spins at random (Metropolis algorithm: accept a flip with probability e^(−ΔE/kT)). Below the critical
// temperature (≈ 4.51 in these units for a 3D cubic lattice) huge aligned domains form; above it, order melts.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { T: 3.5, field: 0, speed: 1, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08080e, cam: { radius: 30, posterRadius: 24, phi: 1.05, theta: 0.6, auto: 0.03 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.4, 10, 20, 8] });
  const L = 16, N = L * L * L; const s = new Int8Array(N).map(() => (Math.random() < 0.5 ? 1 : -1));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), N); mesh.frustumCulled = false; st.scene.add(mesh);
  const id = (x, y, z) => (((x + L) % L) * L + ((y + L) % L)) * L + ((z + L) % L); const m4 = new THREE.Matrix4(), c = new THREE.Color(); let T = 0, M = 0, E = 0;
  for (let x = 0; x < L; x++) for (let y = 0; y < L; y++) for (let z = 0; z < L; z++) { m4.makeTranslation((x - L / 2 + 0.5) * 1.1, (y - L / 2 + 0.5) * 1.1, (z - L / 2 + 0.5) * 1.1); mesh.setMatrixAt(id(x, y, z), m4); }
  function sweep() { for (let k = 0; k < N; k++) { const x = Math.floor(Math.random() * L), y = Math.floor(Math.random() * L), z = Math.floor(Math.random() * L), i = id(x, y, z); const nb = s[id(x + 1, y, z)] + s[id(x - 1, y, z)] + s[id(x, y + 1, z)] + s[id(x, y - 1, z)] + s[id(x, y, z + 1)] + s[id(x, y, z - 1)]; const dE = 2 * s[i] * (nb + P.field); if (dE <= 0 || Math.random() < Math.exp(-dE / P.T)) s[i] = -s[i]; } }
  function draw() { M = 0; E = 0; for (let x = 0; x < L; x++) for (let y = 0; y < L; y++) for (let z = 0; z < L; z++) { const i = id(x, y, z); M += s[i]; E -= s[i] * (s[id(x + 1, y, z)] + s[id(x, y + 1, z)] + s[id(x, y, z + 1)]); const edge = x === 0 || y === 0 || z === 0 || x === L - 1 || y === L - 1 || z === L - 1; mesh.setColorAt(i, edge ? (s[i] > 0 ? c.setHex(0xff5a4a) : c.setHex(0x3a7aff)) : (s[i] > 0 ? c.setHex(0x40201c) : c.setHex(0x141c30))); } mesh.instanceColor.needsUpdate = true; M /= N; E /= N; }
  if (mode === 'poster') { P.T = 4.2; for (let k = 0; k < 40; k++) sweep(); } draw();
  return sim({ st, P, set(k) { if (k === 'T') P.auto = 0; }, step(dt) { if (mode === 'poster') return; T += dt; if (P.auto) P.T = 4.6 + 2.2 * Math.sin(T * 0.08); const n = Math.max(1, Math.round(P.speed * 2)); for (let k = 0; k < n; k++) sweep(); draw(); },
    action(a) { if (a === 'cold') { P.auto = 0; P.T = 2.5; } if (a === 'critical') { P.auto = 0; P.T = 4.51; } if (a === 'hot') { P.auto = 0; P.T = 8; } if (a === 'field') P.field = P.field ? 0 : 0.4; if (a === 'shuffle') { for (let i = 0; i < N; i++) s[i] = Math.random() < 0.5 ? 1 : -1; } if (a === 'sweep') P.auto = 1; },
    readouts: () => [['Temperature kT/J', fmt(P.T, 2) + (P.T < 4.51 ? ' (below Tc)' : ' (above Tc)')], ['Magnetisation', fmt(M, 3)], ['Energy per spin', fmt(E, 3)], ['Critical temperature', '≈ 4.51 (3D cubic lattice)'], ['Spins', N.toLocaleString('en-US') + ' (16³, periodic)'], ['External field', fmt(P.field, 2)]] });
}
