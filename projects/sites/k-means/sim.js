// k-Means Clustering — a classic unsupervised learning algorithm. Pick k centres, assign each point to its nearest
// centre, move each centre to the average of its points, repeat until nothing changes. Data are four hidden
// clusters in 3D; try a k that is too small or too large.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { k: 4, spread: 1.4, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x06060d, cam: { radius: 30, posterRadius: 24, phi: 1.1, theta: 0.5, auto: 0.05 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; const N = 900, COLS = [0xff5c6a, 0x5fd0ff, 0xffd27a, 0x7fffb0, 0xc792ff, 0xff9a4a, 0xffffff, 0x4a8aff];
  scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(20, 20, 20)), new THREE.LineBasicMaterial({ color: 0x30344a })));
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), lab = new Int16Array(N); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false })));
  let cents = [], targets = [], iter = 0, moved = 1, acc = 0, cmesh = [];
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  function data() { const C = [[-5, -4, 3], [5, 4, -2], [-3, 5, -5], [4, -5, 5]]; for (let i = 0; i < N; i++) { const c = C[i % 4], s = 1.2 * P.spread; pos.set([c[0] + gauss() * s, c[1] + gauss() * s, c[2] + gauss() * s], i * 3); } g.attributes.position.needsUpdate = true; init(); }
  function init() { cmesh.forEach((m) => scene.remove(m)); cmesh = []; cents = []; for (let j = 0; j < Math.round(P.k); j++) { const i = (Math.random() * N) | 0; cents.push(new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshStandardMaterial({ color: COLS[j], emissive: COLS[j], emissiveIntensity: 0.5 })); scene.add(m); cmesh.push(m); } targets = cents.map((c) => c.clone()); iter = 0; moved = 1; assign(); }
  function assign() { const c = new THREE.Color(); let changed = 0; for (let i = 0; i < N; i++) { let b = 0, bd = 1e9; cents.forEach((m, j) => { const d = (pos[i * 3] - m.x) ** 2 + (pos[i * 3 + 1] - m.y) ** 2 + (pos[i * 3 + 2] - m.z) ** 2; if (d < bd) { bd = d; b = j; } }); if (lab[i] !== b) changed++; lab[i] = b; c.set(COLS[b]); col.set([c.r, c.g, c.b], i * 3); } g.attributes.color.needsUpdate = true; return changed; }
  function update() { const sums = cents.map(() => [0, 0, 0, 0]); for (let i = 0; i < N; i++) { const s = sums[lab[i]]; s[0] += pos[i * 3]; s[1] += pos[i * 3 + 1]; s[2] += pos[i * 3 + 2]; s[3]++; } targets = sums.map((s, j) => s[3] ? new THREE.Vector3(s[0] / s[3], s[1] / s[3], s[2] / s[3]) : cents[j].clone()); iter++; }
  const inertia = () => { let s = 0; for (let i = 0; i < N; i++) { const m = cents[lab[i]]; s += (pos[i * 3] - m.x) ** 2 + (pos[i * 3 + 1] - m.y) ** 2 + (pos[i * 3 + 2] - m.z) ** 2; } return s; };
  data(); if (mode === 'poster') { for (let k = 0; k < 15; k++) { update(); cents = targets.map((t) => t.clone()); assign(); } }
  cmesh.forEach((m, j) => m.position.copy(cents[j]));
  return sim({ st, P, set(k) { if (k === 'spread') data(); if (k === 'k') init(); },
    action(a) { if (a === 'restart') init(); if (a === 'newdata') data(); if (a === 'k2') { P.k = 2; init(); } if (a === 'k6') { P.k = 6; init(); } },
    step(dt) { if (mode === 'poster') return; let far = 0; cents.forEach((c, j) => { c.lerp(targets[j], Math.min(1, dt * 3 * P.speed)); far = Math.max(far, c.distanceTo(targets[j])); cmesh[j].position.copy(c); cmesh[j].rotation.y += dt; }); acc += dt * P.speed; if (far < 0.05 && acc > 0.6 && moved) { acc = 0; moved = assign(); update(); } },
    readouts: () => [['k (clusters sought)', String(Math.round(P.k))], ['Iterations', String(iter)], ['Points reassigned last step', String(moved)], ['Inertia (within-cluster spread)', fmt(inertia(), 0)], ['Status', moved ? 'converging…' : 'converged']] });
}
