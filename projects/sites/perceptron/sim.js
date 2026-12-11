// Perceptron — the first learning machine (Rosenblatt, 1958). It draws a line, and every time it misclassifies a point
// it nudges the line toward it: w ← w + η·y·x. On separable data it is guaranteed to converge; on XOR it never can,
// which stalled neural-network research for a decade.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { lr: 0.1, data: 0, speed: 8, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 20, posterRadius: 17, phi: 0.75, theta: 0.2, auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; scene.add(new THREE.GridHelper(14, 14, 0x2a3040, 0x1a2030)); let D = [], w = [0, 0, 0], updates = 0, epochErr = 0, ep = 0, i = 0, lastErr = 0;
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial(), 200); pts.frustumCulled = false; scene.add(pts);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.5), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); scene.add(wall);
  const flash = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); scene.add(flash);
  function gen() { D = []; const k = Math.round(P.data); for (let n = 0; n < 80; n++) { const x = (Math.random() - 0.5) * 12, y = (Math.random() - 0.5) * 12; let c; if (k === 0) c = (x * 0.6 + y + 1 > 0) ? 1 : -1; else if (k === 1) { c = (x * 0.6 + y + 1 > 0) ? 1 : -1; if (Math.random() < 0.08) c = -c; } else c = (x * y > 0) ? 1 : -1; D.push([x, y, c]); } w = [Math.random() - 0.5, Math.random() - 0.5, 0]; updates = 0; ep = 0; i = 0; epochErr = 0; }
  function stepOne() { const [x, y, c] = D[i]; const s = w[0] * x + w[1] * y + w[2]; if ((s >= 0 ? 1 : -1) !== c) { w[0] += P.lr * c * x; w[1] += P.lr * c * y; w[2] += P.lr * c * 4; updates++; epochErr++; flash.position.set(x, 0.05, y); flash.scale.setScalar(1.5); } i++; if (i >= D.length) { i = 0; ep++; lastErr = epochErr; epochErr = 0; } }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw() { D.forEach(([x, y, c], k) => { m4.makeTranslation(x, 0.25, y); pts.setMatrixAt(k, m4); const ok = ((w[0] * x + w[1] * y + w[2] >= 0) ? 1 : -1) === c; col.set(c > 0 ? (ok ? 0x4ab0ff : 0x9ad0ff) : (ok ? 0xff5a7a : 0xffb0c0)); pts.setColorAt(k, col); }); pts.count = D.length; pts.instanceMatrix.needsUpdate = true; pts.instanceColor.needsUpdate = true; const n = Math.hypot(w[0], w[1]) || 1e-9; const nx = w[0] / n, ny = w[1] / n, off = -w[2] / n; wall.position.set(nx * off, 1.25, ny * off); wall.rotation.set(0, Math.atan2(nx, ny), 0); flash.scale.multiplyScalar(0.9); }
  gen(); if (mode === 'poster') for (let k = 0; k < 4000; k++) stepOne(); draw(); let acc = 0;
  const err = () => D.filter(([x, y, c]) => ((w[0] * x + w[1] * y + w[2] >= 0) ? 1 : -1) !== c).length;
  return sim({ st, P, set(k) { if (k === 'data') gen(); },
    step(dt) { if (mode !== 'poster') { acc += dt * P.speed; while (acc > 1) { acc--; stepOne(); } } draw(); },
    action(a) { if (a === 'sep') { P.data = 0; gen(); } if (a === 'noisy') { P.data = 1; gen(); } if (a === 'xor') { P.data = 2; gen(); } if (a === 'fast') P.speed = 200; },
    readouts: () => [['Data', ['linearly separable', 'separable + 8% noise', 'XOR (not separable)'][Math.round(P.data)]], ['Epochs', String(ep)], ['Weight updates', String(updates)], ['Misclassified now', err() + ' / ' + D.length], ['Status', err() === 0 ? 'converged ✓' : Math.round(P.data) === 2 ? 'cannot converge on XOR' : 'learning…']] });
}
