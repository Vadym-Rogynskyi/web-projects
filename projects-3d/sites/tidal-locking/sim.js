// Tidal locking: a planet's gravity raises two bulges on its moon. If the moon spins faster than it orbits, friction
// drags the bulges ahead of the planet–moon line, and the planet pulls them back, braking the spin until the moon turns
// exactly once per orbit — why we only ever see one face of our Moon.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { spin: 6, friction: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x04050a, starsN: 1500, starsR: 300, cam: { radius: 28, posterRadius: 22, phi: 0.55, theta: 0.2, auto: 0.01 }, hemi: [0xffffff, 0x223, 0.5], sun: [0xffffff, 2, 30, 10, 10] });
  const { scene } = st; const planet = new THREE.Mesh(new THREE.SphereGeometry(2.6, 48, 32), new THREE.MeshStandardMaterial({ color: 0x3a7ad8, roughness: 0.6 })); scene.add(planet);
  const moonG = new THREE.Group(); scene.add(moonG); const moon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 48, 32), new THREE.MeshStandardMaterial({ color: 0xb0b0b8, roughness: 0.9 })); moonG.add(moon);
  const face = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 12).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a6a })); face.position.x = 1.35; moon.add(face);
  const bulge = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 20), new THREE.MeshStandardMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.3, depthWrite: false })); moonG.add(bulge);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(11, 0.03, 6, 160), new THREE.MeshBasicMaterial({ color: 0x4a5a7a })); orbit.rotation.x = Math.PI / 2; scene.add(orbit);
  const pn = panel(2.2, 1.0, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.7, 1.7, -7.5);
  let w, ang = 0, orb = 0, lag = 0, hist = [], T = 0; const W0 = 0.5;
  function reset() { w = P.spin * W0; ang = 0; hist = []; T = 0; }
  function step(dt) { orb += W0 * dt; const rel = w - W0; lag = Math.atan(rel * 0.6) * 0.6; w -= P.friction * 0.25 * Math.sin(2 * lag) * dt; ang += w * dt; T += dt;
    moonG.position.set(Math.cos(orb) * 11, 0, -Math.sin(orb) * 11); moon.rotation.y = ang; bulge.rotation.y = orb + lag + Math.PI; bulge.scale.set(1.25, 0.92, 0.92); hist.push(w / W0); if (hist.length > 300) hist.shift(); }
  function chart() { const g = pn.ctx, W = pn.cw, H = pn.ch, mx = Math.max(2, P.spin + 0.5); g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,10,20,0.85)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#6aff9a'; g.setLineDash([5, 5]); const y = (v) => H - 12 - v / mx * (H - 46); g.beginPath(); g.moveTo(0, y(1)); g.lineTo(W, y(1)); g.stroke(); g.setLineDash([]); g.strokeStyle = '#9ad0ff'; g.lineWidth = 3; g.beginPath(); hist.forEach((v, i) => { const X = 8 + i / 299 * (W - 16); i ? g.lineTo(X, y(v)) : g.moveTo(X, y(v)); }); g.stroke(); g.fillStyle = '#dfe6ff'; g.font = '600 20px Inter, sans-serif'; g.fillText('Spins per orbit (locked = 1)', 10, 24); pn.refresh(); }
  reset(); let key = P.spin; if (mode === 'poster') for (let k = 0; k < 300; k++) step(0.05); chart(); let ct = 0;
  return sim({ st, P, set(k) { if (k === 'spin') reset(); }, step(dt) { if (mode === 'poster') return; for (let s = 0; s < 4; s++) step(Math.min(dt, 0.05) * P.speed); ct += dt; if (ct > 0.1) { ct = 0; chart(); } if (Math.abs(w / W0 - 1) < 0.01 && T > 40) { T = 0; P.spin = 2 + Math.random() * 8; reset(); } },
    action(a) { if (a === 'fast') { P.spin = 10; reset(); } if (a === 'locked') { P.spin = 1; reset(); } if (a === 'retro') { P.spin = -3; reset(); } if (a === 'sticky') P.friction = 3; if (a === 'turbo') P.speed = 5; },
    readouts: () => [['Spin / orbit', fmt(w / W0, 3)], ['State', Math.abs(w / W0 - 1) < 0.02 ? 'tidally locked' : w > W0 ? 'spinning faster — braking' : 'spinning slower — speeding up'], ['Bulge lag', fmt(lag * 180 / Math.PI, 1) + '°'], ['Red marker', 'one face of the moon'], ['Real time to lock', 'millions to billions of years'], ['Examples', 'our Moon, Pluto & Charon (mutually)']] });
}
