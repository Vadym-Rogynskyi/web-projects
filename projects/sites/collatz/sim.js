// Collatz Coral — take any number; halve it if even, else triple it and add one. Every number tried so far reaches 1,
// but no one has proved it always will. Drawing each path backwards from 1, turning one way on even steps and the
// other on odd steps, grows a coral-like tree.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { count: 3000, even: 8, odd: 16, ...params };
  const st = stage(canvas, mode, { clear: 0x04080c, cam: { radius: 60, posterRadius: 46, phi: 1.2, theta: 0.3, target: [0, 20, 0], auto: 0.03 }, hemi: false, sun: false });
  const { scene } = st; let lines = null, longest = [1, 0], maxV = 1, steps = 0;
  function seq(n) { const s = [n]; while (n !== 1) { n = n % 2 ? 3 * n + 1 : n / 2; s.push(n); } return s; }
  function build() {
    if (lines) { scene.remove(lines); lines.geometry.dispose(); }
    const N = Math.round(P.count), ea = P.even * Math.PI / 180 * 1.0, oa = -P.odd * Math.PI / 180 * 1.0, seg = 0.4, pos = [], col = [], c = new THREE.Color(); longest = [1, 0]; maxV = 1; steps = 0;
    for (let n = 2; n <= N; n++) { const s = seq(n).reverse(); if (s.length - 1 > longest[1]) longest = [n, s.length - 1]; steps += s.length - 1; let x = 0, y = 0, z = 0, ang = Math.PI / 2, tilt = 0;
      for (let k = 1; k < s.length; k++) { maxV = Math.max(maxV, s[k]); const even = s[k] % 2 === 0; ang += even ? ea : oa; tilt += even ? 0.015 : -0.03; const nx = x + Math.cos(ang) * seg, ny = y + Math.sin(ang) * seg, nz = z + Math.sin(tilt) * seg * 0.6; pos.push(x, y, z, nx, ny, nz); const f = k / s.length; c.setHSL(0.45 + 0.5 * f, 0.9, 0.3 + 0.25 * f); col.push(c.r, c.g, c.b, c.r, c.g, c.b); x = nx; y = ny; z = nz; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })); lines.frustumCulled = false; scene.add(lines); g.computeBoundingSphere(); const bs = g.boundingSphere; st.ctl.state.target = [bs.center.x, bs.center.y, bs.center.z]; st.ctl.state.radius = bs.radius * (mode === 'poster' ? 1.5 : 1.9);
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'coral') { P.even = 8; P.odd = 16; } if (a === 'fern') { P.even = 12; P.odd = 6; } if (a === 'big') P.count = 10000; build(); },
    readouts: () => [['Starting numbers', '2 to ' + Math.round(P.count).toLocaleString('en-US')], ['Longest path', `${longest[0].toLocaleString('en-US')} takes ${longest[1]} steps`], ['Highest value reached', maxV.toLocaleString('en-US')], ['Total steps drawn', steps.toLocaleString('en-US')], ['Checked by computer', 'all numbers below 2⁶⁸ reach 1']] });
}
