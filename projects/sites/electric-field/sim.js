// Electric Field — field lines start on positive charges and end on negative ones; where they crowd the field is
// strong. Lines are traced in 3D from Coulomb's law, E = kq·r̂/r², summed over all charges.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { preset: 0, ratio: 1, lines: 24, ...params };
  const st = stage(canvas, mode, { clear: 0x07070e, cam: { radius: 26, posterRadius: 20, phi: 1.2, theta: 0.6, auto: 0.05 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1, 10, 20, 10] });
  const { scene } = st; let objs = [], Q = [];
  function charges() { const r = P.ratio, k = Math.round(P.preset); if (k === 0) return [[-4, 0, 0, 1], [4, 0, 0, -r]]; if (k === 1) return [[-4, 0, 0, 1], [4, 0, 0, r]]; if (k === 2) return [[-4, -4, 0, 1], [4, -4, 0, -r], [4, 4, 0, 1], [-4, 4, 0, -r]]; return [[0, 0, 0, 2], [-6, 0, 3, -r], [6, 0, -3, -r]]; }
  const E = (x, y, z) => { let ex = 0, ey = 0, ez = 0; for (const [a, b, c, q] of Q) { const dx = x - a, dy = y - b, dz = z - c, r2 = dx * dx + dy * dy + dz * dz + 1e-4, r3 = r2 * Math.sqrt(r2); ex += q * dx / r3; ey += q * dy / r3; ez += q * dz / r3; } return [ex, ey, ez]; };
  function build() {
    objs.forEach((o) => { scene.remove(o); o.geometry && o.geometry.dispose(); }); objs = []; Q = charges();
    for (const [x, y, z, q] of Q) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6 * Math.sqrt(Math.abs(q)), 24, 16), new THREE.MeshStandardMaterial({ color: q > 0 ? 0xff5a4a : 0x4a8aff, emissive: q > 0 ? 0x601810 : 0x102860 })); m.position.set(x, y, z); scene.add(m); objs.push(m); }
    for (const [cx, cy, cz, q] of Q) { const sgn = Math.sign(q), n = Math.round(P.lines * Math.abs(q));
      for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + 0.5) / n, s = Math.sqrt(1 - u * u), a = i * 2.39996; let x = cx + 0.7 * s * Math.cos(a), y = cy + 0.7 * u, z = cz + 0.7 * s * Math.sin(a); const pts = [new THREE.Vector3(x, y, z)];
        for (let k = 0; k < 600; k++) { let [ex, ey, ez] = E(x, y, z); const m = Math.hypot(ex, ey, ez) || 1; const h = 0.12 * sgn; const mx = x + ex / m * h / 2, my = y + ey / m * h / 2, mz = z + ez / m * h / 2; [ex, ey, ez] = E(mx, my, mz); const m2 = Math.hypot(ex, ey, ez) || 1; x += ex / m2 * h; y += ey / m2 * h; z += ez / m2 * h; pts.push(new THREE.Vector3(x, y, z));
          if (Q.some(([a, b, c, qq]) => Math.sign(qq) !== sgn && (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2 < 0.36) || x * x + y * y + z * z > 900) break; }
        const g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: sgn > 0 ? 0xffb08a : 0x9ac8ff, transparent: true, opacity: 0.75 })); scene.add(l); objs.push(l); } }
  }
  build();
  const NAMES = ['Dipole (+ and −)', 'Two like charges', 'Quadrupole', 'One + between two −'];
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'dipole') { P.preset = 0; build(); } if (a === 'like') { P.preset = 1; build(); } if (a === 'quad') { P.preset = 2; build(); } },
    readouts: () => { const [ex, ey, ez] = E(0, 0, 0.001); return [['Arrangement', NAMES[Math.round(P.preset)]], ['Charge ratio', fmt(P.ratio, 2)], ['Total charge', fmt(Q.reduce((s, q) => s + q[3], 0), 2)], ['Field at the centre', fmt(Math.hypot(ex, ey, ez), 3) + ' (relative)'], ['Lines drawn', String(objs.filter((o) => o.isLine).length)]]; } });
}
