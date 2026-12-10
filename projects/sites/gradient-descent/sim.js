// Gradient Descent — how machine learning models learn: roll downhill on a loss surface, one step at a time,
// in the direction the slope points down. Three optimisers race on the same landscape: plain gradient descent,
// momentum, and Adam. Learning rate too small: painfully slow; too big: bouncing or diverging.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { tube } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { lr: 0.02, surface: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 44, posterRadius: 38, phi: 0.9, theta: 0.6, target: [0, 1, 0], auto: 0.03 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.3, 10, 30, 10] });
  const { scene } = st; const S = 2.5, SC = 16 / (2 * S);
  const F = [(x, y) => 0.5 * (1 - x) ** 2 + 2.5 * (y - x * x) ** 2, (x, y) => 0.3 * (x * x + y * y) - 1.2 * Math.exp(-((x - 1.2) ** 2 + (y - 1) ** 2) * 1.5) - 0.8 * Math.exp(-((x + 1) ** 2 + (y + 1.2) ** 2) * 2) + 0.2 * Math.sin(3 * x) * Math.cos(3 * y)];
  const f = (x, y) => F[Math.round(P.surface)](x, y), grad = (x, y) => { const h = 1e-4; return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)]; };
  const H = (v) => Math.log(1 + v) * 3;
  const N = 120, geo = new THREE.PlaneGeometry(16, 16, N, N).rotateX(-Math.PI / 2), col = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })), new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.04 })));
  function surface() { const pa = geo.attributes.position, c = new THREE.Color(); for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) / SC, y = -pa.getZ(i) / SC, h = H(Math.max(0, f(x, y) + 1.5)); pa.setY(i, h); c.setHSL(0.66 - Math.min(0.66, h / 8 * 0.66), 0.7, 0.45); col.set([c.r, c.g, c.b], i * 3); } pa.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); }
  const OPT = [['Gradient descent', 0xffffff], ['Momentum', 0xff5c8a], ['Adam', 0x7fffb0]]; let runners = [];
  function reset() { runners.forEach((r) => { scene.remove(r.ball); if (r.trail) scene.remove(r.trail); }); const start = Math.round(P.surface) ? [-2, 2] : [-2, 2.2]; runners = OPT.map(([n, c]) => { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })); scene.add(ball); return { n, c, ball, x: start[0], y: start[1], vx: 0, vy: 0, m: [0, 0], v: [0, 0], t: 0, path: [], trail: null, steps: 0 }; }); }
  function stepAll() { runners.forEach((r, k) => { const [gx, gy] = grad(r.x, r.y), lr = P.lr; if (!isFinite(r.x) || Math.abs(r.x) > 50) return; if (k === 0) { r.x -= lr * gx; r.y -= lr * gy; } else if (k === 1) { r.vx = 0.9 * r.vx - lr * gx; r.vy = 0.9 * r.vy - lr * gy; r.x += r.vx; r.y += r.vy; } else { r.t++; const b1 = 0.9, b2 = 0.999, a = lr * 5; r.m = [b1 * r.m[0] + (1 - b1) * gx, b1 * r.m[1] + (1 - b1) * gy]; r.v = [b2 * r.v[0] + (1 - b2) * gx * gx, b2 * r.v[1] + (1 - b2) * gy * gy]; const mh = r.m.map((m) => m / (1 - b1 ** r.t)), vh = r.v.map((v) => v / (1 - b2 ** r.t)); r.x -= a * mh[0] / (Math.sqrt(vh[0]) + 1e-8); r.y -= a * mh[1] / (Math.sqrt(vh[1]) + 1e-8); } r.steps++; }); }
  function draw() { runners.forEach((r) => { const cx = Math.max(-S, Math.min(S, r.x)), cy = Math.max(-S, Math.min(S, r.y)); const p = new THREE.Vector3(cx * SC, H(Math.max(0, f(cx, cy) + 1.5)) + 0.3, -cy * SC); r.ball.position.copy(p); if (r.path.length === 0 || r.path[r.path.length - 1].distanceTo(p) > 0.15) { r.path.push(p.clone()); if (r.path.length > 1 && r.path.length % 3 === 0) { if (r.trail) scene.remove(r.trail); r.trail = tube(r.path, r.c, 0.05, { glow: 0.6 }); scene.add(r.trail); } } }); }
  surface(); reset(); if (mode === 'poster') { for (let k = 0; k < 160; k++) { stepAll(); draw(); } } draw();
  let acc = 0;
  return sim({ st, P, set(k) { if (k === 'surface') surface(); if (k !== 'speed') reset(); },
    action(a) { if (a === 'restart') reset(); if (a === 'small') { P.lr = 0.004; reset(); } if (a === 'big') { P.lr = 0.09; reset(); } if (a === 'bumpy') { P.surface = 1; surface(); reset(); } },
    step(dt) { if (mode === 'poster') return; acc += dt * 20 * P.speed; while (acc >= 1) { stepAll(); acc--; } draw(); },
    readouts: () => runners.map((r) => [r.n, 'loss ' + (isFinite(f(r.x, r.y)) && Math.abs(r.x) < 50 ? fmt(f(r.x, r.y), 4) : 'diverged') + ' after ' + r.steps + ' steps']).concat([['Learning rate', fmt(P.lr, 3)], ['Landscape', Math.round(P.surface) ? 'bumpy, many valleys' : 'Rosenbrock-style banana valley']]) });
}
