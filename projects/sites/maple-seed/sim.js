// Maple Seeds — a maple samara spins like a helicopter blade as it falls. The spinning wing creates a leading-edge
// vortex that generates lift, slowing the fall to about 1 m/s instead of several, so wind carries the seed farther
// from its parent tree. Seeds here fall at a set terminal speed while drifting with the wind.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { wind: 3, height: 15, spin: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x9ac8e8, sky: [[0, '#5a9ad8'], [1, '#d8ecf8']], cam: { radius: 40, posterRadius: 30, phi: 1.25, theta: 0.9, target: [8, 7, 0], auto: 0.02 }, hemi: [0xffffff, 0x5a7a3a, 1.1], sun: [0xfff2dc, 1.4, 20, 40, 10], fog: [0x9ac8e8, 60, 160] });
  const { scene } = st;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 48), new THREE.MeshStandardMaterial({ color: 0x5a8a3a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 14, 10), new THREE.MeshStandardMaterial({ color: 0x5a3a22 })); trunk.position.y = 7; scene.add(trunk);
  for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + Math.random() * 1.5, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.02 + Math.random() * 0.06, 0.75, 0.42), flatShading: true })); b.position.set((Math.random() - 0.5) * 7, 13 + Math.random() * 5, (Math.random() - 0.5) * 7); scene.add(b); }
  const seedGeo = new THREE.BufferGeometry(); seedGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1.4, 0.05, 0.25, 1.5, 0, -0.15, 0, 0, 0, 1.5, 0, -0.15, 0.3, 0, -0.18], 3)); seedGeo.computeVertexNormals();
  const NS = 60, spin = new THREE.InstancedMesh(seedGeo, new THREE.MeshStandardMaterial({ color: 0xc89a4a, side: THREE.DoubleSide }), NS), nut = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshStandardMaterial({ color: 0x7a5a2a }), NS); spin.frustumCulled = nut.frustumCulled = false; scene.add(spin, nut);
  const landed = new THREE.InstancedMesh(new THREE.CircleGeometry(0.25, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a }), 2000); landed.count = 0; landed.frustumCulled = false; scene.add(landed);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff5c5c })); scene.add(ball); let bp = null;
  let seeds = [], dists = [], acc = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const vt = () => P.spin >= 0.5 ? 1.0 : 4.5; // m/s terminal speed: spinning samara vs tumbling/no wing (approx.)
  function spawn() { seeds.push({ x: (Math.random() - 0.5) * 6, y: P.height + Math.random() * 2, z: (Math.random() - 0.5) * 6, a: Math.random() * 6, gust: Math.random() * 6 }); if (seeds.length > NS) seeds.shift(); }
  function update(dt) {
    acc += dt * 1.5; while (acc >= 1) { acc--; spawn(); }
    if (!bp) bp = { x: 0, y: P.height, z: 0, vy: 0 }; bp.vy -= 9.81 * dt * 0.5; bp.vy = Math.max(bp.vy, -12); bp.y += bp.vy * dt; bp.x += P.wind * dt * 0.2; if (bp.y <= 0.2) bp = null; else ball.position.set(bp.x, bp.y, bp.z);
    seeds = seeds.filter((s) => { s.y -= vt() * dt * 2; s.x += (P.wind + Math.sin(s.gust + s.y) * 0.8) * dt * 2; s.z += Math.cos(s.gust + s.y * 0.7) * 0.5 * dt * 2; s.a += dt * (P.spin >= 0.5 ? 18 : 3); if (s.y <= 0.05) { const i = landed.count % 2000; m4.makeTranslation(s.x, 0.03, s.z); landed.setMatrixAt(i, m4); landed.count = Math.min(2000, landed.count + 1); landed.instanceMatrix.needsUpdate = true; dists.push(Math.hypot(s.x, s.z)); if (dists.length > 500) dists.shift(); return false; } return true; });
    seeds.forEach((s, i) => { e.set(P.spin >= 0.5 ? 0.25 : s.a, s.a, P.spin >= 0.5 ? 0 : s.a * 0.7); q.setFromEuler(e); m4.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(1, 1, 1)); spin.setMatrixAt(i, m4); nut.setMatrixAt(i, m4); }); spin.count = nut.count = seeds.length; spin.instanceMatrix.needsUpdate = nut.instanceMatrix.needsUpdate = true;
  }
  for (let i = 0; i < (mode === 'poster' ? 600 : 1); i++) update(1 / 30);
  const tFall = () => P.height / vt();
  return sim({ st, P, set(k) { if (k === 'spin' || k === 'wind') { landed.count = 0; dists = []; } },
    action(a) { if (a === 'calm') P.wind = 0; if (a === 'breeze') P.wind = 5; if (a === 'nowing') P.spin = 0; if (a === 'wing') P.spin = 1; landed.count = 0; dists = []; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Falling speed', fmt(vt(), 1) + ' m/s ' + (P.spin >= 0.5 ? '(spinning wing)' : '(no lift)')], ['Time to fall ' + fmt(P.height, 0) + ' m', fmt(tFall(), 1) + ' s'], ['Expected drift', fmt(P.wind * tFall(), 0) + ' m'], ['Average landing distance', dists.length ? fmt(dists.reduce((s, d) => s + d, 0) / dists.length * 1, 1) + ' m' : '—'], ['Red ball', 'a dropped stone for comparison']] });
}
