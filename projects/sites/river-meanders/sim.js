// River Meanders — a river wanders across its floodplain: the outside of every bend erodes and the
// inside builds up, so loops grow until the river cuts across a neck and abandons an oxbow lake.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { erosion: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x9ec6e6, sky: [[0, '#5a9ad0'], [0.5, '#d8eaf6'], [1, '#3a4a30']], fog: [0xd8eaf6, 140, 360], cam: { radius: 130, posterRadius: 105, phi: 0.72, theta: 0.2, auto: 0.012 }, hemi: [0xffffff, 0x4a5a30, 1.0], sun: [0xfff2d8, 1.6, 40, 90, 30] });
  const { scene } = st;
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), new THREE.MeshStandardMaterial({ color: 0x7a9a4a, roughness: 1 })); plain.rotation.x = -Math.PI / 2; scene.add(plain);
  const r0 = Math.random; for (let i = 0; i < 220; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 6), new THREE.MeshStandardMaterial({ color: 0x3f6b2c })); t.position.set((r0() - 0.5) * 250, 2, (r0() > 0.5 ? 1 : -1) * (55 + r0() * 25)); scene.add(t); }
  let pts = []; const oxbows = [], scars = [];
  function reset() { pts = []; for (let x = -120; x <= 120; x += 2) pts.push(new THREE.Vector2(x, Math.sin(x * 0.05) * 4 + (Math.random() - 0.5) * 1.5)); oxbows.forEach((o) => scene.remove(o)); oxbows.length = 0; scars.forEach((o) => scene.remove(o)); scars.length = 0; cutoffs = 0; t = 0; }
  let cutoffs = 0, t = 0;
  function step() {
    const n = pts.length, k = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n);
    for (let i = 1; i < n - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1]; const d1x = b.x - a.x, d1y = b.y - a.y, d2x = c.x - b.x, d2y = c.y - b.y; const cr = d1x * d2y - d1y * d2x, l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y); k[i] = cr / (l1 * l2 * (l1 + l2) * 0.5 + 1e-6); const tx = c.x - a.x, ty = c.y - a.y, tl = Math.hypot(tx, ty) || 1; nx[i] = -ty / tl; ny[i] = tx / tl; }
    // migration rate depends on curvature a little upstream (Ikeda-type lag), pushing bends outward and downstream
    for (let i = 3; i < n - 1; i++) { const kk = 0.5 * k[i] + 0.3 * k[i - 1] + 0.2 * k[i - 3], m = Math.max(-0.25, Math.min(0.25, -kk * 3 * P.erosion)); pts[i].x += nx[i] * m; pts[i].y += ny[i] * m; pts[i].y = Math.max(-62, Math.min(62, pts[i].y)); }
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < pts.length - 1; i++) { pts[i].x += (0.5 * (pts[i - 1].x + pts[i + 1].x) - pts[i].x) * 0.25; pts[i].y += (0.5 * (pts[i - 1].y + pts[i + 1].y) - pts[i].y) * 0.25; } // bank smoothing
    // resample to keep even spacing
    const out = [pts[0].clone()]; let need = 2;
    for (let i = 1; i < pts.length; i++) { let a = pts[i - 1], seg = pts[i].distanceTo(a), pos = 0; while (seg - pos >= need) { pos += need; const f = pos / seg; out.push(new pts[0].constructor(a.x + (pts[i].x - a.x) * f, a.y + (pts[i].y - a.y) * f)); need = 2; } need -= seg - pos; }
    out.push(pts[pts.length - 1].clone());
    pts = out;
    // neck cutoffs → oxbow lakes
    for (let i = 0; i < pts.length; i++) for (let j = i + 12; j < Math.min(pts.length, i + 160); j++) {
      if (pts[i].distanceToSquared(pts[j]) < 9) { const loop = pts.slice(i, j + 1); addOxbow(loop); pts = pts.slice(0, i + 1).concat(pts.slice(j)); cutoffs++; return; }
    }
    t++;
  }
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x4f8fa8, roughness: 0.2 }), scarMat = new THREE.MeshStandardMaterial({ color: 0xa99a6a, roughness: 1 });
  function ribbon(points, w, mat, y) { const g = new THREE.BufferGeometry(), arr = []; for (let i = 0; i < points.length - 1; i++) { const a = points[i], b = points[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, ox = -dy / l * w, oy = dx / l * w; arr.push(a.x + ox, y, a.y + oy, a.x - ox, y, a.y - oy, b.x + ox, y, b.y + oy, a.x - ox, y, a.y - oy, b.x - ox, y, b.y - oy, b.x + ox, y, b.y + oy); } g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; return m; }
  function addOxbow(loop) { const m = ribbon(loop.slice(2, -2), 1.6, lakeMat, 0.12); scene.add(m); oxbows.push(m); if (oxbows.length > 14) { const o = oxbows.shift(); scene.remove(o); } }
  let river = null, bars = null;
  const water = new THREE.MeshPhysicalMaterial({ color: 0x3f8fbf, roughness: 0.15, clearcoat: 1 });
  function draw() {
    if (river) { scene.remove(river); river.geometry.dispose(); } if (bars) { scene.remove(bars); bars.geometry.dispose(); }
    bars = ribbon(pts, 4.2, scarMat, 0.08); scene.add(bars); river = ribbon(pts, 2.0, water, 0.2); scene.add(river);
  }
  reset(); for (let k = 0; k < (mode === 'poster' ? 2600 : 900); k++) step(); draw();
  const sinuosity = () => { let L = 0; for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]); return L / pts[0].distanceTo(pts[pts.length - 1]); };
  let acc = 0;
  return sim({
    st, P,
    action(a) { if (a === 'reset') { reset(); draw(); } if (a === 'flood') { for (let k = 0; k < 150; k++) step(); draw(); } },
    step(dt) { if (mode === 'poster') return; acc += dt * 30 * P.speed; let ch = false; while (acc >= 1) { step(); acc--; ch = true; } if (ch) draw(); },
    readouts: () => [
      ['Sinuosity', fmt(sinuosity(), 2) + ' (channel length ÷ valley length)'],
      ['Oxbow lakes formed', String(cutoffs)],
      ['Model time', `${fmt(t / 10, 0)} centuries`],
      ['Erosion rate', fmt(P.erosion, 2) + '×'],
    ],
  });
}
