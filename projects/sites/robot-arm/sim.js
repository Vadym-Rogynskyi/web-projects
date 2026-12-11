// Robot Arm — inverse kinematics: given where the hand should go, work out every joint angle. This arm solves it live
// with the FABRIK algorithm (forward-and-backward reaching), the same family of solvers used in robotics and animation,
// and traces a figure-eight, a circle or a pick-and-place path.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { path: 0, speed: 1, joints: 4, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0c10, cam: { radius: 16, posterRadius: 13, phi: 1.15, theta: 0.6, target: [0, 3.5, 0], auto: 0.01 }, hemi: [0xffffff, 0x303040, 1.1], sun: [0xffffff, 1.6, 10, 20, 10] });
  const { scene } = st;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x1a1d26, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const grid = new THREE.PolarGridHelper(12, 12, 6, 64, 0x2a3040, 0x2a3040); scene.add(grid);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 0.8, 32), new THREE.MeshStandardMaterial({ color: 0xff8a2a, metalness: 0.4, roughness: 0.4 })); base.position.y = 0.4; scene.add(base);
  const target = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshBasicMaterial({ color: 0x4affe0 })); scene.add(target);
  const trail = []; const trailL = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x4affe0, transparent: true, opacity: 0.5 })); trailL.frustumCulled = false; scene.add(trailL);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x5affb0 })); scene.add(box); box.visible = false;
  let J = [], L = [], segs = [], joints = [];
  function build() { segs.forEach((s) => scene.remove(s)); joints.forEach((s) => scene.remove(s)); const n = Math.round(P.joints); const tot = 9; L = Array.from({ length: n }, (_, i) => tot * (n - i) / (n * (n + 1) / 2)); J = [new THREE.Vector3(0, 0.8, 0)]; for (let i = 0; i < n; i++) J.push(J[i].clone().add(new THREE.Vector3(0, L[i], 0)));
    segs = L.map((l, i) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.32 - i * 0.04, 1, 6, 16), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd8dce8 : 0xff8a2a, metalness: 0.5, roughness: 0.35 })); scene.add(m); return m; });
    joints = J.map((_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42 - i * 0.04, 20, 14), new THREE.MeshStandardMaterial({ color: 0x2a2e3a, metalness: 0.8, roughness: 0.3 })); scene.add(m); return m; }); }
  function fabrik(tg) { const n = L.length, root = J[0].clone(); const reach = L.reduce((a, b) => a + b, 0); const t = tg.clone(); if (t.distanceTo(root) > reach) t.sub(root).setLength(reach * 0.999).add(root);
    for (let it = 0; it < 12; it++) { J[n].copy(t); for (let i = n - 1; i >= 0; i--) { const d = J[i].clone().sub(J[i + 1]).setLength(L[i]); J[i].copy(J[i + 1]).add(d); } J[0].copy(root); for (let i = 0; i < n; i++) { const d = J[i + 1].clone().sub(J[i]).setLength(L[i]); J[i + 1].copy(J[i]).add(d); } if (J[n].distanceTo(t) < 1e-3) break; } }
  function draw() { const up = new THREE.Vector3(0, 1, 0); segs.forEach((s, i) => { const a = J[i], b = J[i + 1]; s.position.copy(a).add(b).multiplyScalar(0.5); s.scale.set(1, a.distanceTo(b) / 1.64, 1); s.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); }); joints.forEach((m, i) => m.position.copy(J[i])); }
  build(); let t = 0; const tg = new THREE.Vector3();
  function pathAt(t) { const k = Math.round(P.path); if (k === 0) return tg.set(5 * Math.sin(t), 4 + 2 * Math.sin(2 * t), 3 * Math.cos(t)); if (k === 1) return tg.set(5 * Math.cos(t), 3 + Math.sin(3 * t) * 0.5, 5 * Math.sin(t)); const ph = (t / (Math.PI * 2)) % 1; const A = new THREE.Vector3(5, 0.4, 2), B = new THREE.Vector3(-4, 0.4, 4), up = 4; const s = ph < 0.5 ? ph * 2 : 2 - ph * 2; const p = A.clone().lerp(B, Math.min(1, Math.max(0, (s - 0.2) / 0.6))); p.y += up * Math.sin(Math.min(1, Math.max(0, (s - 0.1) / 0.8)) * Math.PI); return tg.copy(p); }
  if (mode === 'poster') { for (let i = 0; i < 120; i++) { t += 0.05; fabrik(pathAt(t)); trail.push(J[J.length - 1].clone()); } trailL.geometry.setFromPoints(trail); draw(); target.position.copy(tg); }
  return sim({ st, P, set(k) { if (k === 'joints') build(); },
    step(dt) { if (mode === 'poster') return; t += dt * P.speed; pathAt(t); target.position.copy(tg); fabrik(tg); draw(); trail.push(J[J.length - 1].clone()); if (trail.length > 200) trail.shift(); trailL.geometry.dispose(); trailL.geometry = new THREE.BufferGeometry().setFromPoints(trail); const pick = Math.round(P.path) === 2; box.visible = pick; if (pick) box.position.copy(J[J.length - 1]).add(new THREE.Vector3(0, -0.5, 0)); },
    action(a) { const m = { eight: 0, circle: 1, pick: 2 }[a]; if (m !== undefined) { P.path = m; trail.length = 0; } if (a === 'more') { P.joints = 6; build(); } if (a === 'less') { P.joints = 2; build(); } },
    readouts: () => { const n = L.length; const ang = []; for (let i = 0; i < n; i++) { const a = J[i + 1].clone().sub(J[i]); ang.push(fmt(Math.atan2(Math.hypot(a.x, a.z), a.y) * 180 / Math.PI, 0) + '°'); } return [['Joints', String(n)], ['Joint tilt angles', ang.join(' · ')], ['Hand position', '(' + J[n].toArray().map((v) => fmt(v, 1)).join(', ') + ')'], ['Error to target', fmt(J[n].distanceTo(tg) * 100, 1) + ' cm (scale units)'], ['Solver', 'FABRIK, ≤ 12 iterations per frame']]; } });
}
