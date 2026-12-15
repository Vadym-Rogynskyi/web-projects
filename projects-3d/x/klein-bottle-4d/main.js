// The Klein bottle has no inside and no outside, and in our 3D world it must pass through itself. In 4D it doesn't.
// Here it lives in 4D and slowly rotates there; the apparent self-intersection slides and vanishes as it turns.
// Colour encodes the hidden w coordinate. Drag to orbit; tap to toggle the see-through mesh.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x1b1d24, fov: 40, orbit: { radius: 13, phi: 1.2, theta: 0.9, auto: 0.05, min: 5, max: 30 } });
const N = 160, M = 60; const g = new THREE.BufferGeometry(); const pos = new Float32Array((N + 1) * (M + 1) * 3), col = new Float32Array((N + 1) * (M + 1) * 3), idx = [];
for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
W.scene.add(new THREE.HemisphereLight(0xffffff, 0x334, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(5, 8, 4); W.scene.add(dl);
const solid = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.92 })); W.scene.add(solid);
const wire = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.08 })); W.scene.add(wire);
let see = false, a = 0; W.on('tap', () => { see = !see; solid.material.opacity = see ? 0.35 : 0.92; solid.material.depthWrite = !see; wire.material.opacity = see ? 0.25 : 0.08; });
const c = new THREE.Color(), R = 3, r = 1.2;
W.loop((dt) => { a += dt * 0.35; const ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N * Math.PI * 2, v = j / M * Math.PI * 2; let x = (R + r * Math.cos(v)) * Math.cos(u), y = (R + r * Math.cos(v)) * Math.sin(u), z = r * Math.sin(v) * Math.cos(u / 2), w = r * Math.sin(v) * Math.sin(u / 2); const z2 = z * ca - w * sa, w2 = z * sa + w * ca; const k = (i * (M + 1) + j) * 3; pos[k] = x; pos[k + 1] = z2 * 1.6; pos[k + 2] = y; c.setHSL(0.6 + w2 / r * 0.18, 0.75, 0.55); col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; }
  g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  say(see ? 'see-through: watch the crossing region move' : 'one surface, one side, no edge'); stat(`4D rotation ${(a % 6.283).toFixed(2)} rad<br>hue = hidden 4th coordinate`); }, 3);
