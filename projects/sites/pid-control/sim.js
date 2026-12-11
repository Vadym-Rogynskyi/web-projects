// PID Control — the feedback loop behind thermostats, cruise control and rockets. A cart must balance an inverted
// pendulum; the controller pushes based on the error (P), its accumulated history (I) and how fast it's changing (D).
// Tune the gains and watch it oscillate, drift or settle. Physics: the standard cart-pole equations.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { kp: 60, ki: 2, kd: 12, kick: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0c12, cam: { radius: 18, posterRadius: 15, phi: 1.35, theta: 0.15, target: [1, 2, 0], auto: 0.004 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.4, 10, 20, 10] });
  const { scene } = st;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(20, 0.15, 0.3), new THREE.MeshStandardMaterial({ color: 0x5a6070, metalness: 0.8 })); scene.add(rail);
  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1), new THREE.MeshStandardMaterial({ color: 0x3a8aff, metalness: 0.3 })); cart.position.y = 0.4; scene.add(cart);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4, 12).translate(0, 2, 0), new THREE.MeshStandardMaterial({ color: 0xffd23a })); scene.add(pole); const bob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshStandardMaterial({ color: 0xff5a7a })); scene.add(bob);
  const force = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x5affb0, 0.3, 0.2); scene.add(force);
  const ax = axes({ x: [0, 10, 'time (s)'], y: [-0.6, 0.6, 'angle (rad)'], size: [8, 4, 0], ticksY: 2 }); ax.group.position.set(4, 4.5, -2); scene.add(ax.group); const cv = polyline(600, 0xff5a7a); ax.group.add(cv);
  const M = 1, m = 0.2, l = 2, g = 9.81; let x = 0, v = 0, th = 0.15, w = 0, I = 0, F = 0, t = 0, hist = [];
  function phys(dt) { const e = th; I += e * dt; I = Math.max(-2, Math.min(2, I)); F = P.kp * e + P.ki * I + P.kd * w + 0.8 * x + 1.5 * v; F = Math.max(-40, Math.min(40, F)); const s = Math.sin(th), c = Math.cos(th), tm = M + m; const tmp = (-F - m * l * w * w * s) / tm; const al = (g * s + c * tmp) / (l * (4 / 3 - m * c * c / tm)); const acc = (F + m * l * (w * w * s - al * c)) / tm;
    v += acc * dt; x += v * dt; w += al * dt; th += w * dt; if (x > 9) { x = 9; v = 0; } if (x < -9) { x = -9; v = 0; } if (Math.abs(th) > 1.4) { th = Math.sign(th) * 1.4; w = 0; } t += dt; }
  function draw() { cart.position.x = x; pole.position.set(x, 0.7, 0); pole.rotation.z = -th; bob.position.set(x + Math.sin(th) * 4, 0.7 + Math.cos(th) * 4, 0); force.position.set(x, 0.4, 0.8); force.setDirection(new THREE.Vector3(Math.sign(F) || 1, 0, 0)); force.setLength(Math.max(0.3, Math.abs(F) / 10), 0.3, 0.2);
    hist.push([t % 10, th]); if (hist.length > 1 && hist[hist.length - 1][0] < hist[hist.length - 2][0]) hist = [hist[hist.length - 1]]; cv.setPoints(hist.map(([a, b]) => ax.map(a, Math.max(-0.6, Math.min(0.6, b)), 0))); }
  if (mode === 'poster') for (let i = 0; i < 300; i++) { phys(0.005); if (i % 5 === 0) draw(); }
  draw();
  return sim({ st, P,
    step(dt) { if (mode === 'poster') return; for (let k = 0; k < 10; k++) phys(dt / 10); draw(); },
    action(a) { if (a === 'kick') { w += 1.2; } if (a === 'tuned') { P.kp = 60; P.ki = 2; P.kd = 12; } if (a === 'ponly') { P.ki = 0; P.kd = 0; } if (a === 'over') { P.kp = 140; P.kd = 4; } if (a === 'off') { P.kp = 0; P.ki = 0; P.kd = 0; } },
    readouts: () => [['Pole angle', fmt(th * 57.3, 1) + '°'], ['Cart position', fmt(x, 2) + ' m'], ['Control force', fmt(F, 1) + ' N'], ['Gains P · I · D', fmt(P.kp, 0) + ' · ' + fmt(P.ki, 1) + ' · ' + fmt(P.kd, 1)], ['Status', Math.abs(th) > 1.3 ? 'fallen' : Math.abs(th) < 0.02 && Math.abs(w) < 0.05 ? 'balanced ✓' : 'correcting…']] });
}
