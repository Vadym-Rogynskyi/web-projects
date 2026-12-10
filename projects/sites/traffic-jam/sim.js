// Traffic Jam — the Nagel–Schreckenberg model: cars on a ring road speed up, keep a safe gap and occasionally
// brake at random. Above a critical density, those small random brakings grow into "phantom" jams that drift
// backwards against the traffic, with no accident or bottleneck at all.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { density: 0.22, brake: 0.25, vmax: 5, speed: 6, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0c12, cam: { radius: 38, posterRadius: 32, phi: 0.85, theta: 0.4, target: [0, 0, 0], auto: 0.01 }, hemi: [0xffffff, 0x202830, 1.1], sun: [0xffffff, 1.4, 10, 30, 20] });
  const { scene } = st; const L = 300, R = L / (2 * Math.PI) * 0.4;
  const road = new THREE.Mesh(new THREE.RingGeometry(R - 1.3, R + 1.3, 200), new THREE.MeshStandardMaterial({ color: 0x2a2e38, side: THREE.DoubleSide })); road.rotation.x = -Math.PI / 2; scene.add(road);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(R + 12, 64), new THREE.MeshStandardMaterial({ color: 0x1a2a1e })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
  const MAX = L; const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.45, 0.32).translate(0, 0.25, 0), new THREE.MeshStandardMaterial({ roughness: 0.4 }), MAX); cars.frustumCulled = false; scene.add(cars);
  const HN = 120;
  const tex = document.createElement('canvas'); tex.width = L; tex.height = HN; const tg = tex.getContext('2d'); tg.fillStyle = '#0a0c12'; tg.fillRect(0, 0, L, HN); const ct = new THREE.CanvasTexture(tex); ct.magFilter = THREE.NearestFilter;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(R * 1.3, R * 1.3 * HN / L * 2.2), new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: 0.95 })); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 0.05, 0); scene.add(sheet);
  let pos = [], vel = [], tAcc = 0, flow = 0, ticks = 0;
  function reset() { const n = Math.max(1, Math.round(P.density * L)); const s = new Set(); while (s.size < n) s.add(Math.floor(Math.random() * L)); pos = [...s].sort((a, b) => a - b); vel = pos.map(() => Math.floor(Math.random() * P.vmax)); flow = 0; ticks = 0; tg.fillStyle = '#0a0c12'; tg.fillRect(0, 0, L, HN); }
  function tick() { const n = pos.length; const vm = Math.round(P.vmax); for (let i = 0; i < n; i++) { const gap = (pos[(i + 1) % n] - pos[i] - 1 + L) % L; let v = Math.min(vel[i] + 1, vm); v = Math.min(v, gap); if (v > 0 && Math.random() < P.brake) v--; vel[i] = v; } let moved = 0; for (let i = 0; i < n; i++) { pos[i] = (pos[i] + vel[i]) % L; moved += vel[i]; } const o = pos.map((p, i) => [p, vel[i]]).sort((a, b) => a[0] - b[0]); pos = o.map((q) => q[0]); vel = o.map((q) => q[1]); flow += moved / L; ticks++;
    tg.drawImage(tex, 0, 0, L, HN - 1, 0, 1, L, HN - 1); tg.fillStyle = '#0a0c12'; tg.fillRect(0, 0, L, 1); pos.forEach((p, i) => { tg.fillStyle = vel[i] === 0 ? '#ff3a4a' : vel[i] < 3 ? '#ffb03a' : '#5affb0'; tg.fillRect(p, 0, 1, 1); }); ct.needsUpdate = true; }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  function draw() { cars.count = pos.length; pos.forEach((p, i) => { const a = p / L * Math.PI * 2; q.setFromAxisAngle(up, -a); m4.compose(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R), q, new THREE.Vector3(1, 1, 1)); m4.multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)); cars.setMatrixAt(i, m4); col.set(vel[i] === 0 ? 0xff3a4a : vel[i] < 3 ? 0xffb03a : 0x5affb0); cars.setColorAt(i, col); }); cars.instanceMatrix.needsUpdate = true; if (cars.instanceColor) cars.instanceColor.needsUpdate = true; }
  reset(); for (let i = 0; i < (mode === 'poster' ? 200 : 40); i++) tick(); draw();
  return sim({ st, P, set(k) { if (k === 'density') reset(); },
    step(dt) { if (mode === 'poster') return; tAcc += dt * P.speed; while (tAcc > 1) { tAcc--; tick(); } draw(); },
    action(a) { if (a === 'light') { P.density = 0.08; reset(); } if (a === 'critical') { P.density = 0.18; reset(); } if (a === 'heavy') { P.density = 0.4; reset(); } if (a === 'calm') P.brake = 0.02; },
    readouts: () => { const n = pos.length, stopped = vel.filter((v) => v === 0).length, mean = vel.reduce((a, b) => a + b, 0) / Math.max(1, n); return [['Cars', String(n) + ' on ' + L + ' cells'], ['Density', fmt(n / L * 100, 0) + '%'], ['Average speed', fmt(mean, 2) + ' cells/step'], ['Stopped now', String(stopped)], ['Flow (cars per step past a point)', fmt(n / L * mean, 3)]]; } });
}
