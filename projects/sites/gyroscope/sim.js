// Gyroscope — a spinning top that refuses to fall. Its equations of motion are integrated exactly
// (a heavy symmetric top): gravity's twist makes it precess slowly around the vertical, with a small
// nodding wobble called nutation. Slow the spin and it begins to topple.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { spin: 60, tilt: 25, ...params };
  const st = stage(canvas, mode, { clear: 0x14161c, cam: { radius: 6.5, posterRadius: 5.4, phi: 1.38, theta: 1.9, target: [0, 1.4, 0], auto: 0.02 }, hemi: [0xffffff, 0x404048, 1.6], sun: [0xfff2e0, 3.2, 3, 8, 4], fog: [0x14161c, 14, 34] });
  const { scene } = st;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: 0x2a2d36, roughness: 0.4, metalness: 0.3 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const pivotG = new THREE.Group(); scene.add(pivotG); // rotated by Euler angles φ (precession), θ (tilt), ψ (spin)
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a84a, metalness: 0.9, roughness: 0.25 }), steel = new THREE.MeshStandardMaterial({ color: 0xc0c6d0, metalness: 0.9, roughness: 0.2 });
  const spinG = new THREE.Group(); pivotG.add(spinG);
  const L = 1.6; // distance from tip to the centre of mass
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.35, 64), brass); rotor.position.y = L; spinG.add(rotor);
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.12), steel); s.position.y = L + 0.2; s.rotation.y = k * Math.PI / 6; spinG.add(s); }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 12), steel); axle.position.y = 1.3; spinG.add(axle);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 12).rotateX(Math.PI), steel); tip.position.y = 0.15; spinG.add(tip);
  const TR = 600, trail = [], tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3));
  const tline = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xff6a3c })); tline.frustumCulled = false; scene.add(tline);
  // heavy symmetric top: I1 (about tip, transverse), I3 (spin axis); m g l
  const I1 = 1.0, I3 = 0.9, mgl = 3.0;
  let th, ph, ps, dth, dph, dps, fallen = false;
  function reset() { th = P.tilt * Math.PI / 180; ph = 0; ps = 0; dth = 0; dph = 0; dps = P.spin; fallen = false; trail.length = 0; }
  function deriv(s) {
    const [th, , , dth, dph, dps] = s, w3 = dps + dph * Math.cos(th), si = Math.sin(th) || 1e-6;
    const ddth = (I1 * dph * dph * si * Math.cos(th) - I3 * w3 * dph * si + mgl * si) / I1;
    const ddph = (I3 * w3 * dth - 2 * I1 * dph * dth * Math.cos(th)) / (I1 * si);
    const ddps = dph * dth * si - ddph * Math.cos(th);
    return [dth, dph, dps, ddth, ddph, ddps];
  }
  function rk4(h) {
    const s = [th, ph, ps, dth, dph, dps], add = (a, b, k) => a.map((v, i) => v + b[i] * k);
    const k1 = deriv(s), k2 = deriv(add(s, k1, h / 2)), k3 = deriv(add(s, k2, h / 2)), k4 = deriv(add(s, k3, h));
    [th, ph, ps, dth, dph, dps] = s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    dps *= 1 - 0.0004 * h * 60; // a little friction at the tip
    if (th > 1.45) { th = 1.45; dth = 0; fallen = true; }
  }
  const v = new THREE.Vector3();
  function pose() { pivotG.rotation.set(0, 0, 0, 'YXZ'); pivotG.rotation.order = 'YXZ'; pivotG.rotation.y = ph; pivotG.rotation.x = th; spinG.rotation.y = ps; v.set(0, L + 1.2, 0).applyEuler(pivotG.rotation); trail.push(v.clone()); if (trail.length > TR) trail.shift(); const a = tg.attributes.position.array; trail.forEach((p, i) => { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.z; }); tg.setDrawRange(0, trail.length); tg.attributes.position.needsUpdate = true; }
  reset(); for (let k = 0; k < (mode === 'poster' ? 1600 : 200); k++) { rk4(1 / 240); if (k % 4 === 0) pose(); } pose();
  return sim({
    st, P,
    set(k) { if (k === 'tilt') reset(); if (k === 'spin') dps = P.spin; },
    action(a) { if (a === 'reset') reset(); if (a === 'nudge') dth += 1.2; if (a === 'slow') dps *= 0.5; },
    step(dt) { if (mode === 'poster') return; const n = Math.ceil(dt * 480); for (let k = 0; k < n; k++) rk4(dt / n); pose(); },
    readouts: () => { const w3 = dps + dph * Math.cos(th); return [
      ['Spin', fmt(w3 / (2 * Math.PI) * 60, 0) + ' rpm (model)'],
      ['Tilt from vertical', fmt(th * 180 / Math.PI, 1) + '°'],
      ['Precession rate', fmt(dph, 2) + ' rad/s'],
      ['Fast-top estimate mgl / (I₃ω)', fmt(mgl / (I3 * Math.max(1e-3, w3)), 2) + ' rad/s'],
      ['State', fallen ? 'Fallen over' : Math.abs(w3) < 8 ? 'Wobbling: about to fall' : 'Precessing'],
    ]; },
  });
}
