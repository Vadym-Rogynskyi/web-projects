// Flatland, after Edwin Abbott's 1884 novella. A sphere visits a world of flat creatures: all A. Square can ever see
// is a circle that appears from nothing, grows, shrinks and vanishes. Ink-on-paper style. The panel below is
// A. Square's 1D view of his world. Tap to send the sphere through again; drag to orbit.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0xf3ecdc, fov: 38, tone: false, orbit: { radius: 16, phi: 1.05, theta: 0.6, auto: 0.03, min: 7, max: 30, target: [0, 0.5, 0] } });
const ink = 0x2a2520; const plane = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ color: 0xe8dcc0, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); plane.rotation.x = -Math.PI / 2; W.scene.add(plane);
W.scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(16, 10)).rotateX(-Math.PI / 2), new THREE.LineBasicMaterial({ color: ink })));
const hatch = []; for (let i = -7.5; i <= 7.5; i += 0.5) hatch.push(i, 0.001, -5, i + 0.3, 0.001, 5); const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hatch, 3)); W.scene.add(new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: 0xcbbd9a })));
const shape = (n, r, x, z, rot, c) => { const pts = []; for (let i = 0; i <= n; i++) { const t = rot + i / n * Math.PI * 2; pts.push(x + Math.cos(t) * r, 0.02, z + Math.sin(t) * r); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c })); W.scene.add(l); return l; };
const square = shape(4, 0.7, -4.5, 1.5, Math.PI / 4, 0xb8402a); shape(3, 0.5, 4.5, -2.5, 0.3, ink); shape(6, 0.6, 3.5, 3, 0, ink); shape(5, 0.45, -5.5, -3, 0.2, ink);
const eye = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), new THREE.MeshBasicMaterial({ color: 0xb8402a })); eye.rotation.x = -Math.PI / 2; eye.position.set(-4.0, 0.03, 1.5); W.scene.add(eye);
const sphere = new THREE.Mesh(new THREE.SphereGeometry(2, 40, 28), new THREE.MeshBasicMaterial({ color: ink, wireframe: true, transparent: true, opacity: 0.35 })); W.scene.add(sphere);
const ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96), new THREE.MeshBasicMaterial({ color: 0xb8402a, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; W.scene.add(ring);
const disk = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ color: 0xb8402a, transparent: true, opacity: 0.18, side: THREE.DoubleSide })); disk.rotation.x = -Math.PI / 2; disk.position.y = 0.025; W.scene.add(disk);
// 1D view strip, drawn on a canvas sprite attached to the camera
const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96; const cg = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); const strip = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.56), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); W.scene.add(W.cam); W.cam.add(strip);
let T = 0; const X = 1.2, Z = 1.5; W.on('tap', () => (T = 0));
W.loop((dt) => { T += dt; const y = 4.5 - T * 0.9; sphere.position.set(X, y, Z); const r2 = 4 - y * y, r = r2 > 0 ? Math.sqrt(r2) : 0; ring.visible = disk.visible = r > 0.01; ring.scale.setScalar(Math.max(0.001, r)); disk.scale.setScalar(Math.max(0.001, r)); ring.position.x = disk.position.x = X; ring.position.z = disk.position.z = Z; if (T > 13) T = 0;
  const hh = 6 * Math.tan(19 * Math.PI / 180); strip.position.set(0, -hh + 0.55, -6);
  cg.fillStyle = '#efe6cf'; cg.fillRect(0, 0, 1024, 96); cg.strokeStyle = '#2a2520'; cg.lineWidth = 3; cg.strokeRect(2, 2, 1020, 92); cg.font = 'italic 20px Georgia, serif'; cg.fillStyle = '#2a2520'; cg.fillText("A. Square's view — a single line", 14, 26);
  // sightline: angle from eye; the circle subtends an angular segment
  const ex = -4.0, ez = 1.5, dx = X - ex, dz = Z - ez, dist = Math.hypot(dx, dz); const toX = (ang) => 512 + ang / 1.2 * 500; cg.fillStyle = '#d8ccb0'; cg.fillRect(12, 44, 1000, 36);
  if (r > 0.01 && r < dist) { const c0 = Math.atan2(dz, dx), half = Math.asin(r / dist); const g = cg.createLinearGradient(toX(-half), 0, toX(half), 0); g.addColorStop(0, '#e6b3a8'); g.addColorStop(0.5, '#b8402a'); g.addColorStop(1, '#e6b3a8'); cg.fillStyle = g; cg.fillRect(toX(c0 - half), 44, toX(c0 + half) - toX(c0 - half), 36); }
  tex.needsUpdate = true; say(r > 0.01 ? `a circle of radius ${r.toFixed(2)} — "a being of growing, then shrinking magnitude"` : y > 0 ? 'something is above Flatland…' : 'gone, as if it never was'); stat('Edwin A. Abbott, 1884<br>Now picture a 4D hypersphere<br>passing through our space.'); }, 4.5);
