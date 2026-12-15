// A duoprism: the 4D product of two polygons, a p-gon × q-gon. Its cells are two rings of prisms that interlock
// like chain links through the fourth dimension. Here every polygon ring is a different neon colour on a tunnel of
// light. Tap to step through 3×3, 4×6, 5×8, 6×12 ... ; drag to orbit.
import { world, THREE, say, stat, rot4, proj4 } from '../kit/imm.js';
const W = world({ clear: 0x000000, fov: 45, fog: [0x000000, 0.04], orbit: { radius: 9, phi: 1.3, theta: 0.2, auto: 0.05, min: 3, max: 20 }, exposure: 1.3 });
const PQ = [[3, 3], [4, 6], [5, 8], [6, 12], [8, 8], [12, 24], [3, 30]]; let k = 2, group = null, a = 0;
const tubes = []; function build() { if (group) W.scene.remove(group); group = new THREE.Group(); W.scene.add(group); tubes.length = 0; const [p, q] = PQ[k];
  // rings: for each i (p-gon vertex) a q-ring, and for each j a p-ring
  for (let i = 0; i < p; i++) tubes.push({ kind: 'q', i, col: new THREE.Color().setHSL(i / p, 1, 0.55) }); for (let j = 0; j < q; j++) tubes.push({ kind: 'p', j, col: new THREE.Color().setHSL(0.55 + 0.1 * Math.sin(j), 0.3, 0.75) });
  tubes.forEach((tb) => { tb.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: tb.col, transparent: true, opacity: tb.kind === 'q' ? 1 : 0.35 })); group.add(tb.mesh); }); }
W.on('tap', () => { k = (k + 1) % PQ.length; build(); }); build();
const pt = (i, j, p, q) => { const A = 2 * Math.PI * i / p, B = 2 * Math.PI * j / q; return [Math.cos(A), Math.sin(A), Math.cos(B), Math.sin(B)].map((x) => x / Math.SQRT2); };
W.loop((dt) => { a += dt * 0.3; const [p, q] = PQ[k]; tubes.forEach((tb) => { const pts = []; const n = tb.kind === 'q' ? q : p; for (let m = 0; m <= n; m++) { const v = tb.kind === 'q' ? pt(tb.i, m % q, p, q) : pt(m % p, tb.j, p, q); rot4(v, [0, 2], a); rot4(v, [1, 3], a * 0.5); const r = proj4(v, 1.25); pts.push(new THREE.Vector3(r[0] * 3, r[1] * 3, r[2] * 3)); } tb.mesh.geometry.dispose(); tb.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), n * 4, tb.kind === 'q' ? 0.05 : 0.025, 6, false); });
  say(`${p}-gon × ${q}-gon duoprism`); stat(`${p * q} vertices · ${2 * p * q} edges<br>${p} ${q}-gonal prisms + ${q} ${p}-gonal prisms`); }, 2);
