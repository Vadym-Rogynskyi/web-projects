// Breakout in 3D: a glowing ball smashes a wall of bricks. The paddle follows your mouse over the canvas (or ← →);
// leave it alone and the autopilot predicts where the ball will land and aims for the brick column with most bricks left.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, rows: 6, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07060d, cam: { radius: 26, posterRadius: 21, phi: 0.9, theta: 0.0, target: [0, 0, 1], auto: 0 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.3, 5, 20, 10] });
  const { scene } = st; const W = 16, D = 22, C = 12;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 0.3, D + 1), new THREE.MeshStandardMaterial({ color: 0x14122a, roughness: 0.3, metalness: 0.5 })); floor.position.y = -0.65; scene.add(floor);
  [[-W / 2 - 0.4, 0], [W / 2 + 0.4, 0]].forEach(([x]) => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, D + 1), new THREE.MeshStandardMaterial({ color: 0x5a4aff, emissive: 0x2a1a8a })); w.position.set(x, 0, 0); scene.add(w); }); const back = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 1, 0.4), new THREE.MeshStandardMaterial({ color: 0x5a4aff, emissive: 0x2a1a8a })); back.position.z = -D / 2 - 0.4; scene.add(back);
  const bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(W / C - 0.12, 0.8, 0.7), new THREE.MeshStandardMaterial({ roughness: 0.3, emissiveIntensity: 0.4 }), C * 10); scene.add(bricks);
  const paddle = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3a8aff })); paddle.position.z = D / 2 - 1; scene.add(paddle);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe08a })); scene.add(ball); const glow = new THREE.PointLight(0xffd27a, 8, 8); ball.add(glow);
  const parts = []; const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial(), 300); pm.frustumCulled = false; scene.add(pm);
  let alive, b, v, score = 0, lives = 3, level = 1, target = 0, userX = null, lastMove = -9, T = 0; const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function build() { const R = Math.round(P.rows); alive = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) alive.push({ r, c, on: true }); }
  function serve() { b = new THREE.Vector3(0, 0, 4); const a = (Math.random() - 0.5) * 1.2; v = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(11); }
  const brickPos = (k) => new THREE.Vector3(-W / 2 + (k.c + 0.5) * W / C, 0, -D / 2 + 1 + k.r * 0.9);
  function step(dt) { const sp = P.speed; b.addScaledVector(v, dt * sp); if (b.x < -W / 2 + 0.35 || b.x > W / 2 - 0.35) { v.x *= -1; b.x = Math.max(-W / 2 + 0.35, Math.min(W / 2 - 0.35, b.x)); } if (b.z < -D / 2 + 0.35) { v.z = Math.abs(v.z); }
    for (const k of alive) { if (!k.on) continue; const p = brickPos(k); if (Math.abs(b.x - p.x) < W / C / 2 + 0.3 && Math.abs(b.z - p.z) < 0.35 + 0.3) { k.on = false; score += 10 * (Math.round(P.rows) - k.r); if (Math.abs(b.x - p.x) / (W / C / 2) > Math.abs(b.z - p.z) / 0.35) v.x *= -1; else v.z *= -1; for (let i = 0; i < 12; i++) parts.push({ p: p.clone(), v: new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8), t: 1, c: k.r }); break; } }
    if (v.z > 0 && b.z > paddle.position.z - 0.5 && b.z < paddle.position.z + 0.3 && Math.abs(b.x - paddle.position.x) < 1.8) { const off = (b.x - paddle.position.x) / 1.6; const s = v.length() * 1.01; v.set(off * 0.9, 0, -1).normalize().multiplyScalar(Math.min(22, s)); }
    if (b.z > D / 2 + 1) { lives--; if (lives <= 0) { lives = 3; score = 0; level = 1; build(); } serve(); }
    if (alive.every((k) => !k.on)) { level++; build(); serve(); }
    // autopilot: predict landing x with wall reflections
    if (P.auto && T - lastMove > 2) { let x = b.x; if (v.z > 0) { const t = (paddle.position.z - b.z) / v.z; x = b.x + v.x * t; const span = W - 0.7; let u = (x + span / 2) % (2 * span); if (u < 0) u += 2 * span; x = (u > span ? 2 * span - u : u) - span / 2; const cols = new Array(C).fill(0); alive.forEach((k) => k.on && cols[k.c]++); const bestC = cols.indexOf(Math.max(...cols)); const aim = -W / 2 + (bestC + 0.5) * W / C; x -= Math.max(-1.3, Math.min(1.3, (aim - x) * 0.12)); } target = x; } else if (userX !== null) target = userX;
    paddle.position.x += (Math.max(-W / 2 + 1.5, Math.min(W / 2 - 1.5, target)) - paddle.position.x) * Math.min(1, dt * 10);
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.v.y -= 15 * dt; q.p.addScaledVector(q.v, dt); q.t -= dt; if (q.t <= 0) parts.splice(i, 1); } }
  function draw() { let i = 0; alive.forEach((k) => { if (!k.on) return; m4.makeTranslation(brickPos(k)); bricks.setMatrixAt(i, m4); bricks.setColorAt(i, col.setHSL(k.r / 7, 0.8, 0.55)); i++; }); bricks.count = i; bricks.instanceMatrix.needsUpdate = true; if (bricks.instanceColor) bricks.instanceColor.needsUpdate = true; ball.position.copy(b); parts.slice(0, 300).forEach((q, j) => { m4.makeScale(q.t, q.t, q.t).setPosition(q.p); pm.setMatrixAt(j, m4); pm.setColorAt(j, col.setHSL(q.c / 7, 0.9, 0.6)); }); pm.count = Math.min(300, parts.length); pm.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true; }
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, st.cam); if (ray.ray.intersectPlane(pl, hit)) { userX = hit.x; lastMove = T; } });
  window.addEventListener('keydown', (e) => { if (e.code === 'ArrowLeft') { userX = (userX ?? paddle.position.x) - 1.5; lastMove = T; } if (e.code === 'ArrowRight') { userX = (userX ?? paddle.position.x) + 1.5; lastMove = T; } });
  build(); serve(); if (mode === 'poster') { for (let k = 0; k < 400; k++) { T += 1 / 60; step(1 / 60); } } draw();
  return sim({ st, P, step(dt) { if (mode === 'poster') return; T += dt; const h = Math.min(dt, 0.03); step(h / 2); step(h / 2); draw(); },
    action(a) { if (a === 'restart') { score = 0; lives = 3; level = 1; build(); serve(); } if (a === 'fast') P.speed = 1.8; if (a === 'normal') P.speed = 1; if (a === 'tall') { P.rows = 10; build(); } },
    readouts: () => [['Score', String(score)], ['Lives', '●'.repeat(lives)], ['Level', String(level)], ['Bricks left', String(alive.filter((k) => k.on).length)], ['Pilot', T - lastMove < 2 ? 'you' : 'autopilot (predicts bounces)'], ['Controls', 'mouse over the board, or ← →']] });
}
