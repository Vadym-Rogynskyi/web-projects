// A supercell tornado crossing farmland. 12,000 dust particles spiral in a Rankine vortex — fast near the core,
// slower outside — climbing into a rotating wall cloud while lightning flickers. Drag to steer the tornado; tap for
// a lightning strike.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x2a2e30, fov: 50, fog: [0x3a3e3e, 0.012], orbit: { radius: 70, phi: 1.42, theta: 0.2, auto: 0.02, min: 30, max: 120, target: [0, 18, 0] } });
const hemi = new THREE.HemisphereLight(0x9aa0a0, 0x2a2a1a, 1.2); W.scene.add(hemi);
const field = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 60, 60), new THREE.MeshLambertMaterial({ color: 0x4a5a2a })); field.rotation.x = -Math.PI / 2; W.scene.add(field);
const rows = []; for (let i = -30; i <= 30; i++) rows.push(i * 6, 0.05, -300, i * 6, 0.05, 300); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rows, 3)); W.scene.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x3a4a1e })));
const cloud = new THREE.Mesh(new THREE.CylinderGeometry(160, 160, 14, 48, 1, true), new THREE.MeshLambertMaterial({ color: 0x1e2224, side: THREE.DoubleSide })); cloud.position.y = 62; W.scene.add(cloud); const cloudB = new THREE.Mesh(new THREE.CircleGeometry(160, 48), new THREE.MeshLambertMaterial({ color: 0x24282a, side: THREE.DoubleSide })); cloudB.rotation.x = Math.PI / 2; cloudB.position.y = 55; W.scene.add(cloudB);
const wall = new THREE.Mesh(new THREE.CylinderGeometry(26, 14, 10, 32, 1, true), new THREE.MeshLambertMaterial({ color: 0x2a2e30, side: THREE.DoubleSide })); wall.position.y = 50; W.scene.add(wall);
const N = 12000; const P = new Float32Array(N * 4); const geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3), col = new Float32Array(N * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
W.scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.4, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false })));
for (let i = 0; i < N; i++) { P[i * 4] = Math.random() * 6.28; P[i * 4 + 1] = Math.random() * 55; P[i * 4 + 2] = Math.random(); P[i * 4 + 3] = Math.random(); }
const debris = []; for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 1.2), new THREE.MeshLambertMaterial({ color: 0x5a4a3a })); W.scene.add(m); debris.push({ m, a: Math.random() * 6.28, y: Math.random() * 40, r: 4 + Math.random() * 6 }); }
const bolt = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe0e8ff })); W.scene.add(bolt); let flash = 0;
function strike() { flash = 1; const pts = []; let x = (Math.random() - 0.5) * 160, z = -60 - Math.random() * 60, y = 55; while (y > 0) { pts.push(x, y, z); x += (Math.random() - 0.5) * 8; z += (Math.random() - 0.5) * 4; y -= 3 + Math.random() * 4; } pts.push(x, 0, z); bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); }
const C = new THREE.Vector2(0, 0), tgt = new THREE.Vector2(0, 0); W.on('move', (p) => { if (p.down) { tgt.x += p.dx * 60; tgt.y -= p.dy * 60; } }); W.on('tap', strike);
const c = new THREE.Color(); const core = 3;
W.loop((dt, t) => { if (!W.ptr.down) { tgt.x = Math.sin(t * 0.1) * 30; tgt.y = Math.cos(t * 0.07) * 20; } C.lerp(tgt, dt * 0.5);
  for (let i = 0; i < N; i++) { const o = i * 4; let a = P[o], y = P[o + 1]; const rr = P[o + 2]; const R = core * (0.6 + y / 55 * 5.5) * (0.4 + rr * 1.6) + (y < 3 ? rr * 14 : 0); const v = R < core * (1 + y / 55 * 4) ? R / core : core / R * 3; a += dt * (1.8 * v + 0.4); y += dt * (5 + 10 * (1 - rr)) * (y < 3 ? 0.5 : 1); if (y > 55) y = Math.random() * 2; P[o] = a; P[o + 1] = y; const wob = Math.sin(y * 0.08 + t) * (y / 55) * 6; pos[i * 3] = C.x + Math.cos(a) * R + wob; pos[i * 3 + 1] = y; pos[i * 3 + 2] = C.y + Math.sin(a) * R; const g = 0.35 + 0.25 * P[o + 3] + (y < 4 ? 0.15 : 0); c.setRGB(g * 1.05, g * 0.98, g * 0.9); col.set([c.r, c.g, c.b], i * 3); }
  geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; wall.position.x = C.x; wall.position.z = C.y; wall.rotation.y += dt * 0.6; cloud.rotation.y += dt * 0.03;
  debris.forEach((d) => { d.a += dt * (2 + 6 / d.r); d.y += dt * 4; if (d.y > 45) d.y = 0; d.m.position.set(C.x + Math.cos(d.a) * d.r * (1 + d.y / 30), d.y, C.y + Math.sin(d.a) * d.r * (1 + d.y / 30)); d.m.rotation.set(t * 3 + d.a, t * 2, d.a); });
  if (Math.random() < dt * 0.25) strike(); flash *= Math.exp(-dt * 8); bolt.visible = flash > 0.2; hemi.intensity = 1.2 + flash * 4;
  say(flash > 0.3 ? 'lightning!' : 'EF3 tornado · ground speed 50 km/h'); stat(`${N.toLocaleString()} dust grains<br>Rankine vortex: solid core, free outer flow`); }, 4, 1 / 30);
