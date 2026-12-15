// A tesseract (4D hypercube) rotating in up to six planes at once, projected into 3D by perspective from the 4th
// dimension. Edges nearer in w glow thicker and warmer. Tap to cycle rotation planes; drag to turn it in XW/YW.
import { world, THREE, say, stat, rot4, proj4, POSTER } from '../kit/imm.js';
const W = world({ clear: 0x020206, fov: 45, orbit: { radius: 9, phi: 1.25, theta: 0.5, auto: 0.05, min: 4, max: 20 }, exposure: 1.2 });
const V = []; for (let i = 0; i < 16; i++) V.push([0, 1, 2, 3].map((k) => ((i >> k) & 1 ? 1 : -1)));
const E = []; for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { const j = i ^ (1 << k); if (j > i) E.push([i, j]); }
const PLANES = [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3]], PN = ['XY', 'XZ', 'YZ', 'XW', 'YW', 'ZW'];
const SETS = [[3], [3, 4], [3, 4, 5], [0, 5], [0, 1, 2, 3, 4, 5], [5]]; let si = 2;
const cyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
const eM = new THREE.InstancedMesh(cyl, new THREE.MeshBasicMaterial({ color: 0xffffff }), E.length); W.scene.add(eM);
const vM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), 16); W.scene.add(vM);
const glow = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 1.6, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, vertexColors: true })); W.scene.add(glow);
const gp = new Float32Array(48), gc = new Float32Array(48); glow.geometry.setAttribute('position', new THREE.BufferAttribute(gp, 3)); glow.geometry.setAttribute('color', new THREE.BufferAttribute(gc, 3));
const grid = new THREE.GridHelper(40, 40, 0x221a44, 0x110d22); grid.position.y = -4; W.scene.add(grid);
const ang = [0, 0, 0, 0, 0, 0], O = new THREE.Object3D(), col = new THREE.Color(); let dragA = [0, 0];
W.on('tap', () => { si = (si + 1) % SETS.length; });
W.on('move', (p) => { if (p.down) { dragA[0] += p.dx * 2; dragA[1] += p.dy * 2; } });
W.loop((dt, t) => {
  SETS[si].forEach((k) => (ang[k] += dt * (0.35 + 0.12 * k)));
  const P = V.map((v) => { let p = v.slice(); PLANES.forEach((pl, k) => rot4(p, pl, ang[k])); rot4(p, [0, 3], dragA[0]); rot4(p, [1, 3], dragA[1]); return p; });
  const Q3 = P.map((p) => proj4(p, 3.2));
  E.forEach(([a, b], i) => { const A = new THREE.Vector3(...Q3[a].slice(0, 3)), B = new THREE.Vector3(...Q3[b].slice(0, 3)); const w = (P[a][3] + P[b][3]) / 2; const r = 0.025 + 0.045 * (w + 1.6) / 3.2; O.position.copy(A); O.lookAt(B); O.scale.set(r, r, A.distanceTo(B)); O.updateMatrix(); eM.setMatrixAt(i, O.matrix); eM.setColorAt(i, col.setHSL(0.72 - (w + 1.6) / 3.2 * 0.62, 1, 0.55)); });
  P.forEach((p, i) => { const q = Q3[i], s = 0.06 + 0.07 * (p[3] + 1.6) / 3.2; O.position.set(q[0], q[1], q[2]); O.scale.setScalar(s); O.quaternion.identity(); O.updateMatrix(); vM.setMatrixAt(i, O.matrix); col.setHSL(0.72 - (p[3] + 1.6) / 3.2 * 0.62, 1, 0.65); vM.setColorAt(i, col); gp.set([q[0], q[1], q[2]], i * 3); gc.set([col.r * 0.6, col.g * 0.6, col.b * 0.6], i * 3); });
  eM.instanceMatrix.needsUpdate = vM.instanceMatrix.needsUpdate = true; eM.instanceColor.needsUpdate = vM.instanceColor.needsUpdate = true; glow.geometry.attributes.position.needsUpdate = glow.geometry.attributes.color.needsUpdate = true;
  say('rotating in ' + SETS[si].map((k) => PN[k]).join(' + '));
  stat(`16 vertices · 32 edges<br>24 squares · 8 cubes<br>warm = near in w · cool = far`);
}, 3);
