// Quadcopter — four rotors, no rudder. A drone tilts by spinning some rotors faster than others and turns by
// exploiting the torque of rotors that spin in opposite directions. A PD controller here keeps it level and flies it
// to waypoints using real rigid-body physics (thrust, gravity, drag).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { mass: 1.2, kp: 6, kd: 3.5, wind: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x9ac0e8, sky: [[0, '#4a80c8'], [0.6, '#a8cff0'], [1, '#eaf6ff']], cam: { radius: 20, posterRadius: 14, phi: 1.2, theta: 0.6, target: [0, 4, 0], auto: 0.006 }, hemi: [0xffffff, 0x4a6a3a, 1.2], sun: [0xffffff, 1.5, 10, 30, 10], fog: [0xbcdcf8, 40, 120] });
  const { scene } = st;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x6a9a4a, roughness: 1 })); gr.rotation.x = -Math.PI / 2; scene.add(gr); scene.add(new THREE.GridHelper(40, 20, 0x4a6a3a, 0x5a7a4a));
  const drone = new THREE.Group(); scene.add(drone); const dark = new THREE.MeshStandardMaterial({ color: 0x22252e, metalness: 0.5, roughness: 0.4 });
  drone.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.9), dark)); const rotors = [];
  [[1, 1, 1], [-1, 1, -1], [-1, -1, 1], [1, -1, -1]].forEach(([x, z, dir], i) => { const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.12), dark); arm.position.set(x * 0.55, 0, z * 0.55); arm.rotation.y = -Math.atan2(z, x); drone.add(arm); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.02, 24), new THREE.MeshBasicMaterial({ color: i < 2 ? 0xff5a3a : 0x3a8aff, transparent: true, opacity: 0.45 })); r.position.set(x * 1.1, 0.18, z * 1.1); drone.add(r); rotors.push({ r, dir }); });
  const wps = [[0, 4, 0], [6, 6, 4], [-5, 3, 6], [-6, 7, -5], [5, 2, -6]].map((p) => new THREE.Vector3(...p)); wps.forEach((p) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd23a })); m.position.copy(p); m.rotation.x = Math.PI / 2; scene.add(m); });
  const pos = new THREE.Vector3(0, 0.3, 0), vel = new THREE.Vector3(); let roll = 0, pitch = 0, yaw = 0, wp = 0, t = 0, thrust = 0; const g = 9.81; const trail = []; const tl = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff3a8a })); tl.frustumCulled = false; scene.add(tl);
  function physics(dt) { const tgt = wps[wp]; const e = tgt.clone().sub(pos); if (e.length() < 0.6) wp = (wp + 1) % wps.length; const acc = e.multiplyScalar(P.kp * 0.25).sub(vel.clone().multiplyScalar(P.kd * 0.5)); acc.clampLength(0, 8);
    const desPitch = Math.atan2(acc.x, g + acc.y), desRoll = -Math.atan2(acc.z, g + acc.y); pitch += (Math.max(-0.6, Math.min(0.6, desPitch)) - pitch) * Math.min(1, dt * 6); roll += (Math.max(-0.6, Math.min(0.6, desRoll)) - roll) * Math.min(1, dt * 6);
    thrust = P.mass * (g + acc.y) / Math.max(0.3, Math.cos(pitch) * Math.cos(roll)); const up = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(roll, 0, -pitch, 'XYZ')); const F = up.multiplyScalar(thrust).add(new THREE.Vector3(P.wind, -P.mass * g, 0)).sub(vel.clone().multiplyScalar(0.25)); vel.addScaledVector(F, dt / P.mass); pos.addScaledVector(vel, dt); if (pos.y < 0.3) { pos.y = 0.3; vel.y = Math.max(0, vel.y); }
    drone.position.copy(pos); drone.rotation.set(roll, yaw, -pitch, 'XYZ'); }
  if (mode === 'poster') { for (let i = 0; i < 600; i++) { physics(0.016); if (i % 4 === 0) trail.push(pos.clone()); } tl.geometry.setFromPoints(trail); }
  return sim({ st, P,
    step(dt) { if (mode === 'poster') return; t += dt; for (let k = 0; k < 4; k++) physics(dt / 4); rotors.forEach((r, i) => (r.r.rotation.y += r.dir * dt * (30 + thrust * 3))); trail.push(pos.clone()); if (trail.length > 300) trail.shift(); tl.geometry.dispose(); tl.geometry = new THREE.BufferGeometry().setFromPoints(trail); st.ctl.state.target[0] += (pos.x - st.ctl.state.target[0]) * dt; st.ctl.state.target[2] += (pos.z - st.ctl.state.target[2]) * dt; },
    action(a) { if (a === 'gust') P.wind = 6; if (a === 'calm') P.wind = 0; if (a === 'sluggish') { P.kp = 2; P.kd = 1; } if (a === 'twitchy') { P.kp = 14; P.kd = 1; } if (a === 'tuned') { P.kp = 6; P.kd = 3.5; } if (a === 'heavy') P.mass = 3; },
    readouts: () => [['Next waypoint', '#' + (wp + 1) + ' of ' + wps.length], ['Distance to it', fmt(pos.distanceTo(wps[wp]), 2) + ' m'], ['Speed', fmt(vel.length(), 2) + ' m/s'], ['Tilt (pitch · roll)', fmt(pitch * 57.3, 0) + '° · ' + fmt(roll * 57.3, 0) + '°'], ['Total thrust', fmt(thrust, 1) + ' N (hover ' + fmt(P.mass * 9.81, 1) + ' N)']] });
}
