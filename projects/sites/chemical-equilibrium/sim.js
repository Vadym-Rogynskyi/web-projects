// Chemical Equilibrium — 2 NO₂ (brown) ⇌ N₂O₄ (colourless). Pairs of NO₂ join when they meet; N₂O₄ splits apart
// at a rate that rises steeply with temperature. Both keep happening, so the mix settles to a balance, and
// Le Chatelier's principle shows up: heat → more brown NO₂; squeeze the box → more N₂O₄ (fewer molecules).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { temp: 320, size: 7, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0a08, cam: { radius: 28, posterRadius: 23, phi: 1.15, theta: 0.55, auto: 0.015 }, hemi: [0xffffff, 0x302820, 1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; let L = P.size;
  const boxG = new THREE.BoxGeometry(2, 2, 2); const box = new THREE.LineSegments(new THREE.EdgesGeometry(boxG), new THREE.LineBasicMaterial({ color: 0x8a7a5a })); scene.add(box);
  const tint = new THREE.Mesh(boxG, new THREE.MeshBasicMaterial({ color: 0x8a4a10, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.BackSide })); scene.add(tint);
  const MAX = 500; const mono = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc8641e, roughness: 0.3, emissive: 0x3a1500 }), MAX);
  const dim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe8eef8, roughness: 0.3 }), MAX); [mono, dim].forEach((m) => { m.frustumCulled = false; scene.add(m); });
  const N = 240; let ms = [];
  const rnd = () => (Math.random() * 2 - 1) * L * 0.95;
  function reset() { ms = []; for (let i = 0; i < N; i++) ms.push({ p: new THREE.Vector3(rnd(), rnd(), rnd()), v: new THREE.Vector3(), d: 0, a: Math.random() * 6 }); }
  const kd = () => 7e8 * Math.exp(-57200 / (8.314 * P.temp)) * 0.18; // N₂O₄ → 2 NO₂, ΔH ≈ +57 kJ/mol
  function step(dt) { L += (P.size - L) * Math.min(1, dt * 2); box.scale.setScalar(L); tint.scale.setScalar(L); const sp = Math.sqrt(P.temp / 300) * 3;
    ms.forEach((m) => { m.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(sp * (m.d ? 0.7 : 1)); m.p.addScaledVector(m.v, dt * 3); ['x', 'y', 'z'].forEach((a) => { if (m.p[a] > L) m.p[a] = 2 * L - m.p[a]; if (m.p[a] < -L) m.p[a] = -2 * L - m.p[a]; }); m.a += dt * 3; });
    const out = []; ms.forEach((m) => { if (m.d && Math.random() < kd() * dt) { const off = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.5); out.push({ p: m.p.clone().add(off), v: new THREE.Vector3(), d: 0, a: 0 }); m.d = 0; m.p.sub(off); } }); ms.push(...out);
    const grid = new Map(); ms.forEach((m) => { if (m.d) return; const k = Math.floor(m.p.x / 0.8) + ',' + Math.floor(m.p.y / 0.8) + ',' + Math.floor(m.p.z / 0.8); (grid.get(k) || grid.set(k, []).get(k)).push(m); });
    const dead = new Set(); grid.forEach((arr) => { for (let i = 0; i + 1 < arr.length; i += 2) { if (arr[i].p.distanceTo(arr[i + 1].p) < 0.7 && Math.random() < 0.6) { arr[i].d = 1; dead.add(arr[i + 1]); } } }); if (dead.size) ms = ms.filter((m) => !dead.has(m)); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), off = new THREE.Vector3();
  function draw() { let a = 0, b = 0; ms.forEach((m) => { if (!m.d) { if (a < MAX) { m4.makeTranslation(m.p.x, m.p.y, m.p.z); mono.setMatrixAt(a++, m4); } } else if (b + 1 < MAX) { off.set(Math.cos(m.a) * 0.3, Math.sin(m.a * 0.7) * 0.2, Math.sin(m.a) * 0.3); m4.makeTranslation(m.p.x + off.x, m.p.y + off.y, m.p.z + off.z); dim.setMatrixAt(b++, m4); m4.makeTranslation(m.p.x - off.x, m.p.y - off.y, m.p.z - off.z); dim.setMatrixAt(b++, m4); } });
    mono.count = a; dim.count = b; mono.instanceMatrix.needsUpdate = dim.instanceMatrix.needsUpdate = true; const f = a / Math.max(1, ms.length); tint.material.opacity = 0.04 + 0.3 * Math.min(1, a / (L * L * L) * 1.5); }
  const counts = () => { const n = ms.filter((m) => !m.d).length; return [n, ms.length - n]; };
  reset(); for (let i = 0; i < (mode === 'poster' ? 400 : 60); i++) step(0.03); draw();
  return sim({ st, P,
    step(dt) { if (mode === 'poster') return; step(dt); draw(); },
    action(a) { if (a === 'hot') P.temp = 380; if (a === 'cold') P.temp = 280; if (a === 'squeeze') P.size = 4.5; if (a === 'expand') P.size = 9; if (a === 'reset') reset(); },
    readouts: () => { const [n, d] = counts(), V = (2 * L) ** 3; return [['Temperature', fmt(P.temp, 0) + ' K'], ['NO₂ (brown)', String(n)], ['N₂O₄ (colourless)', String(d)], ['Share of NO₂', fmt(n / (n + 2 * d) * 100, 0) + '% of nitrogen'], ['Q = [N₂O₄]/[NO₂]² (model units)', fmt(d * V / Math.max(1, n * n), 2)]]; } });
}
