// A solar sail rides sunlight. Photons carry momentum, so a huge, light mirror feels a tiny but endless push,
// F = 2PA cos²θ / c. Tilting the sail angles the push: lean forward along the orbit and the craft spirals outward;
// lean backward and it spirals in toward the Sun. No fuel, ever.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { tilt: 35, area: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x03030a, starsN: 1500, starsR: 300, cam: { radius: 40, posterRadius: 32, phi: 0.6, theta: 0.3, auto: 0.01 }, hemi: [0xffffff, 0x222, 0.5], sun: false });
  const { scene } = st; const sun = new THREE.Mesh(new THREE.SphereGeometry(1.6, 40, 28), new THREE.MeshBasicMaterial({ color: 0xffe08a })); scene.add(sun); const light = new THREE.PointLight(0xfff0d0, 900, 200, 1.6); sun.add(light);
  [1, 1.52].forEach((r, i) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r * 10, 0.04, 6, 160), new THREE.MeshBasicMaterial({ color: i ? 0xaa4a3a : 0x3a6aaa })); o.rotation.x = Math.PI / 2; scene.add(o); });
  const craft = new THREE.Group(); const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, side: THREE.DoubleSide })); craft.add(sail); const boom = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0x8090a0 })); boom.rotation.z = Math.PI / 4; craft.add(boom); const boom2 = boom.clone(); boom2.rotation.z = -Math.PI / 4; craft.add(boom2); scene.add(craft);
  const push = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 3, 0xffd23a, 0.6, 0.35); scene.add(push);
  const tr = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6000 * 3), 3)), new THREE.LineBasicMaterial({ color: 0x9ad0ff })); tr.frustumCulled = false; scene.add(tr);
  let p, v, n = 0, T = 0; const GM = 39.48; // AU³/yr²
  function reset() { p = new THREE.Vector3(1, 0, 0); v = new THREE.Vector3(0, 0, -Math.sqrt(GM)); n = 0; T = 0; }
  function step(dt) { for (let s = 0; s < 20; s++) { const h = dt / 20, r = p.length(), rh = p.clone().divideScalar(r); const th = P.tilt * Math.PI / 180, tv = v.clone().sub(rh.clone().multiplyScalar(v.dot(rh))).normalize(); const nrm = rh.clone().multiplyScalar(Math.cos(th)).add(tv.clone().multiplyScalar(Math.sin(th))); const beta = 0.08 * P.area; const a = rh.clone().multiplyScalar(-GM / (r * r)).add(nrm.clone().multiplyScalar(beta * GM / (r * r) * Math.cos(th) ** 2)); v.addScaledVector(a, h); p.addScaledVector(v, h); T += h; }
    craft.position.copy(p).multiplyScalar(10); const r = p.length(), rh = p.clone().divideScalar(r), th = P.tilt * Math.PI / 180, tv = v.clone().sub(rh.clone().multiplyScalar(v.dot(rh))).normalize(); const nrm = rh.clone().multiplyScalar(Math.cos(th)).add(tv.clone().multiplyScalar(Math.sin(th))); craft.lookAt(craft.position.clone().add(nrm)); push.position.copy(craft.position); push.setDirection(nrm); push.setLength(1.5 + 6 * Math.cos(th) ** 2 / (r * r) * P.area, 0.6, 0.35);
    const pa = tr.geometry.attributes.position; if (n < 6000) { pa.setXYZ(n++, craft.position.x, 0, craft.position.z); pa.needsUpdate = true; tr.geometry.setDrawRange(0, n); } if (r > 3.5 || r < 0.25 || n >= 6000) reset(); }
  reset(); key = P.tilt; if (mode === 'poster') for (let k = 0; k < 500; k++) step(0.01); var key;
  return sim({ st, P, set() { reset(); }, step(dt) { if (mode !== 'poster') step(Math.min(dt, 0.05) * 0.15 * P.speed); },
    action(a) { if (a === 'out') { P.tilt = 35; reset(); } if (a === 'in') { P.tilt = -35; reset(); } if (a === 'flat') { P.tilt = 0; reset(); } if (a === 'big') { P.area = 3; reset(); } if (a === 'fast') P.speed = 4; },
    readouts: () => { const r = p.length(); return [['Distance from Sun', fmt(r, 3) + ' AU'], ['Sail tilt', fmt(P.tilt, 0) + '° ' + (P.tilt > 0 ? '(spiral out)' : P.tilt < 0 ? '(spiral in)' : '(just lighter gravity)')], ['Light pressure at 1 AU', '9 µN per m² (perfect mirror)'], ['Sail size factor', fmt(P.area, 1) + '×'], ['Elapsed', fmt(T * 12, 1) + ' months'], ['Real sails', 'IKAROS (2010), LightSail 2 (2019)']]; } });
}
