// A Mondrian machine: a white slab keeps subdividing itself with black bars, and some rectangles rise out of the plane
// as coloured blocks in red, blue and yellow, like a De Stijl painting growing into architecture. Tap to split again;
// drag to orbit.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0xece8dc, fov: 30, tone: false, orbit: { radius: 34, phi: 0.75, theta: 0.65, auto: 0.04, min: 15, max: 60 } });
W.scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a890, 1.5)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(8, 20, 10); W.scene.add(dl);
const COLS = [0xd52b1e, 0x1f3f99, 0xf2c500, 0xf4f1e8, 0xf4f1e8, 0xf4f1e8, 0xf4f1e8]; const SIZE = 16;
let rects = [], meshes = [], splits = 0; const mats = {}; const mat = (c) => (mats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
const barM = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });
function reset() { rects = [{ x: -SIZE / 2, z: -SIZE / 2, w: SIZE, d: SIZE, c: 0xf4f1e8, h: 0.2, th: 0.2 }]; splits = 0; }
function split() { const cand = rects.filter((r) => r.w > 2.2 || r.d > 2.2); if (!cand.length) { reset(); return; } const r = cand.sort((a, b) => b.w * b.d - a.w * a.d)[Math.floor(Math.random() * Math.min(3, cand.length))]; const vert = r.w > r.d ? true : r.w < r.d ? false : Math.random() < 0.5; const f = 0.3 + Math.random() * 0.4; let a, b; if (vert) { a = { ...r, w: r.w * f }; b = { ...r, x: r.x + r.w * f, w: r.w * (1 - f) }; } else { a = { ...r, d: r.d * f }; b = { ...r, z: r.z + r.d * f, d: r.d * (1 - f) }; } [a, b].forEach((q) => { q.c = COLS[Math.floor(Math.random() * COLS.length)]; q.th = q.c === 0xf4f1e8 ? 0.2 + Math.random() * 0.3 : 0.6 + Math.random() * 4.5; q.h = 0.05; }); rects.splice(rects.indexOf(r), 1, a, b); splits++; }
function sync() { meshes.forEach((m) => W.scene.remove(m)); meshes = []; rects.forEach((r) => { const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.05, r.w - 0.28), 1, Math.max(0.05, r.d - 0.28)), mat(r.c)); m.position.set(r.x + r.w / 2, 0, r.z + r.d / 2); m.userData.r = r; W.scene.add(m); meshes.push(m); }); }
const bars = new THREE.Mesh(new THREE.BoxGeometry(SIZE + 0.3, 0.3, SIZE + 0.3), barM); bars.position.y = -0.05; W.scene.add(bars);
reset(); for (let i = 0; i < 9; i++) split(); sync(); let acc = 0;
W.on('tap', () => { split(); sync(); });
W.loop((dt) => { acc += dt; if (acc > 1.6) { acc = 0; split(); if (splits > 34) { reset(); for (let i = 0; i < 5; i++) split(); } sync(); } meshes.forEach((m) => { const r = m.userData.r; r.h += (r.th - r.h) * Math.min(1, dt * 3); m.scale.y = r.h; m.position.y = r.h / 2 + 0.1; });
  const counts = { red: 0, blue: 0, yellow: 0 }; rects.forEach((r) => { if (r.c === 0xd52b1e) counts.red++; if (r.c === 0x1f3f99) counts.blue++; if (r.c === 0xf2c500) counts.yellow++; }); say(`composition no. ${splits}`); stat(`${rects.length} rectangles · ${counts.red} red · ${counts.blue} blue · ${counts.yellow} yellow`); }, 6);
