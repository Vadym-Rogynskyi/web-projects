// Lagrange Points — in the frame rotating with two orbiting bodies, five points where gravity and the
// centrifugal effect balance. The surface shows the effective potential; L4 and L5, at equilateral triangles,
// are stable when the mass ratio is below 0.0385 and particles there trace "tadpole" orbits.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { mu: 0.01, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 34, posterRadius: 27, phi: 0.75, theta: 0.5, auto: 0.02 }, hemi: [0xffffff, 0x101020, 0.8], sun: [0xffffff, 1, 10, 30, 10], starsN: 1500, starsR: 150 });
  const { scene } = st; const SC = 10, N = 160, EXT = 1.8;
  const geo = new THREE.PlaneGeometry(EXT * 2 * SC, EXT * 2 * SC, N, N); geo.rotateX(-Math.PI / 2); const col = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const surf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); scene.add(surf);
  const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x5f7fbf, wireframe: true, transparent: true, opacity: 0.08 })); scene.add(wire);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a })), b2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshStandardMaterial({ color: 0x4a8aff, emissive: 0x102040 })); scene.add(b1, b2);
  const Ls = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: i < 3 ? 0xff7a5c : 0x7fffb0 })); scene.add(m); Ls.push(m); }
  const phi = (x, y, mu) => { const r1 = Math.hypot(x + mu, y) + 0.04, r2 = Math.hypot(x - 1 + mu, y) + 0.04; return -(1 - mu) / r1 - mu / r2 - 0.5 * (x * x + y * y); };
  const H = (v) => Math.max(-6, (v + 1.5) * 9); let L = [];
  function solveL(mu) {
    const fx = (x) => { const d = 1e-5; return (phi(x + d, 0, mu) - phi(x - d, 0, mu)) / (2 * d); };
    const root = (a, b) => { for (let k = 0; k < 80; k++) { const m = (a + b) / 2; Math.sign(fx(m)) === Math.sign(fx(a)) ? (a = m) : (b = m); } return (a + b) / 2; };
    return [[root(-mu + 0.06, 1 - mu - 0.06), 0], [root(1 - mu + 0.06, 1.8), 0], [root(-1.8, -mu - 0.06), 0], [0.5 - mu, Math.sqrt(3) / 2], [0.5 - mu, -Math.sqrt(3) / 2]];
  }
  let parts = [];
  function build() {
    const mu = P.mu, pa = geo.attributes.position, c = new THREE.Color();
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) / SC, y = -pa.getZ(i) / SC, v = phi(x, y, mu), h = H(v); pa.setY(i, h * 0.6); c.setHSL(0.62 - Math.min(0.6, Math.max(0, (h + 6) / 14 * 0.6)), 0.7, 0.45); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    pa.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    b1.position.set(-mu * SC, H(-3) * 0.6 + 1, 0); b2.position.set((1 - mu) * SC, 0.6 * H(phi(1 - mu + 0.05, 0, mu)) + 0.5, 0);
    L = solveL(mu); L.forEach(([x, y], i) => Ls[i].position.set(x * SC, H(phi(x, y, mu)) * 0.6 + 0.8, -y * SC));
    parts.forEach((p) => scene.remove(p.m)); parts = [];
    for (let k = 0; k < 6; k++) { const [x, y] = L[3]; const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(m); const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1500 * 3), 3)); const tl = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0x7fffb0, transparent: true, opacity: 0.6 })); tl.frustumCulled = false; scene.add(tl); parts.push({ m, tl, s: [x + 0.02 * k - 0.05, y - 0.01 * k, 0, 0], n: 0 }); }
    parts.forEach((p) => scene.add(p.tl));
  }
  const acc = (x, y, vx, vy, mu) => { const d = 1e-5, gx = -(phi(x + d, y, mu) - phi(x - d, y, mu)) / (2 * d), gy = -(phi(x, y + d, mu) - phi(x, y - d, mu)) / (2 * d); return [gx + 2 * vy, gy - 2 * vx]; };
  function update(dt) { const mu = P.mu, n = 40, h = dt * 0.8 * P.speed / n; for (const p of parts) { let [x, y, vx, vy] = p.s; for (let k = 0; k < n; k++) { const [ax, ay] = acc(x, y, vx, vy, mu); vx += ax * h; vy += ay * h; x += vx * h; y += vy * h; } p.s = [x, y, vx, vy]; const wy = H(Math.max(-3, phi(x, y, mu))) * 0.6 + 0.3; p.m.position.set(x * SC, wy, -y * SC); const a = p.tl.geometry.attributes.position, i = p.n % 1500; a.setXYZ(i, x * SC, wy, -y * SC); p.n++; p.tl.geometry.setDrawRange(0, Math.min(p.n, 1500)); a.needsUpdate = true; } }
  build(); for (let i = 0; i < (mode === 'poster' ? 900 : 1); i++) update(1 / 30);
  return sim({ st, P, set(k) { if (k === 'mu') build(); },
    action(a) { if (a === 'sunjup') { P.mu = 0.000954; build(); } if (a === 'earthmoon') { P.mu = 0.01215; build(); } if (a === 'unstable') { P.mu = 0.06; build(); } if (a === 'reset') build(); },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Mass ratio μ', fmt(P.mu, 5)], ['L1 / L2 from the small body', fmt((1 - P.mu - L[0][0]), 3) + ' / ' + fmt(L[1][0] - (1 - P.mu), 3) + ' × separation'], ['L4 / L5', P.mu < 0.0385 ? 'stable (μ < 0.0385)' : 'unstable'], ['Earth–Moon μ', '0.01215'], ['Sun–Jupiter μ', '0.00095 (Trojan asteroids)']] });
}
