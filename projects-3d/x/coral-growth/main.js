// A coral reef grown by random walks. Particles wander through the water until they touch the reef and stick —
// diffusion-limited aggregation, the same process that shapes some corals, frost and lightning. Branches reach out
// because tips catch wanderers first. Colours show age. Tap to plant a new reef; drag to orbit.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x041a2a, fov: 45, fog: [0x062a3e, 0.02], orbit: { radius: 34, phi: 1.15, theta: 0.5, auto: 0.06, min: 12, max: 60, target: [0, 6, 0] }, exposure: 1.1 });
W.scene.add(new THREE.HemisphereLight(0xa0e0ff, 0x10202a, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(5, 20, 8); W.scene.add(dl);
const sand = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshLambertMaterial({ color: 0xc8b890 })); sand.rotation.x = -Math.PI / 2; W.scene.add(sand);
const G = 64, cells = new Uint8Array(G * G * G); const id = (x, y, z) => x + G * (y + G * z); const MAX = 9000;
const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAX); mesh.count = 0; W.scene.add(mesh);
let n = 0, pal = 0; const PALS = [[0.0, 0.08], [0.85, 0.95], [0.5, 0.6]]; const m4 = new THREE.Matrix4(), c = new THREE.Color(); const S = 0.45, off = G / 2;
function add(x, y, z) { cells[id(x, y, z)] = 1; if (n >= MAX) return; m4.makeTranslation((x - off) * S, y * S, (z - off) * S); mesh.setMatrixAt(n, m4); const [a, b] = PALS[pal]; c.setHSL(a + (b - a) * Math.min(1, n / 6000), 0.75, 0.6 - 0.25 * Math.min(1, n / 7000)); mesh.setColorAt(n, c); n++; mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
function reset() { cells.fill(0); n = 0; mesh.count = 0; pal = (pal + 1) % PALS.length; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r = k ? 9 : 0; add(Math.round(off + Math.cos(a) * r), 0, Math.round(off + Math.sin(a) * r)); } }
let top = 1; const nb = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function walker() { let a = Math.random() * 6.28, r = 2 + Math.random() * (G / 2 - 4); let x = Math.round(off + Math.cos(a) * r), z = Math.round(off + Math.sin(a) * r), y = Math.min(G - 2, top + 4); for (let s = 0; s < 3000; s++) { const d = nb[Math.floor(Math.random() * 6)]; x += d[0]; y += d[1] - (Math.random() < 0.12 ? 1 : 0); z += d[2]; if (x < 1 || z < 1 || x > G - 2 || z > G - 2 || y > G - 2) return; if (y < 0) y = 0; for (const e of nb) { const X = x + e[0], Y = y + e[1], Z = z + e[2]; if (Y >= 0 && cells[id(X, Y, Z)]) { add(x, y, z); top = Math.max(top, y + 1); return; } } } }
W.on('tap', () => { reset(); top = 1; }); reset();
W.loop((dt) => { if (n < MAX) for (let k = 0; k < 60; k++) walker(); else { reset(); top = 1; } say(n < 300 ? 'larvae settling…' : n < 3000 ? 'branches reaching for the drifting food' : 'a reef of fractal branches'); stat(`${n.toLocaleString()} polyps · height ${(top * S * 10).toFixed(0)} cm<br>fractal dimension ≈ 2.5 (3D DLA)`); }, 12, 1 / 30);
