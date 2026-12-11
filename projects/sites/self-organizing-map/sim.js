// Self-Organizing Map — a Kohonen network: a flexible 2D sheet of neurons that unfolds to cover the shape of 3D data.
// Each step, the neuron nearest a random sample and its grid neighbours move toward it, with a shrinking radius and
// learning rate. The sheet wraps around a sphere, a torus or a twisted ribbon. Real SOM algorithm.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { shape: 0, size: 20, speed: 200, ...params };
  const st = stage(canvas, mode, { clear: 0x07060d, cam: { radius: 14, posterRadius: 12, phi: 1.1, theta: 0.5, auto: 0.015 }, hemi: [0xffffff, 0x202040, 1.1], sun: [0xffffff, 1.2, 5, 10, 5] });
  const { scene } = st; let N, W, it = 0, mesh, cloud;
  const sample = () => { const k = Math.round(P.shape); const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI * 2; if (k === 0) { const z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z); return new THREE.Vector3(r * Math.cos(u), z, r * Math.sin(u)).multiplyScalar(3); } if (k === 1) return new THREE.Vector3((3 + Math.cos(v)) * Math.cos(u), Math.sin(v), (3 + Math.cos(v)) * Math.sin(u)); const t = (Math.random() - 0.5) * 8, w = (Math.random() - 0.5) * 2; return new THREE.Vector3(t, w * Math.cos(t * 0.6), w * Math.sin(t * 0.6)); };
  function reset() { [mesh, cloud].forEach((m) => m && scene.remove(m)); N = Math.round(P.size); W = Array.from({ length: N * N }, () => new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5)); it = 0;
    const geo = new THREE.PlaneGeometry(1, 1, N - 1, N - 1); mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x7a8aff, side: THREE.DoubleSide, wireframe: false, roughness: 0.4, metalness: 0.2, transparent: true, opacity: 0.85 })); mesh.frustumCulled = false; scene.add(mesh); const wf = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })); mesh.add(wf); mesh.userData.wf = wf;
    const pts = Array.from({ length: 1500 }, sample); cloud = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xffd23a, size: 0.05, transparent: true, opacity: 0.5 })); scene.add(cloud); }
  const T = 20000;
  function train(k) { for (let s = 0; s < k; s++) { const x = sample(); let bi = 0, bd = Infinity; for (let i = 0; i < W.length; i++) { const d = W[i].distanceToSquared(x); if (d < bd) { bd = d; bi = i; } } const f = Math.min(1, it / T); const rad = (N / 2) * Math.pow(0.5 / (N / 2), f), lr = 0.5 * Math.pow(0.02 / 0.5, f); const bx = bi % N, by = Math.floor(bi / N); const R = Math.ceil(rad * 2); for (let y = Math.max(0, by - R); y <= Math.min(N - 1, by + R); y++) for (let xx = Math.max(0, bx - R); xx <= Math.min(N - 1, bx + R); xx++) { const d2 = (xx - bx) ** 2 + (y - by) ** 2; const h = Math.exp(-d2 / (2 * rad * rad)); W[y * N + xx].lerp(x, lr * h); } it++; } }
  function draw() { const pos = mesh.geometry.attributes.position; W.forEach((w, i) => pos.setXYZ(i, w.x, w.y, w.z)); pos.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.remove(mesh.userData.wf); mesh.userData.wf.geometry.dispose(); const wf = new THREE.LineSegments(new THREE.WireframeGeometry(mesh.geometry), mesh.userData.wf.material); mesh.add(wf); mesh.userData.wf = wf; }
  reset(); if (mode === 'poster') train(T); draw(); let frame = 0;
  return sim({ st, P, set(k) { if (k !== 'speed') reset(); },
    step(dt) { if (mode === 'poster') return; if (it < T * 1.2) train(Math.ceil(P.speed * dt * 10)); if (++frame % 2 === 0) draw(); },
    action(a) { const m = { sphere: 0, torus: 1, ribbon: 2 }[a]; if (m !== undefined) { P.shape = m; reset(); } if (a === 'restart') reset(); if (a === 'turbo') P.speed = 3000; },
    readouts: () => { const f = Math.min(1, it / T); return [['Data shape', ['sphere', 'torus', 'twisted ribbon'][Math.round(P.shape)]], ['Neurons', N + ' × ' + N], ['Training steps', fmt(it, 0)], ['Neighbourhood radius', fmt((N / 2) * Math.pow(0.5 / (N / 2), f), 2)], ['Learning rate', fmt(0.5 * Math.pow(0.04, f), 3)]]; } });
}
