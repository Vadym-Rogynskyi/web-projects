// The Hopf fibration: the 3-sphere (in 4D) is made entirely of circles, one for each point of an ordinary sphere,
// every circle linked with every other. Stereographic projection shows them as interlocking rings forming nested tori.
// Pastel ink on paper. Drag to rotate the 4D sphere; tap to change which latitudes of the base sphere are drawn.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0xf4efe6, fov: 40, tone: false, orbit: { radius: 14, phi: 1.15, theta: 0.4, auto: 0.06, min: 5, max: 30 } });
const SETS = [[0.35, 0.8, 1.25], [0.5, 1.0, 1.5, 2.0, 2.5], [Math.PI / 2], [0.2, 0.6, 1.0, 1.4, 1.8, 2.2, 2.6, 2.95]]; let si = 0, lines = [], rot = 0, drag = 0;
// base inset sphere
const inset = new THREE.Group(); W.scene.add(W.cam); W.cam.add(inset); const insetDots = []; inset.add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xdedad0, wireframe: true, transparent: true, opacity: 0.5 })));
function fiber(theta, phi, N = 160) { // base point on S2 -> circle in S3
  const pts = []; const a = Math.cos(theta / 2), b = Math.sin(theta / 2);
  for (let i = 0; i <= N; i++) { const s = (i / N) * Math.PI * 2; pts.push([a * Math.cos(s), a * Math.sin(s), b * Math.cos(s + phi), b * Math.sin(s + phi)]); } return pts; }
function build() { lines.forEach((l) => W.scene.remove(l)); insetDots.forEach((d) => inset.remove(d)); lines = []; insetDots.length = 0; const rows = SETS[si]; rows.forEach((th, r) => { const n = th === Math.PI / 2 ? 28 : 18; for (let k = 0; k < n; k++) { const ph = (k / n) * Math.PI * 2; const col = new THREE.Color().setHSL(k / n, 0.55, 0.55 - r * 0.03); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(161 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col })); l.userData = { th, ph }; W.scene.add(l); lines.push(l); const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: col })); d.position.set(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); inset.add(d); insetDots.push(d); } }); }
W.on('tap', () => { si = (si + 1) % SETS.length; build(); }); W.on('move', (p) => { if (p.down && Math.abs(p.dy) > Math.abs(p.dx)) drag += p.dy * 3; });
build();
W.loop((dt, t) => { rot += dt * 0.25; const c = Math.cos(rot + drag), s = Math.sin(rot + drag);
  lines.forEach((l) => { const P = fiber(l.userData.th, l.userData.ph); const a = l.geometry.attributes.position; P.forEach((p, i) => { const x = p[0], w = p[3]; const X = x * c - w * s, Wv = x * s + w * c; const k = 1 / (1 - Wv * 0.9); a.setXYZ(i, X * k * 1.5, p[1] * k * 1.5, p[2] * k * 1.5); }); a.needsUpdate = true; });
  const hh = 6 * Math.tan(20 * Math.PI / 180); inset.position.set(-hh * W.aspect + 0.9, -hh + 0.9, -6); inset.scale.setScalar(0.6); inset.rotation.y = t * 0.2;
  say(`${lines.length} circles — every pair is linked exactly once`); stat('base sphere (corner) → one circle per dot<br>drag ↕ rotates through the 4th dimension'); }, 2);
