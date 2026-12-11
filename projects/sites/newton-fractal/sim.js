// Newton's method on zⁿ − 1 in the complex plane: z ← z − (zⁿ − 1)/(n zⁿ⁻¹), optionally damped by a.
// Each starting point is coloured by the root it reaches and raised by how many steps it took. The boundaries
// between basins are fractal: near any boundary point, every root's basin appears.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField, hsl } from '../kit/field.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 3, a: 1, zoom: 1.6, hgt: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x06070c, cam: { radius: 22, posterRadius: 17, phi: 0.85, theta: 0.4, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.5, 10, 20, 8] });
  const hf = heightField(220, 16, { rough: 0.5 }); st.scene.add(hf);
  const path = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffffff })); path.frustumCulled = false; st.scene.add(path);
  const roots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.25, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), 8); st.scene.add(roots);
  let avg = 0, key = '', T = 0;
  function newton(x, y, n, a, track) { let it = 0; for (; it < 60; it++) { // z^n and n z^(n-1)
      let pr = 1, pi = 0, qr = 0, qi = 0; for (let k = 0; k < n; k++) { if (k === n - 1) { qr = pr; qi = pi; } const r = pr * x - pi * y; pi = pr * y + pi * x; pr = r; }
      const fr = pr - 1, fi = pi, dr = n * qr, di = n * qi, d = dr * dr + di * di || 1e-30; const sr = (fr * dr + fi * di) / d, si = (fi * dr - fr * di) / d;
      if (track) track.push([x, y]); x -= a * sr; y -= a * si; if (sr * sr + si * si < 1e-12) break; }
    const ang = Math.atan2(y, x); let r = Math.round(ang / (2 * Math.PI / n)); r = ((r % n) + n) % n; return [it, r, Math.hypot(x - Math.cos(2 * Math.PI * r / n), y - Math.sin(2 * Math.PI * r / n)) < 1e-3]; }
  function build() {
    const n = Math.round(P.n), a = P.a, Z = P.zoom; let s = 0, c = 0;
    hf.fill((i, j, u, v) => { const [it, r, ok] = newton(u * Z, -v * Z, n, a); s += it; c++; const l = ok ? 0.6 - Math.min(0.4, it / 60) : 0.08; return [ok ? Math.min(it, 40) * 0.09 * P.hgt : 4 * P.hgt, ...hsl(r / n, 0.75, l)]; });
    avg = s / c; const m = new THREE.Matrix4(); for (let r = 0; r < 8; r++) { if (r < n) m.makeTranslation(Math.cos(2 * Math.PI * r / n) / Z * 8, 0.3, -Math.sin(2 * Math.PI * r / n) / Z * 8); else m.makeScale(0, 0, 0); roots.setMatrixAt(r, m); } roots.instanceMatrix.needsUpdate = true;
  }
  function trace(t) { const n = Math.round(P.n), tr = []; const x0 = Math.cos(t) * 0.9 * P.zoom, y0 = Math.sin(t * 1.3) * 0.9 * P.zoom; newton(x0, y0, n, P.a, tr); const pa = path.geometry.attributes.position; tr.slice(0, 60).forEach(([x, y], k) => pa.setXYZ(k, x / P.zoom * 8, 4.6 - k * 0.12, -y / P.zoom * 8)); pa.needsUpdate = true; path.geometry.setDrawRange(0, Math.min(60, tr.length)); }
  build();
  return sim({ st, P, step(dt) { const k = [P.n, P.a, P.zoom, P.hgt].map((v) => Math.round(v * 100)).join(); if (k !== key) { key = k; build(); } if (mode !== 'poster') T += dt * 0.3; trace(T + 0.7); },
    action(a) { if (a === 'cubic') { P.n = 3; P.a = 1; } if (a === 'five') P.n = 5; if (a === 'damped') P.a = 0.6; if (a === 'over') P.a = 1.4; if (a === 'zoom') P.zoom = 0.6; if (a === 'wide') P.zoom = 1.6; },
    readouts: () => [['Equation', 'z' + ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷'][Math.round(P.n)] + ' − 1 = 0'], ['Roots', Math.round(P.n) + ' (roots of unity)'], ['Step factor a', fmt(P.a, 2)], ['Average steps', fmt(avg, 1)], ['View', '±' + fmt(P.zoom, 2) + ' in the complex plane']] });
}
