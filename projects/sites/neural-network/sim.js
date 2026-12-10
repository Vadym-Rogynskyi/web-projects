// Neural Network — a tiny network (2 inputs → 8 → 8 → 1 neurons, tanh activations) learns to separate two classes
// of points by gradient descent and backpropagation, trained live in your browser. The floor shows its prediction
// everywhere; the 3D diagram shows the weights (blue positive, red negative, thicker = stronger).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { data: 0, lr: 0.03, hidden: 8, ...params };
  const st = stage(canvas, mode, { clear: 0x06060d, cam: { radius: 30, posterRadius: 24, phi: 1.05, theta: 0.5, target: [0, 3, 0], auto: 0.02 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; const G = 60, SZ = 14;
  const fc = document.createElement('canvas'); fc.width = fc.height = G; const fx = fc.getContext('2d'), img = fx.createImageData(G, G), tex = new THREE.CanvasTexture(fc); tex.magFilter = THREE.LinearFilter;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshBasicMaterial({ map: tex })); floor.rotation.x = -Math.PI / 2; floor.position.x = -4; scene.add(floor);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial(), 400); dots.frustumCulled = false; scene.add(dots);
  let X = [], Y = [], W = [], B = [], sizes = [], epoch = 0, loss = 0, acc = 0, netGrp = new THREE.Group(); scene.add(netGrp);
  const rnd = () => (Math.random() * 2 - 1);
  function data() { X = []; Y = []; const k = Math.round(P.data); for (let i = 0; i < 300; i++) { let x, y, c = i % 2;
      if (k === 0) { const r = c ? 0.6 + Math.random() * 0.35 : Math.random() * 0.4, a = Math.random() * 6.283; x = r * Math.cos(a); y = r * Math.sin(a); }
      else if (k === 1) { const t = Math.random() * 3 + 0.2, a = t * 2.2 + c * Math.PI; x = t / 3.4 * Math.cos(a) + rnd() * 0.04; y = t / 3.4 * Math.sin(a) + rnd() * 0.04; }
      else { x = rnd(); y = rnd(); c = (x * y > 0) ? 1 : 0; }
      X.push([x, y]); Y.push(c); }
    const m4 = new THREE.Matrix4(), cA = new THREE.Color(0xffa040), cB = new THREE.Color(0x40b0ff); X.forEach(([x, y], i) => { m4.makeTranslation(-4 + x * SZ / 2, 0.2, -y * SZ / 2); dots.setMatrixAt(i, m4); dots.setColorAt(i, Y[i] ? cA : cB); }); dots.count = X.length; dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true; }
  function init() { const h = Math.round(P.hidden); sizes = [2, h, h, 1]; W = []; B = []; for (let l = 0; l < 3; l++) { W.push(Array.from({ length: sizes[l + 1] }, () => Array.from({ length: sizes[l] }, () => rnd() * Math.sqrt(2 / sizes[l])))); B.push(new Array(sizes[l + 1]).fill(0)); } epoch = 0; drawNet(); }
  function forward(x) { const a = [x]; for (let l = 0; l < 3; l++) { const z = W[l].map((row, j) => row.reduce((s, w, i) => s + w * a[l][i], B[l][j])); a.push(l < 2 ? z.map(Math.tanh) : z.map((v) => 1 / (1 + Math.exp(-v)))); } return a; }
  function train() { const gW = W.map((L) => L.map((r) => r.map(() => 0))), gB = B.map((b) => b.map(() => 0)); let Ls = 0, ok = 0;
    X.forEach((x, n) => { const a = forward(x), p = a[3][0], y = Y[n]; Ls += -(y * Math.log(p + 1e-9) + (1 - y) * Math.log(1 - p + 1e-9)); if ((p > 0.5) === !!y) ok++; let d = [p - y];
      for (let l = 2; l >= 0; l--) { for (let j = 0; j < sizes[l + 1]; j++) { gB[l][j] += d[j]; for (let i = 0; i < sizes[l]; i++) gW[l][j][i] += d[j] * a[l][i]; } if (l > 0) d = a[l].map((v, i) => (1 - v * v) * W[l].reduce((s, row, j) => s + row[i] * d[j], 0)); } });
    const lr = P.lr * 10 / X.length; for (let l = 0; l < 3; l++) { W[l].forEach((r, j) => r.forEach((_, i) => (r[i] -= lr * gW[l][j][i]))); B[l].forEach((_, j) => (B[l][j] -= lr * gB[l][j])); } loss = Ls / X.length; acc = ok / X.length; epoch++; }
  function drawField() { for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const p = forward([i / (G - 1) * 2 - 1, 1 - j / (G - 1) * 2])[3][0], o = (j * G + i) * 4; img.data[o] = 30 + 200 * p; img.data[o + 1] = 60 + 70 * p; img.data[o + 2] = 200 - 170 * p; img.data[o + 3] = 255; } fx.putImageData(img, 0, 0); tex.needsUpdate = true; }
  function drawNet() { netGrp.clear(); const xs = [6, 8.5, 11, 13.5], pos = sizes.map((n, l) => Array.from({ length: n }, (_, j) => new THREE.Vector3(xs[l], 2 + (j - (n - 1) / 2) * 0.9, 0)));
    pos.forEach((L) => L.forEach((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshStandardMaterial({ color: 0xdfe6ff })); s.position.copy(p); netGrp.add(s); }));
    for (let l = 0; l < 3; l++) for (let j = 0; j < sizes[l + 1]; j++) for (let i = 0; i < sizes[l]; i++) { const w = W[l][j][i], a = pos[l][i], b = pos[l + 1][j], len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 5), new THREE.MeshBasicMaterial({ color: w > 0 ? 0x4aa8ff : 0xff5c5c, transparent: true, opacity: Math.min(0.9, 0.15 + Math.abs(w) * 0.4) })); m.scale.set(Math.min(0.08, 0.008 + Math.abs(w) * 0.025), len, Math.min(0.08, 0.008 + Math.abs(w) * 0.025)); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); netGrp.add(m); } }
  data(); init(); if (mode === 'poster') { P.data = 1; data(); for (let k = 0; k < 600; k++) train(); drawNet(); } drawField();
  let t = 0;
  return sim({ st, P, set(k) { if (k === 'data') data(); if (k !== 'lr') init(); drawField(); },
    action(a) { if (a === 'reset') init(); const m = { circles: 0, spiral: 1, xor: 2 }[a]; if (m !== undefined) { P.data = m; data(); init(); } drawField(); },
    step(dt) { if (mode === 'poster') return; for (let k = 0; k < 6; k++) train(); t += dt; if (t > 0.15) { t = 0; drawField(); drawNet(); } },
    readouts: () => [['Data set', ['Circles', 'Spiral', 'XOR (quadrants)'][Math.round(P.data)]], ['Training rounds (epochs)', String(epoch)], ['Loss (cross-entropy)', fmt(loss, 3)], ['Accuracy', fmt(acc * 100, 1) + '%'], ['Network', '2 → ' + Math.round(P.hidden) + ' → ' + Math.round(P.hidden) + ' → 1']] });
}
