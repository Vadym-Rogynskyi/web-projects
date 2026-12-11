// Fourier series: any periodic wave is a sum of sines. Each harmonic is a ribbon set back in depth; the gold curve in
// front is their sum. Square wave: (4/π) Σ sin(kx)/k over odd k. Sawtooth: (2/π) Σ (−1)^{k+1} sin(kx)/k.
// Triangle: (8/π²) Σ (−1)^{(k−1)/2} sin(kx)/k² over odd k. Near a jump the sum overshoots by ~9% (Gibbs).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { polyline } from '../kit/chart.js';
import { edgeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 5, wave: 0, speed: 0.5, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07080f, cam: { radius: 26, posterRadius: 21, phi: 1.15, theta: 0.55, target: [0, 0, -3], auto: 0.015 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.4, 10, 20, 15] });
  const { scene } = st; const S = 220, X = 9, AMP = 3, MAXH = 24;
  const coef = (k) => { const w = Math.round(P.wave); if (w === 0) return k % 2 ? 4 / (Math.PI * k) : 0; if (w === 1) return (k % 2 ? 1 : -1) * 2 / (Math.PI * k); return k % 2 ? 8 / (Math.PI * Math.PI * k * k) * (((k - 1) / 2) % 2 ? -1 : 1) : 0; };
  const target = (x) => { const w = Math.round(P.wave), u = ((x % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; if (w === 0) return Math.sign(Math.sin(x)); if (w === 1) return u / Math.PI; return 1 - 2 * Math.abs(((x / Math.PI + 0.5) % 2 + 2) % 2 - 1); };
  const lines = []; for (let k = 1; k <= MAXH; k++) { const l = polyline(S, new THREE.Color().setHSL(0.55 + k * 0.02, 0.7, 0.6), { opacity: 0.8 }); scene.add(l); lines.push(l); }
  const ghost = polyline(S, 0xffffff, { opacity: 0.35 }); scene.add(ghost);
  const sum = edgeSet(S, 0.09, new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x553300, roughness: 0.3 })); scene.add(sum.mesh);
  const floor = new THREE.GridHelper(24, 24, 0x2a3040, 0x151a26); floor.position.set(0, -AMP - 1, -6); scene.add(floor);
  let ph = 0, T = 0, over = 0, rms = 0;
  function draw() {
    const N = Math.round(P.n), pts = [], V = (x, y, z) => new THREE.Vector3(x, y, z); let mx = 0, e2 = 0;
    lines.forEach((l, i) => { const k = i + 1, c = coef(k); l.visible = k <= N && Math.abs(c) > 1e-9; if (!l.visible) return; const arr = []; for (let s = 0; s < S; s++) { const x = -Math.PI * 2 + 4 * Math.PI * s / (S - 1); arr.push(V(x / (2 * Math.PI) * X, c * Math.sin(k * (x - ph)) * AMP, -1 - k * 0.55)); } l.setPoints(arr); });
    const g = []; for (let s = 0; s < S; s++) { const x = -Math.PI * 2 + 4 * Math.PI * s / (S - 1); let y = 0; for (let k = 1; k <= N; k++) y += coef(k) * Math.sin(k * (x - ph)); pts.push([x / (2 * Math.PI) * X, y * AMP, 0.6]); const t = target(x - ph); g.push(V(x / (2 * Math.PI) * X, t * AMP, 0.6)); mx = Math.max(mx, Math.abs(y)); e2 += (y - t) ** 2; }
    ghost.setPoints(g); for (let s = 0; s < S - 1; s++) sum.set(s, pts[s], pts[s + 1]); sum.done(S - 1); over = mx; rms = Math.sqrt(e2 / S);
  }
  draw();
  return sim({ st, P, set(k) { if (k === 'n') P.auto = 0; }, step(dt) { if (mode === 'poster') return; ph += dt * P.speed; T += dt; if (P.auto && T > 1.2) { T = 0; P.n = Math.round(P.n) >= MAXH ? 1 : Math.round(P.n) + (Math.round(P.wave) === 1 ? 1 : 2); } draw(); },
    action(a) { if (a === 'square') P.wave = 0; if (a === 'saw') P.wave = 1; if (a === 'tri') P.wave = 2; if (a === 'one') { P.auto = 0; P.n = 1; } if (a === 'many') { P.auto = 0; P.n = MAXH; } if (a === 'build') { P.auto = 1; P.n = 1; } },
    readouts: () => [['Wave', ['square', 'sawtooth', 'triangle'][Math.round(P.wave)]], ['Harmonics used', String(Math.round(P.n))], ['Peak of the sum', fmt(over, 3)], ['Overshoot', Math.round(P.wave) === 2 ? 'none (continuous wave)' : fmt((over - 1) * 100, 1) + '% (Gibbs → 8.95%)'], ['RMS error', fmt(rms, 3)]] });
}
