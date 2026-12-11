// Quaternions vs Euler angles. Two identical jets turn between the same pair of orientations. The left one
// interpolates three Euler angles (yaw, pitch, roll) through a gimbal; the right one uses spherical linear interpolation
// (slerp) of unit quaternions q = cos(θ/2) + sin(θ/2)(xi + yj + zk). Near pitch ±90° the gimbal locks: two rings align.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 0.35, pitch: 40, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0d12, cam: { radius: 17, posterRadius: 14, phi: 1.15, theta: 0.15, auto: 0.01 }, hemi: [0xffffff, 0x303040, 1.0], sun: [0xffffff, 1.6, 8, 14, 10] });
  const { scene } = st; scene.add(new THREE.GridHelper(30, 30, 0x2a3040, 0x161b26)).position.y = -4;
  function jet(color) { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.3 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 3.6, 16).rotateX(Math.PI / 2), m); const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 16).rotateX(Math.PI / 2), m); nose.position.z = 2.25; const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 1.1), m); wing.position.z = -0.1; const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.7), new THREE.MeshStandardMaterial({ color: 0xff5a5a })); tail.position.set(0, 0.5, -1.5); const stab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.5), m); stab.position.z = -1.55; g.add(body, nose, wing, tail, stab); return g; }
  const ring = (r, c) => new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 80), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.4 }));
  const L = new THREE.Group(), Rg = new THREE.Group(); L.position.x = -5.5; Rg.position.x = 5.5; scene.add(L, Rg);
  const yawR = ring(3.4, 0x5ab0ff), pitR = ring(3.1, 0x6aff9a), rolR = ring(2.8, 0xffb84a); yawR.rotation.x = Math.PI / 2; pitR.rotation.y = Math.PI / 2;
  const yawG = new THREE.Group(), pitG = new THREE.Group(), rolG = new THREE.Group(); L.add(yawG); yawG.add(yawR, pitG); pitG.add(pitR, rolG); rolG.add(rolR, jet(0x9ab8e8));
  const jq = jet(0xe8c89a); Rg.add(jq); const halo = new THREE.Mesh(new THREE.SphereGeometry(3.3, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffd27a, wireframe: true, transparent: true, opacity: 0.07 })); Rg.add(halo);
  const pathMat = new THREE.LineBasicMaterial({ color: 0xffd27a }), pathL = new THREE.LineBasicMaterial({ color: 0x9ab8e8 }); const mkLine = (m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(200 * 3), 3)); const l = new THREE.Line(g, m); l.frustumCulled = false; return l; };
  const tipQ = mkLine(pathMat), tipE = mkLine(pathL); Rg.add(tipQ); L.add(tipE);
  const t1 = label('Euler angles + gimbal', { size: 0.6, color: '#9ab8e8' }); t1.position.set(-5.5, 4.4, 0); const t2 = label('Quaternion slerp', { size: 0.6, color: '#ffd27a' }); t2.position.set(5.5, 4.4, 0); scene.add(t1, t2);
  const D = Math.PI / 180; let A, B, qa, qb, ph = 0, lock = false;
  const toQ = (e) => new THREE.Quaternion().setFromEuler(new THREE.Euler(e[1], e[0], e[2], 'YXZ'));
  function pick(lockPitch) { const r = () => (Math.random() * 2 - 1); A = [r() * 150 * D, r() * 30 * D, r() * 60 * D]; B = [r() * 150 * D, (lockPitch ? 89 : P.pitch * Math.sign(r() || 1)) * D, r() * 160 * D]; qa = toQ(A); qb = toQ(B); ph = 0; [tipQ, tipE].forEach((l) => l.geometry.setDrawRange(0, 0)); }
  pick(false); const tip = new THREE.Vector3(); let n = 0;
  function pose(s) { const e = A.map((a, i) => a + (B[i] - a) * s); yawG.rotation.set(0, e[0], 0); pitG.rotation.set(e[1], 0, 0); rolG.rotation.set(0, 0, e[2]); lock = Math.abs(Math.abs(e[1]) - Math.PI / 2) < 6 * D; pitR.material.emissive.setHex(lock ? 0x663300 : 0); const q = qa.clone().slerp(qb, s); jq.quaternion.copy(q); return { e, q }; }
  if (mode === 'poster') { pose(0.55); } else pose(0);
  let cur = pose(mode === 'poster' ? 0.55 : 0);
  return sim({ st, P, step(dt) { if (mode === 'poster') return; ph += dt * P.speed; const s = Math.min(1, ph < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * ph) : 1); cur = pose(s); if (ph < 1 && n < 199) { const k = n; tip.set(0, 0, 2.7).applyQuaternion(jq.quaternion); tipQ.geometry.attributes.position.setXYZ(k, tip.x, tip.y, tip.z); tipQ.geometry.attributes.position.needsUpdate = true; tipQ.geometry.setDrawRange(0, k + 1); tip.set(0, 0, 2.7).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(cur.e[1], cur.e[0], cur.e[2], 'YXZ'))); tipE.geometry.attributes.position.setXYZ(k, tip.x, tip.y, tip.z); tipE.geometry.attributes.position.needsUpdate = true; tipE.geometry.setDrawRange(0, k + 1); } if (ph < 1) n++; if (ph > 1.6) { pick(false); n = 0; } },
    action(a) { if (a === 'new') { pick(false); n = 0; } if (a === 'lock') { pick(true); n = 0; } if (a === 'slow') P.speed = 0.12; if (a === 'normal') P.speed = 0.35; },
    readouts: () => { const q = cur.q, th = 2 * Math.acos(Math.min(1, Math.abs(q.w))); return [['Quaternion q', `${fmt(q.w, 2)} + ${fmt(q.x, 2)}i + ${fmt(q.y, 2)}j + ${fmt(q.z, 2)}k`], ['|q|', fmt(Math.hypot(q.w, q.x, q.y, q.z), 3)], ['Rotation angle', fmt(th / D, 0) + '°'], ['Euler yaw · pitch · roll', cur.e.map((v) => fmt(v / D, 0) + '°').join(' · ')], ['Gimbal', lock ? 'LOCKED: yaw and roll rings aligned' : 'free']]; } });
}
