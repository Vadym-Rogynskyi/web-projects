// Taylor series: near a point a, a smooth function is approximated by a polynomial built from its derivatives,
// f(x) ≈ Σ f⁽ᵏ⁾(a)(x−a)ᵏ/k!. Each order is a curve set back in depth; the gold curve is the true function.
// Some series converge everywhere (sin, eˣ); others only within a radius (ln(1+x), 1/(1−x)).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { polyline, axes } from '../kit/chart.js';
import { edgeSet } from '../kit/four.js';
const fact = (k) => { let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; };
const F = [
  { name: 'sin x', f: Math.sin, d: (k, a) => [Math.sin, Math.cos, (x) => -Math.sin(x), (x) => -Math.cos(x)][k % 4](a), R: Infinity, x: [-8, 8], y: [-3, 3] },
  { name: 'eˣ', f: Math.exp, d: (k, a) => Math.exp(a), R: Infinity, x: [-4, 3], y: [-2, 12] },
  { name: 'ln(1+x)', f: (x) => (x > -1 ? Math.log(1 + x) : NaN), d: (k, a) => (k === 0 ? Math.log(1 + a) : (k % 2 ? 1 : -1) * fact(k - 1) / Math.pow(1 + a, k)), R: (a) => 1 + a, x: [-0.95, 3], y: [-3, 2] },
  { name: '1/(1−x)', f: (x) => (x < 1 ? 1 / (1 - x) : NaN), d: (k, a) => fact(k) / Math.pow(1 - a, k + 1), R: (a) => 1 - a, x: [-3, 0.95], y: [-1, 8] },
];
export async function create(canvas, { params, mode }) {
  const P = { fn: 0, n: 3, a: 0, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x080a10, cam: { radius: 28, posterRadius: 23, phi: 1.25, theta: 0.5, target: [0, 4, -4], auto: 0.012 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 15] });
  const { scene } = st; const S = 260, MAXN = 25; let ax = null, fi = -1;
  const curves = []; for (let k = 0; k <= MAXN; k++) { const l = polyline(S, new THREE.Color().setHSL(0.58 + k * 0.012, 0.7, 0.62), { opacity: 0.85 }); scene.add(l); curves.push(l); }
  const gold = edgeSet(S, 0.08, new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x553300 })), cur = edgeSet(S, 0.06, new THREE.MeshStandardMaterial({ color: 0x5ad0ff, emissive: 0x113344 })); scene.add(gold.mesh, cur.mesh);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(dot);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), new THREE.MeshBasicMaterial({ color: 0x6aff9a, transparent: true, opacity: 0.35 })); scene.add(band);
  let err = 0, T = 0;
  function draw() {
    const fn = F[Math.round(P.fn)]; if (Math.round(P.fn) !== fi) { fi = Math.round(P.fn); if (ax) scene.remove(ax.group); ax = axes({ x: [fn.x[0], fn.x[1], 'x'], y: [fn.y[0], fn.y[1], fn.name], size: [20, 10, 0], color: 0x5a6488 }); ax.group.position.y = -0.0; scene.add(ax.group); }
    const a = Math.max(fn.x[0] + 0.05, Math.min(fn.x[1] - 0.05, P.a)), N = Math.round(P.n), D = []; for (let k = 0; k <= N; k++) D.push(fn.d(k, a) / fact(k));
    const yC = (y) => Math.max(fn.y[0] - 2, Math.min(fn.y[1] + 2, y)), map = (x, y, z) => [ax.sx(x), ax.sy(yC(y)) , z];
    const g = []; for (let s = 0; s < S; s++) { const x = fn.x[0] + (fn.x[1] - fn.x[0]) * s / (S - 1); g.push(map(x, fn.f(x), 0.4)); } for (let s = 0; s < S - 1; s++) gold.set(s, g[s], g[s + 1]); gold.done(S - 1);
    const poly = (k, x) => { let y = 0, p = 1; for (let j = 0; j <= k; j++) { y += D[j] * p; p *= x - a; } return y; };
    curves.forEach((l, k) => { l.visible = k < N; if (!l.visible) return; const arr = []; for (let s = 0; s < S; s++) { const x = fn.x[0] + (fn.x[1] - fn.x[0]) * s / (S - 1); const p = map(x, poly(k, x), -1 - (N - k) * 0.5); arr.push(new THREE.Vector3(...p)); } l.setPoints(arr); });
    const c = []; err = 0; for (let s = 0; s < S; s++) { const x = fn.x[0] + (fn.x[1] - fn.x[0]) * s / (S - 1); const y = poly(N, x); c.push(map(x, y, 0.2)); } for (let s = 0; s < S - 1; s++) cur.set(s, c[s], c[s + 1]); cur.done(S - 1);
    err = Math.abs(poly(N, a + 1) - fn.f(a + 1)); dot.position.set(...map(a, fn.f(a), 0.5));
    const R = typeof fn.R === 'function' ? fn.R(a) : Infinity, lo = Math.max(fn.x[0], a - R), hi = Math.min(fn.x[1], a + R); band.scale.set(ax.sx(hi) - ax.sx(lo), 1, 1.2); band.position.set((ax.sx(hi) + ax.sx(lo)) / 2, 0.03, 0);
  }
  draw();
  return sim({ st, P, set(k) { if (k === 'n') P.auto = 0; }, step(dt) { if (mode === 'poster') return; T += dt; if (P.auto && T > 1) { T = 0; P.n = Math.round(P.n) >= 15 ? 0 : Math.round(P.n) + 1; } draw(); },
    action(a) { if (a === 'sin') { P.fn = 0; P.a = 0; } if (a === 'exp') { P.fn = 1; P.a = 0; } if (a === 'log') { P.fn = 2; P.a = 0; } if (a === 'geo') { P.fn = 3; P.a = 0; } if (a === 'build') { P.auto = 1; P.n = 0; } if (a === 'high') { P.auto = 0; P.n = 25; } },
    readouts: () => { const fn = F[Math.round(P.fn)], R = typeof fn.R === 'function' ? fn.R(P.a) : Infinity; return [['Function', fn.name], ['Centre a', fmt(P.a, 2)], ['Order n', String(Math.round(P.n))], ['Radius of convergence', R === Infinity ? '∞ (everywhere)' : fmt(R, 2)], ['Error at a + 1', isFinite(err) ? (err < 1e-4 ? err.toExponential(1) : fmt(err, 4)) : 'diverges']]; } });
}
