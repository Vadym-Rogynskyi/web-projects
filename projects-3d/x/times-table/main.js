// Times tables on a circle. Put 360 pins around a ring and stretch a thread from pin n to pin k×n. As k glides from
// 2 to 100, the threads draw a cardioid, a nephroid, flowers and spirals. The ring is tilted in 3D and the threads glow
// by length. Tap to pause on the nearest whole number; drag to orbit.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x07030a, fov: 40, orbit: { radius: 15, phi: 0.95, theta: 0.0, auto: 0.05, min: 6, max: 30 }, exposure: 1.3 });
const N = 360, R = 5; const g = new THREE.BufferGeometry(); const p = new Float32Array(N * 6), c = new Float32Array(N * 6); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
W.scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })));
const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 8, 200), new THREE.MeshBasicMaterial({ color: 0x6a4a2a })); ring.rotation.x = Math.PI / 2; W.scene.add(ring);
const pins = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), N); const m4 = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; m4.makeTranslation(Math.cos(a) * R, 0, Math.sin(a) * R); pins.setMatrixAt(i, m4); } W.scene.add(pins);
const NAMES = { 2: 'cardioid', 3: 'nephroid', 4: 'three-cusped epicycloid', 5: 'four-cusped epicycloid', 21: 'a flower of 20 petals', 34: 'a 33-fold rose', 51: '50 cusps', 91: 'deltoid echo', 181: 'a perfect mirror', 121: 'six-fold weave', 61: 'starburst' };
let k = 2, paused = false, pauseT = 0; const col = new THREE.Color();
W.on('tap', () => { k = Math.round(k); paused = true; pauseT = 0; });
W.loop((dt, t) => { if (paused) { pauseT += dt; if (pauseT > 4) paused = false; } else { k += dt * (k < 10 ? 0.12 : 0.35); if (k > 100) k = 2; }
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i * k) % N / N * Math.PI * 2; const A = [Math.cos(a) * R, 0, Math.sin(a) * R], B = [Math.cos(b) * R, 0, Math.sin(b) * R]; const lift = Math.sin(i / N * Math.PI * 2 + t * 0.3) * 0.0; p.set(A, i * 6); p.set(B, i * 6 + 3); const len = Math.hypot(A[0] - B[0], A[2] - B[2]) / (2 * R); col.setHSL(0.08 + len * 0.55, 0.9, 0.35 + 0.25 * (1 - len)); c.set([col.r, col.g, col.b, col.r * 0.6, col.g * 0.6, col.b * 0.6], i * 6); }
  g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; const kr = Math.round(k); say(`× ${k.toFixed(2)}` + (Math.abs(k - kr) < 0.06 && NAMES[kr] ? ` — ${NAMES[kr]}` : '')); stat(`${N} pins · thread n → ${paused ? kr : k.toFixed(1)}·n mod ${N}`); }, 4);
