// LiDAR — a spinning laser measures distance by timing light's round trip (d = c·t/2). Sweep after sweep it builds a
// 3D point cloud of everything around it, the way self-driving cars and survey drones map the world. Each point here
// is a real ray cast against the scene.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { beams: 32, rate: 10, noise: 0.02, ...params };
  const st = stage(canvas, mode, { clear: 0x020308, cam: { radius: 34, posterRadius: 28, phi: 0.9, theta: 0.5, target: [0, 1, 0], auto: 0.01 }, hemi: [0xffffff, 0x101830, 0.6], sun: [0xffffff, 0.6, 10, 20, 10] });
  const { scene } = st; const world = new THREE.Group(); scene.add(world); const mat = new THREE.MeshStandardMaterial({ color: 0x1a1e2a, transparent: true, opacity: 0.18 });
  const add = (g, x, y, z, ry = 0) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; world.add(m); };
  add(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), 0, 0, 0);
  for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(6, 3 + (i % 3) * 3, 5), -16 + i * 5.5, (3 + (i % 3) * 3) / 2, -14);
  add(new THREE.BoxGeometry(4.2, 1.5, 1.9), 6, 0.75, 3, 0.2); add(new THREE.BoxGeometry(4.2, 1.5, 1.9), -7, 0.75, 6, -0.4); add(new THREE.BoxGeometry(4.6, 1.6, 2), 9, 0.8, -6, 1.4);
  for (let i = 0; i < 6; i++) { add(new THREE.CylinderGeometry(0.25, 0.3, 4, 10), -12 + i * 5, 2, 10); add(new THREE.SphereGeometry(1.4, 14, 10), -12 + i * 5, 4.6, 10); }
  add(new THREE.CylinderGeometry(0.35, 0.35, 1.8, 12), 3, 0.9, -2); add(new THREE.SphereGeometry(0.3, 12, 8), 3, 2, -2);
  const sensor = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.6, 24), new THREE.MeshStandardMaterial({ color: 0x8a8a9a, metalness: 0.8 })); sensor.position.set(0, 2, 0); scene.add(sensor);
  const MAXP = 60000, geo = new THREE.BufferGeometry(), pa = new Float32Array(MAXP * 3), ca = new Float32Array(MAXP * 3); geo.setAttribute('position', new THREE.BufferAttribute(pa, 3)); geo.setAttribute('color', new THREE.BufferAttribute(ca, 3)); geo.setDrawRange(0, 0);
  const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.12, vertexColors: true })); cloud.frustumCulled = false; scene.add(cloud);
  const beamL = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff2a4a, transparent: true, opacity: 0.5 })); beamL.frustumCulled = false; scene.add(beamL);
  const rc = new THREE.Raycaster(); rc.far = 40; let az = 0, n = 0, head = 0, hits = 0, shots = 0; const col = new THREE.Color(), origin = new THREE.Vector3(0, 2, 0);
  function scan(dAz) { const B = Math.round(P.beams); const seg = []; const steps = Math.max(1, Math.round(dAz / 0.012)); for (let s = 0; s < steps; s++) { az += dAz / steps; for (let b = 0; b < B; b++) { const el = (-25 + b / (B - 1) * 30) * Math.PI / 180; const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); rc.set(origin, d); shots++; const h = rc.intersectObjects(world.children, false)[0]; if (!h) continue; hits++; const r = h.distance * (1 + (Math.random() - 0.5) * P.noise); const p = origin.clone().addScaledVector(d, r); pa.set([p.x, p.y, p.z], head * 3); col.setHSL(0.7 - Math.min(0.7, r / 30 * 0.7), 1, 0.55); ca.set([col.r, col.g, col.b], head * 3); head = (head + 1) % MAXP; n = Math.min(MAXP, n + 1); if (s === steps - 1 && b % 4 === 0) seg.push(origin, p); } } geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, n); beamL.geometry.dispose(); beamL.geometry = new THREE.BufferGeometry().setFromPoints(seg); }
  if (mode === 'poster') { scene.updateMatrixWorld(true); P.beams = 48; for (let k = 0; k < 40; k++) scan(Math.PI * 2 / 40); }
  return sim({ st, P,
    step(dt) { if (mode === 'poster') return; scan(Math.min(0.8, dt * P.rate * 2 * Math.PI / 8)); sensor.rotation.y = -az; },
    action(a) { if (a === 'clear') { n = 0; head = 0; geo.setDrawRange(0, 0); } if (a === 'dense') P.beams = 64; if (a === 'sparse') P.beams = 8; if (a === 'noisy') P.noise = 0.1; },
    readouts: () => [['Laser beams', String(Math.round(P.beams))], ['Points in cloud', fmt(n, 0)], ['Rays fired', fmt(shots, 0)], ['Hit rate', shots ? fmt(hits / shots * 100, 0) + '%' : '—'], ['Time of flight at 30 m', fmt(2 * 30 / 299792458 * 1e9, 0) + ' ns']] });
}
