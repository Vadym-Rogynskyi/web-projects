// A gravity assist: a spacecraft swings past a moving planet. In the planet's frame it leaves as fast as it arrived,
// only turned; but the planet is moving, so in the Sun's frame the craft gains (or loses) speed — up to twice the
// planet's orbital speed. The panel shows heliocentric speed before and after.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { offset: 2.2, behind: 1, mass: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x04040a, starsN: 1500, starsR: 300, cam: { radius: 40, posterRadius: 32, phi: 0.5, theta: 0.0, auto: 0.01 }, hemi: [0xffffff, 0x222, 0.6], sun: [0xffffff, 1.6, 0, 20, 10] });
  const { scene } = st; const planet = new THREE.Mesh(new THREE.SphereGeometry(1.6, 40, 28), new THREE.MeshStandardMaterial({ color: 0xd89a5a, roughness: 0.7 })); scene.add(planet);
  const craft = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(craft);
  const trail = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(4000 * 3), 3)), new THREE.LineBasicMaterial({ color: 0x7ad0ff })); trail.frustumCulled = false; scene.add(trail);
  const ptrail = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(4000 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xd89a5a, transparent: true, opacity: 0.4 })); ptrail.frustumCulled = false; scene.add(ptrail);
  const pn = panel(2.0, 1.1, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.75, 1.65, -7.5);
  const VP = 4; let pp, pv, cp, cv, n = 0, v0 = 0, hist = [], T = 0, done = false;
  function reset() { pp = new THREE.Vector3(-20, 0, 0); pv = new THREE.Vector3(VP, 0, 0); const meet = new THREE.Vector3(0, 0, 0); const vin = new THREE.Vector3(0, 0, -5.5); const side = P.behind > 0.5 ? -1 : 1; cp = meet.clone().addScaledVector(vin, -5).add(new THREE.Vector3(side * P.offset, 0, 0)); cv = vin.clone(); v0 = cv.length(); n = 0; hist = []; T = 0; done = false; }
  function step(dt) { for (let s = 0; s < 8; s++) { const h = dt / 8; pp.addScaledVector(pv, h); const d = pp.clone().sub(cp), r = d.length(); cv.addScaledVector(d, 60 * P.mass / Math.pow(Math.max(r, 1.7), 3) * h); cp.addScaledVector(cv, h); } T += dt; const pa = trail.geometry.attributes.position, pb = ptrail.geometry.attributes.position; if (n < 4000) { pa.setXYZ(n, cp.x, 0, cp.z); pb.setXYZ(n, pp.x, 0, pp.z); n++; pa.needsUpdate = pb.needsUpdate = true; trail.geometry.setDrawRange(0, n); ptrail.geometry.setDrawRange(0, n); } planet.position.copy(pp); craft.position.copy(cp); craft.lookAt(cp.clone().add(cv)); hist.push(cv.length()); if (hist.length > 400) hist.shift(); if (cp.length() > 45 || pp.x > 30) done = true;
    const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,10,20,0.85)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#7ad0ff'; g.lineWidth = 3; g.beginPath(); hist.forEach((v, k) => { const X = 8 + k / 399 * (W - 16), Y = H - 10 - v / 16 * (H - 50); k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.fillStyle = '#dfe6ff'; g.font = '600 22px Inter, sans-serif'; g.fillText('Craft speed (Sun frame)', 10, 26); pn.refresh(); }
  reset(); if (mode === 'poster') for (let k = 0; k < 400; k++) step(1 / 60);
  return sim({ st, P, set() { reset(); }, step(dt) { if (mode === 'poster') return; if (!done) step(Math.min(dt, 0.04)); else { T += dt; if (T > 3) { P.behind = P.behind > 0.5 ? 0 : 1; reset(); } } },
    action(a) { if (a === 'behind') { P.behind = 1; reset(); } if (a === 'ahead') { P.behind = 0; reset(); } if (a === 'close') { P.offset = 1.9; reset(); } if (a === 'far') { P.offset = 4; reset(); } if (a === 'giant') { P.mass = 2.5; reset(); } },
    readouts: () => { const v = cv.length(); return [['Pass', P.behind > 0.5 ? 'behind the planet → speeds up' : 'in front → slows down'], ['Speed before', fmt(v0, 2)], ['Speed now', fmt(v, 2) + ' (' + (v >= v0 ? '+' : '') + fmt((v / v0 - 1) * 100, 0) + '%)'], ['Planet speed', fmt(VP, 1) + ' (max gain 2×)'], ['Real example', 'Voyager 2 at Jupiter, 1979']]; } });
}
