// Diffusion Model — image generators like Stable Diffusion learn to reverse noise. Forward: blur a dataset into pure
// Gaussian noise step by step. Reverse: start from noise and repeatedly nudge each point along the "score" (the
// direction toward likelier data). Here the score is computed exactly from the dataset instead of by a trained network,
// so you see the ideal generator at work, turning a cloud of noise into a shape.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const SHAPES = ['Spiral', 'Heart', 'Smiley', 'Letters "AI"'];
function dataset(k, n) { const p = []; for (let i = 0; i < n; i++) { const u = i / n; if (k === 0) { const t = 1.2 + u * 9; p.push([Math.cos(t) * t * 0.32, Math.sin(t) * t * 0.32]); } else if (k === 1) { const t = u * Math.PI * 2; p.push([16 * Math.sin(t) ** 3 / 5.5, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 5.5]); } else if (k === 2) { const t = u * Math.PI * 2; if (u < 0.6) p.push([Math.cos(t / 0.6) * 3, Math.sin(t / 0.6) * 3]); else if (u < 0.85) { const s = (u - 0.6) / 0.25 * Math.PI; p.push([-Math.cos(s) * 1.6, -0.6 - Math.sin(s) * 1.2]); } else p.push([(u < 0.925 ? -1 : 1) * 1.1, 1 + Math.sin(u * 300) * 0.25]); } else { const seg = [[-3, -2.5, -2, 2.5], [-2, 2.5, -1, -2.5], [-2.5, 0, -1.5, 0], [1, -2.5, 1, 2.5], [0.3, 2.5, 1.7, 2.5], [0.3, -2.5, 1.7, -2.5]]; const s = seg[i % seg.length], f = Math.floor(i / seg.length) / Math.ceil(n / seg.length); p.push([s[0] + (s[2] - s[0]) * f + 0.5, s[1] + (s[3] - s[1]) * f]); } } return p; }
export async function create(canvas, { params, mode }) {
  const P = { shape: 0, steps: 60, stoch: 0.3, ...params };
  const st = stage(canvas, mode, { clear: 0x05040b, cam: { radius: 11, posterRadius: 9.5, phi: 1.1, theta: 0.3, target: [0, 0, 0], auto: 0.01 }, hemi: [0xffffff, 0x202040, 1], sun: [0xffffff, 1, 5, 10, 5] });
  const { scene } = st; const N = 600; let D = [], X = [], hist = [], k = 0, phase = 0, wait = 0;
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial(), N); pts.frustumCulled = false; scene.add(pts);
  const ghost = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0x6a5aaa, size: 0.05, transparent: true, opacity: 0.35 })); scene.add(ghost);
  const sig = (i) => 4 * Math.pow(0.03 / 4, i / P.steps);
  const g = () => { let u = 0; for (let i = 0; i < 12; i++) u += Math.random(); return u - 6; };
  function reset() { D = dataset(Math.round(P.shape), 300); ghost.geometry.dispose(); ghost.geometry = new THREE.BufferGeometry().setFromPoints(D.map(([x, y]) => new THREE.Vector3(x, y, -3))); X = Array.from({ length: N }, () => [g() * 4, g() * 4]); k = 0; phase = 0; hist = []; }
  function score(x, s) { let wx = 0, wy = 0, Z = 0, mx = -Infinity; const e = D.map(([a, b]) => -((a - x[0]) ** 2 + (b - x[1]) ** 2) / (2 * s * s)); e.forEach((v) => (mx = Math.max(mx, v))); D.forEach(([a, b], i) => { const w = Math.exp(e[i] - mx); Z += w; wx += w * a; wy += w * b; }); return [(wx / Z - x[0]) / (s * s), (wy / Z - x[1]) / (s * s)]; }
  function stepRev() { if (k >= P.steps) return false; const s = sig(k), sn = k + 1 >= P.steps ? 0.01 : sig(k + 1); X = X.map((x) => { const sc = score(x, s); const d = (s * s - sn * sn); let nx = x[0] + d * sc[0] * (0.5 + P.stoch * 0.5), ny = x[1] + d * sc[1] * (0.5 + P.stoch * 0.5); const nz = Math.sqrt(Math.max(0, d * P.stoch)); return [nx + g() * nz, ny + g() * nz]; }); k++; return true; }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw() { const z = (k / P.steps) * 6 - 3; X.forEach(([x, y], i) => { m4.makeTranslation(x, y, -3 + (1 - k / P.steps) * 6); pts.setMatrixAt(i, m4); col.setHSL(0.75 - k / P.steps * 0.6, 0.9, 0.6); pts.setColorAt(i, col); }); pts.instanceMatrix.needsUpdate = true; pts.instanceColor.needsUpdate = true; }
  reset(); if (mode === 'poster') { while (stepRev()); } draw(); let acc = 0;
  return sim({ st, P, set(key) { if (key === 'shape') reset(); },
    step(dt) { if (mode === 'poster') return; acc += dt; if (phase === 0 && acc > 0.05) { acc = 0; if (!stepRev()) { phase = 1; wait = 0; } draw(); } else if (phase === 1) { wait += dt; if (wait > 3) { P.shape = (Math.round(P.shape) + 1) % SHAPES.length; reset(); draw(); } } },
    action(a) { if (a === 'again') reset(); if (a === 'next') { P.shape = (Math.round(P.shape) + 1) % SHAPES.length; reset(); } if (a === 'det') { P.stoch = 0; reset(); } if (a === 'noisy') { P.stoch = 1; reset(); } if (a === 'instant') { while (stepRev()); } draw(); },
    readouts: () => [['Target shape', SHAPES[Math.round(P.shape)]], ['Denoising step', k + ' / ' + Math.round(P.steps)], ['Noise level σ', fmt(k < P.steps ? sig(k) : 0.01, 3)], ['Sampler', P.stoch > 0 ? 'stochastic (adds fresh noise)' : 'deterministic ODE'], ['Generated points', String(N)]] });
}
