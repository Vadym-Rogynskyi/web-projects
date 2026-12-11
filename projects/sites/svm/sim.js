// Support Vector Machine — find the line (here, a wall in 3D) that separates two classes with the widest possible
// margin. Only the points touching the margin, the support vectors, decide where it goes. The model is trained live
// with sub-gradient descent on the hinge loss; C trades margin width against training mistakes.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { C: 1, gap: 2, n: 50, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 22, posterRadius: 18, phi: 0.7, theta: 0.2, target: [0, 0, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; scene.add(new THREE.GridHelper(16, 16, 0x2a3040, 0x1a2030)); let D = [], w = [0.1, 0], b = 0, it = 0;
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.3 }), 300); pts.frustumCulled = false; scene.add(pts);
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.4, 0.05, 8, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a }), 300); rings.frustumCulled = false; scene.add(rings);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); scene.add(wall);
  const marg = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.5), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })); scene.add(m); return m; });
  const g = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) * 1.2; };
  function gen() { D = []; const n = Math.round(P.n); const dir = [Math.cos(0.5), Math.sin(0.5)]; for (let i = 0; i < n; i++) for (const y of [-1, 1]) { const t = (Math.random() - 0.5) * 12, o = y * (P.gap / 2 + Math.abs(g()) * 0.8 + 0.2) + g() * 0.15; D.push([t * -dir[1] + o * dir[0], t * dir[0] + o * dir[1], y]); } w = [0.1, 0]; b = 0; it = 0; }
  function trainStep(k) { const lam = 1 / (P.C * D.length); for (let s = 0; s < k; s++) { it++; const eta = 1 / (lam * it + 10); const d = D[Math.floor(Math.random() * D.length)]; const m = d[2] * (w[0] * d[0] + w[1] * d[1] + b); w = w.map((v) => v * (1 - eta * lam)); if (m < 1) { w[0] += eta * d[2] * d[0] / D.length * 20; w[1] += eta * d[2] * d[1] / D.length * 20; b += eta * d[2] / D.length * 20; } } }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw() { const nw = Math.hypot(w[0], w[1]) || 1e-9; const ang = Math.atan2(w[1], w[0]); const off = -b / nw; const nx = w[0] / nw, ny = w[1] / nw; wall.position.set(nx * off, 1.5, ny * off); wall.rotation.set(0, Math.atan2(nx, ny), 0); const mw = 1 / nw; marg.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(nx * (off + s * mw), 0.75, ny * (off + s * mw)); m.rotation.copy(wall.rotation); });
    let sv = 0; D.forEach(([x, y, c], i) => { m4.makeTranslation(x, 0.3, y); pts.setMatrixAt(i, m4); col.set(c > 0 ? 0x4ab0ff : 0xff5a7a); pts.setColorAt(i, col); const mg = c * (w[0] * x + w[1] * y + b); m4.makeScale(mg < 1.05 ? 1 : 0.0001, 1, mg < 1.05 ? 1 : 0.0001); m4.setPosition(x, 0.3, y); rings.setMatrixAt(i, m4); if (mg < 1.05) sv++; }); pts.count = rings.count = D.length; pts.instanceMatrix.needsUpdate = true; rings.instanceMatrix.needsUpdate = true; if (pts.instanceColor) pts.instanceColor.needsUpdate = true; return sv; }
  gen(); if (mode === 'poster') trainStep(60000); let sv = draw();
  const accu = () => D.filter(([x, y, c]) => c * (w[0] * x + w[1] * y + b) > 0).length / D.length;
  return sim({ st, P, set(k) { if (k !== 'C') gen(); else it = Math.min(it, 100); },
    step(dt) { if (mode !== 'poster') trainStep(400); sv = draw(); },
    action(a) { if (a === 'soft') P.C = 0.05; if (a === 'hard') P.C = 50; if (a === 'overlap') { P.gap = -0.5; gen(); } if (a === 'clear') { P.gap = 3; gen(); } if (a === 'retrain') gen(); },
    readouts: () => { const nw = Math.hypot(w[0], w[1]); return [['Margin width', fmt(2 / Math.max(1e-6, nw), 2)], ['Support vectors (gold rings)', String(sv)], ['Training accuracy', fmt(accu() * 100, 1) + '%'], ['C (penalty for mistakes)', fmt(P.C, 2)], ['Updates', fmt(it, 0)]]; } });
}
