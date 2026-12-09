// Buffon's Needle — drop needles of length l on a floor with lines d apart (l ≤ d). The chance a needle crosses a
// line is 2l/(πd), so counting crossings estimates π: π ≈ 2·l·N / (d·hits). Georges-Louis Leclerc de Buffon, 1777.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { len: 0.8, rate: 20, ...params };
  const st = stage(canvas, mode, { clear: 0x14100c, cam: { radius: 28, posterRadius: 22, phi: 0.7, theta: 0.3, auto: 0.02 }, hemi: [0xfff2dc, 0x302418, 1], sun: [0xfff2dc, 1.4, 10, 30, 10] });
  const { scene } = st; const D = 2, W = 24, MAX = 3000;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshStandardMaterial({ color: 0xc89a6a, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  for (let x = -W / 2; x <= W / 2 + 1e-6; x += D) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, W), new THREE.MeshBasicMaterial({ color: 0x3a2414 })); l.position.set(x, 0.01, 0); scene.add(l); }
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.3 }), MAX); mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh);
  let n = 0, hits = 0, falling = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cH = new THREE.Color(0xff5c5c), cM = new THREE.Color(0xd8e0ea);
  function land(x, z, th) { const L = P.len * D, x1 = x - Math.cos(th) * L / 2, x2 = x + Math.cos(th) * L / 2, hit = Math.floor((x1 + W / 2) / D) !== Math.floor((x2 + W / 2) / D); if (hit) hits++; const i = n % MAX; e.set(0, -th, Math.PI / 2); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0.04, z), q, new THREE.Vector3(1, L, 1)); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, hit ? cH : cM); n++; mesh.count = Math.min(n, MAX); mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
  const drop = () => falling.push({ x: (Math.random() - 0.5) * (W - 4), z: (Math.random() - 0.5) * (W - 2), th: Math.random() * Math.PI, y: 6 + Math.random() * 3, spin: (Math.random() - 0.5) * 8, m: null });
  const fm = new THREE.InstancedMesh(mesh.geometry, mesh.material, 200); fm.frustumCulled = false; scene.add(fm);
  function reset() { n = hits = 0; mesh.count = 0; falling = []; }
  if (mode === 'poster') for (let k = 0; k < 1500; k++) land((Math.random() - 0.5) * (W - 4), (Math.random() - 0.5) * (W - 2), Math.random() * Math.PI);
  let acc = 0;
  return sim({ st, P, set(k) { if (k === 'len') reset(); },
    action(a) { if (a === 'reset') reset(); if (a === 'thousand') for (let k = 0; k < 1000; k++) land((Math.random() - 0.5) * (W - 4), (Math.random() - 0.5) * (W - 2), Math.random() * Math.PI); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.rate; while (acc >= 1 && falling.length < 200) { drop(); acc--; }
      falling.forEach((f) => { f.y -= dt * 14; f.th += f.spin * dt; }); falling = falling.filter((f) => { if (f.y <= 0.05) { land(f.x, f.z, f.th); return false; } return true; });
      fm.count = falling.length; falling.forEach((f, i) => { e.set(f.spin * f.y * 0.2, -f.th, Math.PI / 2); q.setFromEuler(e); m4.compose(new THREE.Vector3(f.x, f.y, f.z), q, new THREE.Vector3(1, P.len * D, 1)); fm.setMatrixAt(i, m4); }); fm.instanceMatrix.needsUpdate = true; },
    readouts: () => { const est = hits ? 2 * P.len * n / hits : 0; return [['Needles dropped', n.toLocaleString('en-US')], ['Crossing a line (red)', hits.toLocaleString('en-US')], ['Estimate of π', hits ? fmt(est, 4) : '—'], ['Error', hits ? fmt(Math.abs(est - Math.PI), 4) : '—'], ['Expected crossing chance', fmt(2 * P.len / Math.PI * 100, 1) + '%']]; } });
}
