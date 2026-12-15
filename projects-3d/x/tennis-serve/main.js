// The tennis serve, in true scale and real physics. Each serve is launched from 2.8 m at the baseline and solved so it
// lands in the service box; drag, gravity and the Magnus force from spin bend its path. The flat serve rockets in,
// the kick serve dives and jumps high, the slice swings wide. Tap to choose the next serve; drag to move the camera.
import { world, THREE, say, stat, POSTER } from '../kit/imm.js';
import { flight, bounce } from '../kit/ball.js';
const W = world({ clear: 0x9cc8e8, fov: 42, orbit: { radius: 10, phi: 1.33, theta: Math.PI, auto: 0, min: 4, max: 40, target: [0, 1.0, -4] }, exposure: 1.05 });
W.scene.add(new THREE.HemisphereLight(0xffffff, 0x5a7a5a, 1.2)); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-8, 20, 6); W.scene.add(sun);
const L = 23.77, Wd = 10.97, Ws = 8.23; const surround = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), new THREE.MeshLambertMaterial({ color: 0x3a7a4a })); surround.rotation.x = -Math.PI / 2; surround.position.y = -0.001; W.scene.add(surround);
const court = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L), new THREE.MeshLambertMaterial({ color: 0x2a5a9a })); court.rotation.x = -Math.PI / 2; W.scene.add(court);
const lines = []; const seg = (x1, z1, x2, z2) => lines.push(x1, 0.003, z1, x2, 0.003, z2); [-Wd / 2, Wd / 2, -Ws / 2, Ws / 2].forEach((x) => seg(x, -L / 2, x, L / 2)); [-L / 2, L / 2].forEach((z) => seg(-Wd / 2, z, Wd / 2, z)); [-6.4, 6.4].forEach((z) => seg(-Ws / 2, z, Ws / 2, z)); seg(0, -6.4, 0, 6.4);
const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); W.scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff })));
const net = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 1, 64, 8), new THREE.MeshBasicMaterial({ color: 0x111111, wireframe: true, transparent: true, opacity: 0.6 })); { const a = net.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i) + 0.5; const top = 0.914 + (1.07 - 0.914) * (Math.abs(x) / 6.4) ** 2; a.setY(i, y * top); } } W.scene.add(net);
const tape = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.05, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff })); tape.position.y = 0.92; W.scene.add(tape); [-6.4, 6.4].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.07), new THREE.MeshStandardMaterial({ color: 0x223322 })); p.position.set(x, 0.535, 0); W.scene.add(p); });
const target = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.32, 32), new THREE.MeshBasicMaterial({ color: 0xffe04a, side: THREE.DoubleSide })); target.rotation.x = -Math.PI / 2; target.position.y = 0.01; W.scene.add(target);
const player = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.0, 6, 12), new THREE.MeshStandardMaterial({ color: 0xf0f0f0 })); body.position.y = 1.0; const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8a888 })); head.position.y = 1.78; player.add(body, head); player.position.set(0.6, 0, -L / 2 - 0.3); W.scene.add(player);
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8f040, emissive: 0x2a3a00 })); W.scene.add(ball);
const TRAIL = 240; const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffee88 })); const tp = new Float32Array(TRAIL * 3); trail.geometry.setAttribute('position', new THREE.BufferAttribute(tp, 3)); W.scene.add(trail);
const mark = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: 0x8a5a2a })); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.004; W.scene.add(mark);
const TYPES = [{ n: 'flat serve', kmh: 195, w: (s) => [40, 0, 0], tx: 1.2 }, { n: 'kick serve', kmh: 150, w: (s) => [330, s * 110, 0], tx: 2.4 }, { n: 'slice serve', kmh: 170, w: (s) => [70, -s * 260, 0], tx: 3.4 }]; let ti = 0, side = 1;
let b = null, n = 0, t0 = 0, phase = 'toss', info = {}, bounces = 0;
const START = () => new THREE.Vector3(side * 0.6 - 0.2 * side, 2.8, -L / 2);
function launch(type, elev, az) { const sp = type.kmh / 3.6; const v = new THREE.Vector3(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev)).multiplyScalar(sp); return { p: START(), v, w: new THREE.Vector3(...type.w(side)) }; }
function landing(type, elev, az) { const s = launch(type, elev, az); for (let i = 0; i < 4000; i++) { flight(s, 0.002); if (s.p.y <= 0.033) return s.p; } return s.p; }
function solve(type) { const tx = -side * type.tx, tz = 5.2; let elev = -0.05, az = 0; for (let it = 0; it < 30; it++) { const p = landing(type, elev, az); elev += (tz - p.z) * 0.004; az += (tx - p.x) * 0.006; } return { elev, az, tx, tz }; }
function serve() { const type = TYPES[ti]; const sol = solve(type); target.position.set(sol.tx, 0.01, sol.tz); b = launch(type, sol.elev, sol.az); n = 0; bounces = 0; phase = 'flight'; info = { type, net: null, land: null, kmh: type.kmh, top: 0 }; player.position.x = side * 0.8; }
W.on('tap', () => { ti = (ti + 1) % TYPES.length; t0 = 0; phase = 'toss'; });
let tossY = 0;
W.loop((dt, t) => { t0 += dt;
  if (phase === 'toss') { const u = Math.min(1, t0 / 1.1); tossY = 1.6 + Math.sin(u * Math.PI * 0.95) * 1.3; ball.position.copy(START()).setY(tossY); player.position.x = side * 0.8; if (t0 > 1.1) serve(); }
  else if (phase === 'flight') { const sub = 20; for (let k = 0; k < sub; k++) { const prevZ = b.p.z; flight(b, dt / sub * 0.6); if (prevZ < 0 && b.p.z >= 0 && info.net === null) info.net = b.p.y - 0.914; if (b.p.y <= 0.033 && b.v.y < 0) { if (bounces === 0) { info.land = b.p.clone(); info.after = 0; info.in = Math.abs(b.p.x) <= Ws / 2 && b.p.z <= 6.4 && b.p.z >= 0 && Math.sign(b.p.x) === -side; mark.position.set(b.p.x, 0.004, b.p.z); } bounces++; bounce(b); } } info.top = Math.max(info.top, b.p.y); if (bounces >= 1) info.after = Math.max(info.after, b.p.y); ball.position.copy(b.p); tp.copyWithin(3, 0, (TRAIL - 1) * 3); tp.set([b.p.x, b.p.y, b.p.z], 0); n = Math.min(TRAIL, n + 1); trail.geometry.setDrawRange(0, n); trail.geometry.attributes.position.needsUpdate = true; if (b.p.z > L / 2 + 6 || bounces > 2 || t0 > 4) { phase = 'rest'; t0 = 0; } }
  else if (t0 > 1.4) { phase = 'toss'; t0 = 0; side = -side; n = 0; }
  const inBox = info.in;
  say(TYPES[ti].n + (info.land ? (inBox ? ' — IN' : ' — FAULT') : ''));
  stat(`speed ${info.kmh ?? TYPES[ti].kmh} km/h · spin ${Math.round(new THREE.Vector3(...TYPES[ti].w(1)).length() * 60 / 6.283)} rpm<br>net clearance ${info.net != null ? (info.net * 100).toFixed(0) + ' cm' : '—'}<br>bounce height ${info.after ? info.after.toFixed(2) + ' m' : '—'}`); }, 2.0, 1 / 60);
