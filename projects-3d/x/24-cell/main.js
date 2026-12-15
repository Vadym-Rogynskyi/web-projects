// The 24-cell: a regular 4D solid with no 3D counterpart, built from 24 octahedra. Shown as stained glass — 96
// triangular faces tinted by depth in w — slowly double-rotating so it passes through itself. Tap: glass / edges / both.
import { world, THREE, say, stat, rot4, proj4 } from '../kit/imm.js';
const W = world({ clear: 0x0a1612, fov: 42, orbit: { radius: 8, phi: 1.2, theta: 0.6, auto: 0.04, min: 4, max: 20 } });
W.scene.add(new THREE.HemisphereLight(0xeaffff, 0x203020, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(3, 5, 2); W.scene.add(dl);
const V = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (const a of [1, -1]) for (const b of [1, -1]) { const v = [0, 0, 0, 0]; v[i] = a; v[j] = b; V.push(v); }
const d2 = (a, b) => a.reduce((s, x, k) => s + (x - b[k]) ** 2, 0); const E = [], F = [];
for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) if (Math.abs(d2(V[i], V[j]) - 2) < 1e-6) E.push([i, j]);
for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) for (let k = j + 1; k < 24; k++) if ([[i, j], [j, k], [i, k]].every(([a, b]) => Math.abs(d2(V[a], V[b]) - 2) < 1e-6)) F.push([i, j, k]);
const fg = new THREE.BufferGeometry(); const fp = new Float32Array(F.length * 9), fc = new Float32Array(F.length * 9); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
const glass = new THREE.Mesh(fg, new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.32, side: THREE.DoubleSide, roughness: 0.1, metalness: 0, depthWrite: false, clearcoat: 1 })); W.scene.add(glass);
const eg = new THREE.BufferGeometry(); const ep = new Float32Array(E.length * 6); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); const edges = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0xf0ffe8, transparent: true, opacity: 0.85 })); W.scene.add(edges);
const MODES = ['stained glass + leading', 'stained glass', 'wire frame']; let mode = 0, a = 0; W.on('tap', () => { mode = (mode + 1) % 3; glass.visible = mode < 2; edges.visible = mode !== 1; });
const c = new THREE.Color();
W.loop((dt) => { a += dt * 0.3; const P = V.map((v) => rot4(rot4(v.slice(), [0, 3], a), [1, 2], a * 0.618)); const Q = P.map((p) => proj4(p, 2.6));
  F.forEach((f, n) => f.forEach((vi, k) => { const q = Q[vi]; fp.set([q[0] * 1.6, q[1] * 1.6, q[2] * 1.6], (n * 3 + k) * 3); c.setHSL(0.35 + 0.25 * Math.sin(P[vi][3] * 1.3 + n * 0.07), 0.7, 0.55); fc.set([c.r, c.g, c.b], (n * 3 + k) * 3); }));
  E.forEach(([i, j], n) => { ep.set(Q[i].slice(0, 3).map((x) => x * 1.6), n * 6); ep.set(Q[j].slice(0, 3).map((x) => x * 1.6), n * 6 + 3); });
  fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = eg.attributes.position.needsUpdate = true; fg.computeVertexNormals();
  say(MODES[mode]); stat(`24 vertices · ${E.length} edges<br>${F.length} triangles · 24 octahedral cells<br>self-dual · no 3D analogue`); }, 3);
