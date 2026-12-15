// Spin lab, on clay. Three balls leave the same spot at the same speed and angle: one with topspin, one flat, one with
// backspin (slice). In slow motion you can see the Magnus force bend them — topspin dives and leaps off the clay, slice
// floats and skids low. Each ball's seam shows its spin. Tap to change the shot speed; drag to orbit.
import { world, THREE, say, stat } from '../kit/imm.js';
import { flight, bounce } from '../kit/ball.js';
const W = world({ clear: 0xf2e6d4, fov: 30, tone: false, orbit: { radius: 21, phi: 1.32, theta: 0.25, auto: 0, min: 8, max: 60, target: [3, 1.2, 0] } });
W.scene.add(new THREE.HemisphereLight(0xffffff, 0xb07050, 1.4)); const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(8, 14, 4); W.scene.add(sun);
const clay = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshLambertMaterial({ color: 0xc8643a })); clay.rotation.x = -Math.PI / 2; W.scene.add(clay);
const lineM = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); lineM.rotation.x = -Math.PI / 2; lineM.position.set(13.77, 0.002, 0); W.scene.add(lineM);
const net = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.914), new THREE.MeshBasicMaterial({ color: 0x222222 })); const netG = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.914, 10), new THREE.MeshBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.35 })); netG.position.set(-10 + 11.885 - 11.885 + 0, 0.457, 0); netG.position.x = 0 - 10 + 11.885 - 11.885; W.scene.add(netG); netG.position.x = -10 + 11.885 / 1; netG.position.x = 1.885 - 0; 
// seam texture
const seam = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#d8ee3a'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= 256; x++) { const y = 64 + Math.sin(x / 256 * Math.PI * 4) * 30; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); return new THREE.CanvasTexture(c); })();
const KINDS = [{ n: 'topspin', w: 300, c: 0xff4a2a, z: -1.2 }, { n: 'flat', w: 20, c: 0x2a2a2a, z: 0 }, { n: 'slice', w: -180, c: 0x2a6aff, z: 1.2 }]; const SPEEDS = [80, 110, 140]; let si = 1;
const balls = KINDS.map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16), new THREE.MeshStandardMaterial({ map: seam, roughness: 0.6 })); W.scene.add(m); const tr = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: k.c, dashSize: 0.25, gapSize: 0.12 })); W.scene.add(tr); return { k, m, tr, pts: [] }; });
let state = [], T = 0; const RATE = 0.25; // slow motion
function launch() { const sp = SPEEDS[si] / 3.6, el = 0.11; state = KINDS.map((k) => ({ p: new THREE.Vector3(-10, 1.0, k.z), v: new THREE.Vector3(Math.cos(el) * sp, Math.sin(el) * sp, 0), w: new THREE.Vector3(0, 0, -k.w), bounced: 0, hop: 0, landX: null })); balls.forEach((b) => (b.pts = [])); T = 0; }
W.on('tap', () => { si = (si + 1) % SPEEDS.length; launch(); }); launch();
W.loop((dt) => { T += dt; const h = dt * RATE / 20; for (let s = 0; s < 20; s++) state.forEach((b) => { if (b.p.x > 19) return; flight(b, h); if (b.p.y <= 0.033 && b.v.y < 0) { if (!b.bounced) b.landX = b.p.x; b.bounced++; bounce(b, { e: 0.72, mu: 0.75 }); } if (b.bounced === 1) b.hop = Math.max(b.hop, b.p.y); });
  balls.forEach((B, i) => { const b = state[i]; B.m.position.set(b.p.x, b.p.y * 1 + 0.17, b.k = b.p.z); B.m.rotation.z += b.w.z * dt * RATE; if (B.pts.length === 0 || B.pts[B.pts.length - 1].distanceTo(B.m.position) > 0.08) B.pts.push(B.m.position.clone()); B.tr.geometry.setFromPoints(B.pts); B.tr.computeLineDistances(); });
  if (state.every((b) => b.p.x > 19) || T > 14) launch();
  say(`${SPEEDS[si]} km/h · slow motion ×4`); stat(KINDS.map((k, i) => `<span style="color:#${k.c.toString(16).padStart(6, '0')}">●</span> ${k.n} ${Math.abs(k.w * 60 / 6.283).toFixed(0)} rpm: ${state[i].landX != null ? 'lands ' + (state[i].landX + 10).toFixed(1) + ' m, hops ' + state[i].hop.toFixed(2) + ' m' : 'in flight'}`).join('<br>')); }, 9, 1 / 30);
