// 3D Printer — fused-filament printing builds an object one thin layer at a time: the nozzle traces each layer's
// outline (perimeter) then fills the inside with a zig-zag infill. This printer slices a vase-like shape you choose and
// lays down real toolpaths; layer height and infill change the print time and material used.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const SHAPES = ['Vase', 'Twisted tower', 'Bowl'];
export async function create(canvas, { params, mode }) {
  const P = { shape: 0, layer: 0.3, infill: 20, speed: 40, ...params };
  const st = stage(canvas, mode, { clear: 0x0c0d12, cam: { radius: 22, posterRadius: 18, phi: 1.05, theta: 0.6, target: [0, 4, 0], auto: 0.01 }, hemi: [0xffffff, 0x303040, 1.1], sun: [0xffffff, 1.5, 10, 20, 10] });
  const { scene } = st; const H = 9;
  const bed = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0x2a2e3a, metalness: 0.6 })); bed.position.y = -0.15; scene.add(bed); scene.add(new THREE.GridHelper(14, 14, 0x3a4050, 0x3a4050));
  const frameM = new THREE.MeshStandardMaterial({ color: 0x444a58, metalness: 0.7 }); [[-7.5, -7.5], [7.5, -7.5], [-7.5, 7.5], [7.5, 7.5]].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 14, 0.4), frameM); p.position.set(x, 7, z); scene.add(p); });
  const gantry = new THREE.Mesh(new THREE.BoxGeometry(15, 0.4, 0.4), frameM); scene.add(gantry); const head = new THREE.Group(); scene.add(head); head.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshStandardMaterial({ color: 0xff7a2a }))); const noz = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 12).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0xd0a050, metalness: 0.8 })); noz.position.y = -0.9; head.add(noz);
  const MAX = 200000, pa = new Float32Array(MAX * 3), ca = new Float32Array(MAX * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pa, 3)); geo.setAttribute('color', new THREE.BufferAttribute(ca, 3)); geo.setDrawRange(0, 0);
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true })); lines.frustumCulled = false; scene.add(lines);
  let path = [], k = 0, n = 0, layers = 0, length = 0;
  const R = (z, a) => { const s = Math.round(P.shape), u = z / H; if (s === 0) return 2 + 1.6 * Math.sin(u * Math.PI * 1.3 + 0.3) + 0.15 * Math.sin(a * 6); if (s === 1) return 2.6 * (1 + 0.18 * Math.cos(4 * (a + u * 2))); return 1.2 + 3.5 * Math.sqrt(Math.min(1, u * 1.6)); };
  function slice() { path = []; layers = 0; length = 0; const lh = P.layer * 1.0; const hmax = Math.round(P.shape) === 2 ? H * 0.55 : H; for (let z = lh; z <= hmax; z += lh) { layers++; const ring = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; const r = R(z, a); ring.push([Math.cos(a) * r, z, Math.sin(a) * r, 0]); } path.push(...ring);
      if (P.infill > 0 && (z < lh * 4 || Math.round(P.shape) !== 2)) { const sp = Math.max(0.12, 8 / P.infill * 0.5); const rot = layers % 2 ? 0 : Math.PI / 2; const rmin = Math.min(...ring.map((p) => Math.hypot(p[0], p[2]))) * 0.93; let dir = 1; for (let y = -rmin; y <= rmin; y += sp) { const hw = Math.sqrt(rmin * rmin - y * y); const a = [-hw * dir, y], b = [hw * dir, y]; const tr = ([u, v]) => [u * Math.cos(rot) - v * Math.sin(rot), z, u * Math.sin(rot) + v * Math.cos(rot), 1]; path.push(tr(a), tr(b)); dir *= -1; } } }
    for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]); k = 1; n = 0; geo.setDrawRange(0, 0); }
  const col = new THREE.Color(); function lay(m) { for (let q = 0; q < m && k < path.length && n < MAX - 1; q++, k++) { const a = path[k - 1], b = path[k]; if (Math.abs(a[1] - b[1]) > 1e-6) continue; col.setHSL(b[3] ? 0.08 : 0.55, 0.85, b[3] ? 0.55 : 0.6 - b[1] / H * 0.2); pa.set([a[0], a[1], a[2], b[0], b[1], b[2]], n * 3); ca.set([col.r, col.g, col.b, col.r, col.g, col.b], n * 3); n += 2; } geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; const p = path[Math.min(k, path.length - 1)]; head.position.set(p[0], p[1] + 1.4, p[2]); gantry.position.set(0, p[1] + 1.4, p[2]); }
  slice(); if (mode === 'poster') lay(1e6);
  return sim({ st, P, set(key) { if (key !== 'speed') slice(); },
    step(dt) { if (mode === 'poster') return; if (k >= path.length) { slice(); return; } lay(Math.ceil(P.speed * dt * 30)); },
    action(a) { const m = { vase: 0, tower: 1, bowl: 2 }[a]; if (m !== undefined) P.shape = m; if (a === 'fine') P.layer = 0.12; if (a === 'draft') P.layer = 0.5; if (a === 'solid') P.infill = 80; if (a === 'fast') { P.speed = 400; return; } slice(); },
    readouts: () => [['Model', SHAPES[Math.round(P.shape)]], ['Layer height', fmt(P.layer, 2) + ' mm (scaled)'], ['Layers', String(layers)], ['Progress', fmt(Math.min(100, k / path.length * 100), 0) + '%'], ['Toolpath length', fmt(length, 0) + ' units (≈ time and filament)']] });
}
