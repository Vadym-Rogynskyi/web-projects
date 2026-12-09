// Foucault Pendulum — a long pendulum keeps swinging in the same plane while Earth turns beneath it. At latitude φ
// the swing plane appears to rotate by 360°·sin φ per sidereal day (23.93 h): clockwise in the north, never at the equator.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { lat: 48.85, hours: 1, ...params }; // Paris by default; hours of Earth rotation per real second
  const st = stage(canvas, mode, { clear: 0x14110c, sky: [[0, '#2a2218'], [1, '#0a0806']], cam: { radius: 20, posterRadius: 16, phi: 0.95, theta: 0.5, target: [0, 3, 0], auto: 0.02 }, hemi: [0xfff2dc, 0x302418, 1], sun: [0xfff2dc, 1.2, 8, 25, 6] });
  const { scene } = st; const Lp = 14, R = 6;
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 1, 0.4, 96), new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 0.6 })); floor.position.y = -0.2; scene.add(floor);
  const pins = new THREE.Group(); scene.add(pins); const pinM = new THREE.MeshStandardMaterial({ color: 0xe8d8b0 }); const pinList = [];
  for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), pinM.clone()); p.position.set(Math.cos(a) * (R - 0.6), 0.3, Math.sin(a) * (R - 0.6)); p.userData.a = a; pins.add(p); pinList.push(p); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.08, 8, 128), new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.8 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; scene.add(ring);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.7, 32, 24), new THREE.MeshStandardMaterial({ color: 0xd4a44a, metalness: 0.9, roughness: 0.25 })); scene.add(bob);
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, Lp + 1, 0), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xbbbbbb })); wire.frustumCulled = false; scene.add(wire);
  const TR = 600, tp = new Float32Array(TR * 3), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  const trace = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xff7a4a, transparent: true, opacity: 0.7 })); trace.frustumCulled = false; scene.add(trace);
  let simH = mode === 'poster' ? 10 : 0, t = 0, ti = 0; const A = R - 1.2;
  function update(dt) {
    t += dt; simH += dt * P.hours; const rate = -360 * Math.sin(P.lat * Math.PI / 180) / 23.93; // degrees per hour, clockwise in NH
    const plane = rate * simH * Math.PI / 180, sw = A * Math.sin(t * 2 * Math.PI / 3);
    const x = Math.cos(plane) * sw, z = -Math.sin(plane) * sw; bob.position.set(x, 1.1 + 0.05 * sw * sw / A, z);
    const wp = wire.geometry.attributes.position; wp.setXYZ(1, x, bob.position.y, z); wp.needsUpdate = true;
    tp[(ti % TR) * 3] = x; tp[(ti % TR) * 3 + 1] = 0.06; tp[(ti % TR) * 3 + 2] = z; ti++; tg.setDrawRange(0, Math.min(ti, TR)); tg.attributes.position.needsUpdate = true;
    pinList.forEach((p) => { const d = Math.min(Math.abs(Math.sin(p.userData.a + plane)), 1); const down = d < 0.05; p.rotation.z = down ? 1.4 : 0; p.material.color.set(down ? 0xff7a4a : 0xe8d8b0); });
  }
  for (let i = 0; i < (mode === 'poster' ? 240 : 2); i++) update(1 / 30);
  const per = () => Math.abs(Math.sin(P.lat * Math.PI / 180)) < 1e-3 ? Infinity : 23.93 / Math.abs(Math.sin(P.lat * Math.PI / 180));
  return sim({ st, P,
    action(a) { if (a === 'pole') P.lat = 90; if (a === 'paris') P.lat = 48.85; if (a === 'equator') P.lat = 0; if (a === 'south') P.lat = -33.9; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Latitude', fmt(P.lat, 1) + '°'], ['Swing plane turns', fmt(Math.abs(360 * Math.sin(P.lat * Math.PI / 180) / 23.93), 2) + '° per hour, ' + (P.lat > 0 ? 'clockwise' : P.lat < 0 ? 'anticlockwise' : 'not at all')], ['Full turn takes', isFinite(per()) ? fmt(per(), 1) + ' hours' : 'never (equator)'], ['Earth time elapsed', fmt(simH, 1) + ' hours'], ['Foucault in Paris, 1851', '≈ 31.8 hours']] });
}
