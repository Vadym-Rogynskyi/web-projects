// Penguin Huddle — emperor penguins survive −40 °C Antarctic winds by huddling. Birds on the windward edge get cold,
// leave, and walk round to the sheltered side, so the huddle slowly drifts downwind and everyone takes turns
// inside. A simple rule-based model in the spirit of Waters et al. (2012) on a hexagonal grid.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 120, wind: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0xbcd0e0, sky: [[0, '#6a8aa8'], [1, '#dfe8f0']], cam: { radius: 22, posterRadius: 17, phi: 1.05, theta: 0.6, auto: 0.02 }, hemi: [0xffffff, 0x8aa0b8, 1.2], sun: [0xffffff, 0.9, -20, 30, 10], fog: [0xbcd0e0, 50, 140] });
  const { scene } = st;
  const ice = new THREE.Mesh(new THREE.CircleGeometry(200, 48), new THREE.MeshStandardMaterial({ color: 0xf0f6fa, roughness: 0.6 })); ice.rotation.x = -Math.PI / 2; scene.add(ice);
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.42, 0.9, 4, 10).translate(0, 0.85, 0), new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.6 }), 300), belly = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 12, 8).scale(1, 1.6, 0.6).translate(0, 0.8, 0.22), new THREE.MeshStandardMaterial({ color: 0xf6f2e8 }), 300), beak = new THREE.InstancedMesh(new THREE.ConeGeometry(0.08, 0.3, 6).rotateX(Math.PI / 2).translate(0, 1.6, 0.4), new THREE.MeshStandardMaterial({ color: 0xffa040 }), 300);
  [body, belly, beak].forEach((m) => { m.frustumCulled = false; scene.add(m); });
  const NS = 300, sp = new Float32Array(NS * 3); const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 })); snow.frustumCulled = false; scene.add(snow); for (let i = 0; i < NS * 3; i++) sp[i] = (Math.random() - 0.5) * 60;
  const H = (q, r) => [(q + r / 2) * 1.0, r * 0.866];
  let birds = [], occ = new Map(), moves = 0, drift = 0, t = 0; const key = (q, r) => q * 1000 + r;
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  function seed() { birds = []; occ.clear(); let ring = 0; const want = Math.round(P.n); const cells = [[0, 0]]; for (let k = 1; cells.length < want; k++) { let q = k, r = 0; for (const [dq, dr] of [[-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]]) for (let i = 0; i < k; i++) { cells.push([q, r]); q += dq; r += dr; } } cells.slice(0, want).forEach(([q, r]) => { const [x, z] = H(q, r); birds.push({ q, r, x, z, tx: x, tz: z, heat: 1, walk: 0 }); occ.set(key(q, r), birds.length - 1); }); moves = 0; drift = 0; }
  seed();
  const windDir = () => { const a = P.wind * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
  function exposure(b) { const [wx, wz] = windDir(); let e = 0; for (const [dq, dr] of NB) if (!occ.has(key(b.q + dq, b.r + dr))) { const [x1, z1] = H(dq, dr); e += Math.max(0, -(x1 * wx + z1 * wz)) + 0.15; } return e; }
  function step() {
    const [wx, wz] = windDir(); let worst = -1, wi = -1; birds.forEach((b, i) => { if (b.walk > 0) return; const e = exposure(b); if (e > worst) { worst = e; wi = i; } }); if (wi < 0 || worst < 0.5) return;
    const b = birds[wi]; let best = null, bs = -1e9; occ.forEach((i) => { const o = birds[i]; for (const [dq, dr] of NB) { const q = o.q + dq, r = o.r + dr; if (occ.has(key(q, r))) continue; let nb = 0; for (const [a, c] of NB) if (occ.has(key(q + a, r + c)) && !(q + a === b.q && r + c === b.r)) nb++; const [x, z] = H(q, r); const sc = nb * 2 + (x * wx + z * wz) * 0.3; if (sc > bs) { bs = sc; best = [q, r]; } } });
    if (!best) return; occ.delete(key(b.q, b.r)); b.q = best[0]; b.r = best[1]; occ.set(key(b.q, b.r), wi); const [x, z] = H(b.q, b.r); b.tx = x; b.tz = z; b.walk = 1; moves++;
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler();
  function draw(dt) { let cx = 0, cz = 0; birds.forEach((b) => { cx += b.x; cz += b.z; }); cx /= birds.length; cz /= birds.length; drift = Math.hypot(cx, cz); st.ctl.state.target = [cx, 0, cz];
    const [wx, wz] = windDir(); birds.forEach((b, i) => { const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); if (d > 0.02) { const s = Math.min(d, dt * 2.5); b.x += dx / d * s; b.z += dz / d * s; } else b.walk = 0; const yaw = d > 0.02 ? Math.atan2(dx, dz) : Math.atan2(-wx, -wz) + Math.PI; e.set(0, yaw, Math.sin(t * 10 + i) * 0.05 * (d > 0.02 ? 1 : 0)); qq.setFromEuler(e); m4.compose(new THREE.Vector3(b.x, 0, b.z), qq, new THREE.Vector3(1, 1, 1)); body.setMatrixAt(i, m4); belly.setMatrixAt(i, m4); beak.setMatrixAt(i, m4); }); [body, belly, beak].forEach((m) => { m.count = birds.length; m.instanceMatrix.needsUpdate = true; });
    for (let i = 0; i < NS; i++) { sp[i * 3] += wx * dt * 12; sp[i * 3 + 2] += wz * dt * 12; sp[i * 3 + 1] -= dt * 2; if (sp[i * 3 + 1] < 0 || Math.abs(sp[i * 3] - cx) > 30 || Math.abs(sp[i * 3 + 2] - cz) > 30) { sp[i * 3] = cx - wx * 28 + (Math.random() - 0.5) * 40; sp[i * 3 + 2] = cz - wz * 28 + (Math.random() - 0.5) * 40; sp[i * 3 + 1] = Math.random() * 12; } } snow.geometry.attributes.position.needsUpdate = true; }
  if (mode === 'poster') { for (let k = 0; k < 150; k++) { step(); birds.forEach((b) => { b.x = b.tx; b.z = b.tz; b.walk = 0; }); } } draw(0);
  let acc = 0;
  return sim({ st, P, set(k) { if (k === 'n') seed(); },
    action(a) { if (a === 'reset') seed(); if (a === 'turn') P.wind = (P.wind + 90) % 360; },
    step(dt) { if (mode === 'poster') return; t += dt; acc += dt * P.speed; while (acc > 0.25) { acc -= 0.25; step(); } draw(dt * P.speed); },
    readouts: () => [['Penguins', String(birds.length)], ['Repositioning moves', String(moves)], ['Huddle drift', fmt(drift, 1) + ' body widths downwind'], ['Air temperature', '−40 °C with wind'], ['Inside a tight huddle', 'can exceed +20 °C (measured)']] });
}
