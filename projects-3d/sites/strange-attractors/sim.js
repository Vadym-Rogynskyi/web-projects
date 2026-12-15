// Strange attractors: 40,000 particles flowing through the equations of Lorenz, Aizawa, Thomas, Halvorsen, Dadras and
// Chen. Each particle follows the same three rules, yet the swarm never repeats; it settles onto a fractal shape with
// infinitely many folds. Colour shows speed. Switch systems and watch the swarm re-form.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { system: 0, count: 40000, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x030308, cam: { radius: 19, posterRadius: 16, phi: 1.2, theta: 0.6, auto: 0.06 } });
  const SY = [
    { n: 'Lorenz', s: 0.45, c: [0, 0, -25], dt: 0.006, f: (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z] },
    { n: 'Aizawa', s: 7, c: [0, 0, -0.6], dt: 0.012, f: (x, y, z) => [(z - 0.7) * x - 3.5 * y, 3.5 * x + (z - 0.7) * y, 0.6 + 0.95 * z - z ** 3 / 3 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x ** 3] },
    { n: 'Thomas', s: 2.6, c: [0, 0, 0], dt: 0.06, f: (x, y, z) => [Math.sin(y) - 0.208186 * x, Math.sin(z) - 0.208186 * y, Math.sin(x) - 0.208186 * z] },
    { n: 'Halvorsen', s: 1.0, c: [2, 2, 2], dt: 0.006, f: (x, y, z) => [-1.89 * x - 4 * y - 4 * z - y * y, -1.89 * y - 4 * z - 4 * x - z * z, -1.89 * z - 4 * x - 4 * y - x * x] },
    { n: 'Dadras', s: 0.9, c: [0, 0, 0], dt: 0.006, f: (x, y, z) => [y - 3 * x + 2.7 * y * z, 1.7 * y - x * z + z, 2 * x * y - 9 * z] },
    { n: 'Chen', s: 0.4, c: [0, 0, -20], dt: 0.003, f: (x, y, z) => [35 * (y - x), -7 * x - x * z + 28 * y, x * y - 3 * z] }];
  const MAX = 60000; const pos = new Float32Array(MAX * 3), colA = new Float32Array(MAX * 3), st3 = new Float32Array(MAX * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; st.scene.add(pts);
  let sys, n, T = 0; const c = new THREE.Color();
  function reset() { sys = SY[Math.round(P.system) % SY.length]; n = Math.min(MAX, Math.round(P.count)); g.setDrawRange(0, n); for (let i = 0; i < n; i++) { st3.set([(Math.random() - 0.5) * 2 + 0.1, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2 + 0.1], i * 3); } for (let k = 0; k < 500; k++) adv(1); }
  function adv(sub) { const f = sys.f, dt = sys.dt; let vmax = 0; for (let i = 0; i < n; i++) { let x = st3[i * 3], y = st3[i * 3 + 1], z = st3[i * 3 + 2], v = 0; for (let s = 0; s < sub; s++) { const d = f(x, y, z); x += d[0] * dt; y += d[1] * dt; z += d[2] * dt; v = Math.hypot(d[0], d[1], d[2]); } if (!isFinite(x) || Math.abs(x) > 1e3) { x = Math.random(); y = Math.random(); z = Math.random(); } st3[i * 3] = x; st3[i * 3 + 1] = y; st3[i * 3 + 2] = z; pos[i * 3] = (x + sys.c[0]) * sys.s; pos[i * 3 + 1] = (z + sys.c[2]) * sys.s; pos[i * 3 + 2] = (y + sys.c[1]) * sys.s; colA[i * 3] = v; } let mx = 1e-6; for (let i = 0; i < n; i++) mx = Math.max(mx, colA[i * 3]); for (let i = 0; i < n; i++) { const t = Math.min(1, colA[i * 3] / mx); c.setHSL(0.62 - t * 0.6, 0.95, 0.35 + t * 0.3); colA[i * 3] = c.r; colA[i * 3 + 1] = c.g; colA[i * 3 + 2] = c.b; } g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; }
  reset(); let key = [Math.round(P.system), Math.round(P.count)].join();
  return sim({ st, P, step(dt) { const k = [Math.round(P.system), Math.round(P.count)].join(); if (k !== key) { key = k; reset(); } if (mode === 'poster') return; T += dt; adv(Math.max(1, Math.round(2 * P.speed))); },
    action(a) { const go = (i) => (P.system = i); if (a === 'lorenz') go(0); if (a === 'aizawa') go(1); if (a === 'thomas') go(2); if (a === 'halvorsen') go(3); if (a === 'dadras') go(4); if (a === 'chen') go(5); if (a === 'scatter') reset(); },
    readouts: () => [['System', sys.n], ['Particles', n.toLocaleString()], ['Time step', String(sys.dt)], ['Equations', '3 coupled ODEs'], ['Behaviour', 'chaotic, never repeats'], ['Colour', 'blue slow → red fast']] });
}
