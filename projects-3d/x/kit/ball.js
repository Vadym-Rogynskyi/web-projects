// Ball flight with gravity, quadratic drag and Magnus lift. State: p, v (Vector3), w (spin, rad/s Vector3).
import { THREE } from './imm.js';
export function flight(b, dt, { r = 0.033, m = 0.057, cd = 0.55, cl = 1, rho = 1.21 } = {}) {
  const A = Math.PI * r * r, v = b.v.length(); if (v < 1e-6) return; const drag = 0.5 * rho * cd * A * v * v / m;
  const S = r * b.w.length() / v, CL = cl * Math.min(0.35, S / (2 * S + 0.6) * 1.2 + 0.02 * 0);
  const mag = new THREE.Vector3().crossVectors(b.w, b.v); const ml = mag.length(); const lift = ml > 1e-9 ? 0.5 * rho * CL * A * v * v / m : 0;
  b.v.x += (-drag * b.v.x / v + (ml ? lift * mag.x / ml : 0)) * dt; b.v.y += (-9.81 - drag * b.v.y / v + (ml ? lift * mag.y / ml : 0)) * dt; b.v.z += (-drag * b.v.z / v + (ml ? lift * mag.z / ml : 0)) * dt;
  b.p.addScaledVector(b.v, dt); b.w.multiplyScalar(1 - 0.02 * dt);
}
// bounce on y=0 surface: restitution e, friction mu; spin interacts with surface (simple rigid-ball model)
export function bounce(b, { r = 0.033, e = 0.75, mu = 0.6 } = {}) {
  b.p.y = r; const vy = -b.v.y * e; const vtx = b.v.x - b.w.z * r * -1 * 0, contactX = b.v.x + b.w.z * r, contactZ = b.v.z - b.w.x * r;
  const Jn = (1 + e) * Math.abs(b.v.y); const slip = Math.hypot(contactX, contactZ);
  if (slip > 1e-6) { const maxF = mu * Jn, needed = slip / 3.5; const f = Math.min(maxF, needed); const fx = -contactX / slip * f, fz = -contactZ / slip * f; b.v.x += fx; b.v.z += fz; b.w.z += fx * 2.5 / r; b.w.x -= fz * 2.5 / r; }
  b.v.y = vy;
}
