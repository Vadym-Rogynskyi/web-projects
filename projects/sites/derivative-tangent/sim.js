// Derivatives in 3D. A point walks over the surface z = f(x, y). At each moment we draw the tangent plane
// z ≈ f + fₓ·dx + f_y·dy, the two slice curves whose slopes are the partial derivatives, and the gradient arrow,
// which points uphill along the steepest direction and is perpendicular to the contour line.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField, hsl } from '../kit/field.js';
import { polyline } from '../kit/chart.js';
const FN = [
  { n: 'sin x · cos y', f: (x, y) => Math.sin(x) * Math.cos(y) },
  { n: 'x² − y² (saddle)', f: (x, y) => (x * x - y * y) / 4 },
  { n: 'two hills', f: (x, y) => 1.6 * Math.exp(-((x - 1) ** 2 + (y - 0.8) ** 2)) + 1.1 * Math.exp(-((x + 1.4) ** 2 + (y + 1) ** 2) / 0.7) },
  { n: 'ripple', f: (x, y) => Math.cos(Math.hypot(x, y) * 1.6) / (1 + 0.3 * Math.hypot(x, y)) },
];
export async function create(canvas, { params, mode }) {
  const P = { fn: 2, speed: 0.4, plane: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x080a0e, cam: { radius: 20, posterRadius: 15, phi: 0.95, theta: 0.7, auto: 0.015 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.5, 10, 20, 8] });
  const { scene } = st; const L = 3, SC = 2, ZS = 2;
  const surf = heightField(120, 2 * L * SC); scene.add(surf);
  const tp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshStandardMaterial({ color: 0xffd23a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); scene.add(tp);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(dot);
  const grad = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 2, 0xff4a6a, 0.45, 0.25); scene.add(grad);
  const sx = polyline(80, 0x5ad0ff), sy = polyline(80, 0x6aff9a), trail = polyline(400, 0xffffff, { opacity: 0.4 }); scene.add(sx, sy, trail);
  let fi = -1, T = 0, cur = { x: 0, y: 0, z: 0, fx: 0, fy: 0 }; const tr = [];
  const W = (x, y, z) => new THREE.Vector3(x * SC, z * ZS, y * SC);
  function draw() {
    const fn = FN[Math.round(P.fn)]; if (fi !== Math.round(P.fn)) { fi = Math.round(P.fn); surf.fill((i, j, u, v) => { const z = fn.f(u * L, v * L); const c = (Math.round(z * 5) - z * 5); const line = Math.abs(c) < 0.06 ? 0.85 : 0.45; return [z * ZS, ...hsl(0.6 - z * 0.15, 0.6, line)]; }); tr.length = 0; }
    const x = 2.1 * Math.sin(T * 0.9), y = 2.1 * Math.sin(T * 0.63 + 1), h = 1e-4, z = fn.f(x, y), fx = (fn.f(x + h, y) - fn.f(x - h, y)) / (2 * h), fy = (fn.f(x, y + h) - fn.f(x, y - h)) / (2 * h); cur = { x, y, z, fx, fy };
    const p = W(x, y, z); dot.position.copy(p); tp.position.copy(p); tp.visible = P.plane > 0.5;
    const n = new THREE.Vector3(-fx * ZS / SC, 1, -fy * ZS / SC).normalize(); tp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const g2 = Math.hypot(fx, fy); grad.position.copy(p).add(new THREE.Vector3(0, 0.05, 0)); if (g2 > 1e-6) { const dir = W(fx / g2, fy / g2, g2).sub(W(0, 0, 0)).normalize(); grad.setDirection(dir); grad.setLength(0.6 + 1.6 * Math.min(1.5, g2), 0.4, 0.22); grad.visible = true; } else grad.visible = false;
    const ax = [], ay = []; for (let k = 0; k < 80; k++) { const t = -L + 2 * L * k / 79; ax.push(W(t, y, fn.f(t, y)).add(new THREE.Vector3(0, 0.04, 0))); ay.push(W(x, t, fn.f(x, t)).add(new THREE.Vector3(0, 0.04, 0))); } sx.setPoints(ax); sy.setPoints(ay);
    tr.push(p.clone().add(new THREE.Vector3(0, 0.03, 0))); if (tr.length > 400) tr.shift(); trail.setPoints(tr);
  }
  if (mode === 'poster') T = 2.2; draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; draw(); },
    action(a) { if (a === 'next') P.fn = (Math.round(P.fn) + 1) % FN.length; if (a === 'saddle') P.fn = 1; if (a === 'hills') P.fn = 2; if (a === 'plane') P.plane = P.plane > 0.5 ? 0 : 1; if (a === 'pause') P.speed = P.speed ? 0 : 0.4; },
    readouts: () => { const c = cur, g = Math.hypot(c.fx, c.fy); return [['f(x, y)', FN[Math.round(P.fn)].n], ['Point', '(' + fmt(c.x, 2) + ', ' + fmt(c.y, 2) + ')  f = ' + fmt(c.z, 3)], ['∂f/∂x (blue slice)', fmt(c.fx, 3)], ['∂f/∂y (green slice)', fmt(c.fy, 3)], ['|∇f| steepest slope', fmt(g, 3)], ['Uphill heading', g > 1e-4 ? fmt(Math.atan2(c.fy, c.fx) * 180 / Math.PI, 0) + '°' : 'flat (critical point)']]; } });
}
