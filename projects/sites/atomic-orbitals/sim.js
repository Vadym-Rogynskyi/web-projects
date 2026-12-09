// Atomic Orbitals — where is the electron in a hydrogen atom? Quantum mechanics gives only probabilities: |ψ|².
// Points are sampled from the exact hydrogen wavefunctions (real orbitals) for each n, l, m; colour shows the sign
// of the wavefunction, which decides how orbitals combine into chemical bonds.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 3, l: 2, m: 0, pts: 20000, ...params };
  const st = stage(canvas, mode, { clear: 0x03030a, cam: { radius: 30, posterRadius: 22, phi: 1.2, theta: 0.6, auto: 0.05 }, hemi: false, sun: false });
  const { scene } = st; const MAX = 40000; const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cloud = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); cloud.frustumCulled = false; scene.add(cloud);
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(nuc);
  const fact = (k) => (k <= 1 ? 1 : k * fact(k - 1));
  const lag = (k, a, x) => { let L0 = 1, L1 = 1 + a - x; if (k === 0) return L0; for (let i = 1; i < k; i++) { const L2 = ((2 * i + 1 + a - x) * L1 - (i + a) * L0) / (i + 1); L0 = L1; L1 = L2; } return L1; };
  const R = (n, l, r) => { const rho = 2 * r / n; return Math.exp(-rho / 2) * Math.pow(rho, l) * lag(n - l - 1, 2 * l + 1, rho); };
  const Y = (l, m, x, y, z, r) => { x /= r; y /= r; z /= r; // real spherical harmonics up to l = 3 (unnormalised shapes)
    if (l === 0) return 1; if (l === 1) return [y, z, x][m + 1];
    if (l === 2) return [x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y][m + 2];
    return [y * (3 * x * x - y * y), x * y * z, y * (5 * z * z - 1), z * (5 * z * z - 3), x * (5 * z * z - 1), z * (x * x - y * y), x * (x * x - 3 * y * y)][m + 3]; };
  const NAMES = { 0: ['s'], 1: ['py', 'pz', 'px'], 2: ['dxy', 'dyz', 'dz²', 'dxz', 'dx²−y²'], 3: ['fy(3x²−y²)', 'fxyz', 'fyz²', 'fz³', 'fxz²', 'fz(x²−y²)', 'fx(x²−3y²)'] };
  let count = 0, rmax = 0, shown = '';
  function sample() {
    let n = Math.round(P.n), l = Math.min(Math.round(P.l), n - 1), m = Math.max(-l, Math.min(l, Math.round(P.m))); P.l = l; P.m = m;
    const ext = 2.2 * n * n + 6; let best = 0; for (let k = 0; k < 4000; k++) { const x = (Math.random() * 2 - 1) * ext, y = (Math.random() * 2 - 1) * ext, z = (Math.random() * 2 - 1) * ext, r = Math.hypot(x, y, z) + 1e-6, p = (R(n, l, r) * Y(l, m, x, y, z, r)) ** 2; if (p > best) best = p; }
    const target = Math.min(MAX, Math.round(P.pts)); count = 0; let tries = 0; rmax = 0; const S = 14 / ext;
    while (count < target && tries < 3e6) { tries++; const x = (Math.random() * 2 - 1) * ext, y = (Math.random() * 2 - 1) * ext, z = (Math.random() * 2 - 1) * ext, r = Math.hypot(x, y, z) + 1e-6, psi = R(n, l, r) * Y(l, m, x, y, z, r); if (Math.random() * best * 1.2 < psi * psi) { const o = count * 3; pos[o] = x * S; pos[o + 1] = z * S; pos[o + 2] = y * S; if (psi > 0) { col[o] = 0.35; col[o + 1] = 0.7; col[o + 2] = 1; } else { col[o] = 1; col[o + 1] = 0.45; col[o + 2] = 0.3; } count++; rmax = Math.max(rmax, r); } }
    pg.setDrawRange(0, count); pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; shown = n + NAMES[l][m + l];
  }
  sample();
  return sim({ st, P, set(k) { sample(); },
    action(a) { const pre = { s1: [1, 0, 0], p2: [2, 1, 0], d3: [3, 2, 0], f4: [4, 3, 0], s3: [3, 0, 0] }[a]; if (pre) { [P.n, P.l, P.m] = pre; sample(); } },
    readouts: () => [['Orbital', shown], ['Quantum numbers n, l, m', `${Math.round(P.n)}, ${Math.round(P.l)}, ${Math.round(P.m)}`], ['Energy', fmt(-13.6 / (P.n * P.n), 2) + ' eV'], ['Nodes (radial + angular)', `${Math.round(P.n) - Math.round(P.l) - 1} + ${Math.round(P.l)}`], ['Colour', 'blue ψ > 0, orange ψ < 0']] });
}
