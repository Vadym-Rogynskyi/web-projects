// Dandelion — each seed hangs under a parachute of about 100 bristles. Air flowing through the gaps
// forms a stable ring vortex above it, which slows the fall so the wind can carry seeds far away.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { wind: 1, gust: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x9cc8ea, sky: [[0, '#5ea0d8'], [0.5, '#e2f0f8'], [1, '#4a6a30']], fog: [0xe2f0f8, 40, 140], cam: { radius: 14, posterRadius: 10.5, phi: 1.4, theta: 0.4, target: [3, 3, 0], auto: 0.012 }, hemi: [0xffffff, 0x4a6a30, 1.0], sun: [0xfff6e0, 1.8, 10, 20, 8] });
  const { scene } = st; const r = rand(6);
  const meadow = new THREE.Mesh(new THREE.CircleGeometry(200, 48), new THREE.MeshStandardMaterial({ color: 0x6a9a3a, roughness: 1 })); meadow.rotation.x = -Math.PI / 2; scene.add(meadow);
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.04, 0.6, 3), new THREE.MeshStandardMaterial({ color: 0x5a8a2a }), 3000); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 3000; i++) { m4.makeTranslation((r() - 0.5) * 40, 0.3, (r() - 0.5) * 40); grass.setMatrixAt(i, m4); } scene.add(grass);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 3, 8), new THREE.MeshStandardMaterial({ color: 0x5f8a3a })); stem.position.y = 1.5; scene.add(stem);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshStandardMaterial({ color: 0x8a7a50 })); head.position.y = 3; scene.add(head);
  // one seed model: seed, beak, pappus of bristles
  const seedProto = new THREE.Group();
  seedProto.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.12, 4, 6), new THREE.MeshStandardMaterial({ color: 0x5a4a30 })));
  const beak = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.45, 3), new THREE.MeshBasicMaterial({ color: 0xf4f4ee })); beak.position.y = 0.28; seedProto.add(beak);
  const bpos = []; for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2 * 7.7, el = 0.25 + (k % 9) / 9 * 0.9; const d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); bpos.push(0, 0.5, 0, d.x * 0.32, 0.5 + d.y * 0.32, d.z * 0.32); }
  const bristles = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); seedProto.add(bristles);
  const NS = 150, seeds = [];
  for (let i = 0; i < NS; i++) { const s = seedProto.clone(); const dir = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); s.position.copy(dir).multiplyScalar(0.18).add(new THREE.Vector3(0, 3, 0)); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); scene.add(s); seeds.push({ s, dir, free: false, v: new THREE.Vector3(), t: 0, landed: false }); }
  const vortex = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0x5fb4ff, transparent: true, opacity: 0.0 })); vortex.rotation.x = Math.PI / 2; scene.add(vortex);
  let clock = 0, released = 0, maxDist = 0, follow = null;
  const SINK = 0.33; // m/s typical terminal descent speed of a dandelion seed (scene unit = 1 m)
  function update(dt) {
    clock += dt; const w = P.wind * (1 + 0.6 * Math.sin(clock * 0.7) * P.gust + 0.4 * Math.sin(clock * 2.3) * P.gust);
    seeds.forEach((S, i) => {
      if (!S.free) { const loose = Math.random() < dt * 0.02 * w * w * (1 + i / NS); if (loose && w > 0.4) { S.free = true; released++; if (!follow) follow = S; } else return; }
      if (S.landed) return; S.t += dt;
      const target = new THREE.Vector3(w * 2.2 + Math.sin(clock * 1.7 + i) * 0.4 * P.gust, -SINK + Math.sin(clock * 2.1 + i * 1.3) * 0.25 * P.gust + (w > 1.4 ? 0.15 : 0), Math.cos(clock * 1.1 + i) * 0.4 * P.gust);
      S.v.lerp(target, dt * 2); S.s.position.addScaledVector(S.v, dt); S.s.quaternion.slerp(new THREE.Quaternion(), dt * 2); // parachute turns upright
      if (S.s.position.y < 0.15) { S.landed = true; S.s.position.y = 0.15; }
      const d = Math.hypot(S.s.position.x, S.s.position.z); if (d > maxDist) maxDist = d;
    });
    if (follow && !follow.landed) { vortex.position.copy(follow.s.position).y += 0.8; vortex.material.opacity = 0.35 + 0.15 * Math.sin(clock * 8); } else vortex.material.opacity = 0;
  }
  if (mode === 'poster') { P.wind = 1.4; for (let k = 0; k < 160; k++) update(1 / 30); P.wind = 1; } else for (let k = 0; k < 30; k++) update(1 / 30);
  return sim({
    st, P,
    action(a) { if (a === 'blow') { for (let k = 0; k < 40; k++) { const S = seeds.find((s) => !s.free); if (S) { S.free = true; released++; S.v.set(2 + Math.random(), 1 + Math.random(), (Math.random() - 0.5) * 2); if (!follow) follow = S; } } } if (a === 'reset') { seeds.forEach((S) => { S.free = false; S.landed = false; S.t = 0; S.v.set(0, 0, 0); S.s.position.copy(S.dir).multiplyScalar(0.18).add(new THREE.Vector3(0, 3, 0)); S.s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), S.dir); }); released = 0; maxDist = 0; follow = null; } },
    step(dt) { if (mode !== 'poster') update(dt); if (follow && !follow.landed) { const tg = st.ctl.state.target; const p = follow.s.position; tg[0] += (p.x - tg[0]) * 0.02; tg[1] += (p.y - tg[1]) * 0.02; tg[2] += (p.z - tg[2]) * 0.02; } },
    readouts: () => [
      ['Wind', fmt(P.wind * 2.2, 1) + ' m/s'],
      ['Seeds released', `${released} of ${NS}`],
      ['Farthest seed', fmt(maxDist, 1) + ' m'],
      ['Falling speed in still air', `~${SINK} m/s`],
      ['Bristles per parachute', '~100'],
    ],
  });
}
