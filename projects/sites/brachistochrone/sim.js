// Brachistochrone — which slide gets a bead from A to a lower point B fastest? Not the straight line but a cycloid,
// the curve traced by a point on a rolling wheel (Johann Bernoulli's 1696 challenge). Times are computed from energy
// conservation, v = √(2gy), with no friction. The cycloid is also the tautochrone: from any start, arrival is simultaneous.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { dx: 2, taut: 0, speed: 0.5, ...params }; // dx: horizontal distance / drop
  const st = stage(canvas, mode, { clear: 0x0c0a10, cam: { radius: 26, posterRadius: 20, phi: 1.4, theta: 0, target: [0, -3, 0], auto: 0 }, hemi: [0xffffff, 0x302030, 1], sun: [0xffffff, 1, 5, 10, 10] });
  const { scene } = st; const g = 9.81, H = 6, SC = 1;
  const COLS = [0xff5c5c, 0xffd27a, 0x7fffb0, 0x5fd0ff];
  let curves = [], beads = [], objs = [], times = [];
  function cycloidR(Xb, Yb) { let lo = 0.01, hi = 2 * Math.PI - 0.01; for (let k = 0; k < 80; k++) { const th = (lo + hi) / 2; ((th - Math.sin(th)) / (1 - Math.cos(th)) < Xb / Yb) ? (lo = th) : (hi = th); } const th = (lo + hi) / 2; return [Yb / (1 - Math.cos(th)), th]; }
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; curves = []; beads = [];
    const Xb = P.dx * H, Yb = H, x0 = -Xb / 2;
    if (P.taut < 0.5) {
      const [R, thB] = cycloidR(Xb, Yb);
      const defs = [['Straight line', (f) => [f * Xb, f * Yb]], ['Quarter ellipse', (f) => { const a = f * Math.PI / 2; return [Xb * (1 - Math.cos(a)), Yb * Math.sin(a)]; }], ['Cycloid', (f) => { const t = f * thB; return [R * (t - Math.sin(t)), R * (1 - Math.cos(t))]; }], ['Steep drop', (f) => f < 0.5 ? [0.02 * Xb * f * 2, Yb * f * 2] : [Xb * (0.02 + 0.98 * (f - 0.5) * 2), Yb]]];
      defs.forEach(([name, fn], k) => { const pts = []; for (let i = 0; i <= 400; i++) pts.push(fn(i / 400)); curves.push({ name, pts, col: COLS[k], z: (k - 1.5) * 1.2 }); });
    } else {
      const R = Yb / 2, thB = Math.PI; const fn = (t) => [R * (t - Math.sin(t)), R * (1 - Math.cos(t))]; const pts = []; for (let i = 0; i <= 400; i++) pts.push(fn(i / 400 * thB));
      [0, 0.25, 0.5, 0.75].forEach((s, k) => { curves.push({ name: 'Start ' + (k + 1), pts: pts.filter((p, i) => i >= s * 400 * 0.95), col: COLS[k], z: (k - 1.5) * 1.2, full: pts }); });
    }
    times = curves.map((c) => { const tl = [0]; let t = 0; for (let i = 1; i < c.pts.length; i++) { const [xa, ya] = c.pts[i - 1], [xb, yb] = c.pts[i], ds = Math.hypot(xb - xa, yb - ya), y0 = c.pts[0][1], va = Math.sqrt(2 * g * Math.max(0, ya - y0)), vb = Math.sqrt(2 * g * Math.max(0, yb - y0)); t += ds / Math.max(1e-3, (va + vb) / 2); tl.push(t); } c.tl = tl; return t; });
    curves.forEach((c) => { const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints((c.full || c.pts).map(([x, y]) => new THREE.Vector3(x0 + x, -y, c.z))), new THREE.LineBasicMaterial({ color: c.col })); scene.add(line); objs.push(line); const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), new THREE.MeshStandardMaterial({ color: c.col, emissive: c.col, emissiveIntensity: 0.3 })); scene.add(b); objs.push(b); beads.push(b); });
    const mk = (x, y, col) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, 0); scene.add(m); objs.push(m); }; mk(x0, 0, 0xffffff); mk(x0 + Xb, -Yb, 0xffffff);
  }
  let t = 0;
  function place() { curves.forEach((c, k) => { let i = c.tl.findIndex((x) => x > t); if (i < 0) i = c.pts.length - 1; const [x, y] = c.pts[Math.max(0, i)]; beads[k].position.set(-P.dx * H / 2 + x, -y, c.z); }); }
  build(); if (mode === 'poster') t = Math.min(...times) * 0.8; place();
  return sim({ st, P, set(k) { if (k !== 'speed') { build(); t = 0; } },
    action(a) { if (a === 'race') t = 0; if (a === 'taut') { P.taut = 1; build(); t = 0; } if (a === 'brach') { P.taut = 0; build(); t = 0; } },
    step(dt) { if (mode === 'poster') return; t += dt * P.speed; if (t > Math.max(...times) + 1.5) t = 0; place(); },
    readouts: () => curves.map((c, k) => [c.name, fmt(times[k], 3) + ' s' + (times[k] === Math.min(...times) ? ' (fastest)' : '')]).concat([['Drop', H + ' m, no friction']]) });
}
