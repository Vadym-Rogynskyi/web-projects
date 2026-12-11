// Julia sets as terrain. Iterate z ← z² + c from every point; the height is how long the point survives before
// escaping |z| > 2 (smoothed), and points that never escape form the filled Julia set (the plateau). As c walks
// around the edge of the Mandelbrot set's main cardioid, the landscape shifts between connected and dust-like.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField, hsl } from '../kit/field.js';
export async function create(canvas, { params, mode }) {
  const P = { cr: -0.75, ci: 0.11, auto: 1, iter: 60, hgt: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05060a, starsN: 500, starsR: 200, cam: { radius: 21, posterRadius: 16, phi: 0.9, theta: 0.3, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.0], sun: [0xffffff, 1.7, 10, 18, 6] });
  const hf = heightField(200, 16, { rough: 0.45 }); st.scene.add(hf);
  let T = 0, acc = 1, inside = 0, conn = true;
  function build() {
    const cr = P.cr, ci = P.ci, M = Math.round(P.iter); let ins = 0;
    hf.fill((i, j, u, v) => { let x = u * 1.7, y = v * 1.7, k = 0; for (; k < M; k++) { const xx = x * x - y * y + cr; y = 2 * x * y + ci; x = xx; if (x * x + y * y > 16) break; } if (k >= M) { ins++; return [2.2 * P.hgt, 0.12, 0.1, 0.22]; } const sm = k + 1 - Math.log2(Math.log2(x * x + y * y) / 2 || 1); const t = Math.max(0, sm) / M; return [Math.pow(t, 0.6) * 3 * P.hgt, ...hsl(0.62 - 0.9 * t, 0.85, 0.25 + 0.5 * Math.pow(t, 0.4))]; });
    inside = ins / (200 * 200); let x = 0, y = 0, k = 0; for (; k < 400; k++) { const xx = x * x - y * y + P.cr; y = 2 * x * y + P.ci; x = xx; if (x * x + y * y > 4) break; } conn = k >= 400;
  }
  build();
  return sim({ st, P, set(k) { if (k === 'cr' || k === 'ci') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt * 0.12; const th = T; const mr = 0.5 * Math.cos(th) - 0.25 * Math.cos(2 * th), mi = 0.5 * Math.sin(th) - 0.25 * Math.sin(2 * th); P.cr = mr * 1.02; P.ci = mi * 1.02; } acc += dt; if (acc > (mode === 'poster' ? 0 : 0.12)) { acc = 0; build(); } },
    action(a) { if (a === 'walk') P.auto = 1; if (a === 'rabbit') { P.auto = 0; P.cr = -0.123; P.ci = 0.745; } if (a === 'dragon') { P.auto = 0; P.cr = -0.8; P.ci = 0.156; } if (a === 'dust') { P.auto = 0; P.cr = 0.3; P.ci = 0.55; } if (a === 'siegel') { P.auto = 0; P.cr = -0.391; P.ci = -0.587; } },
    readouts: () => [['c', fmt(P.cr, 3) + (P.ci >= 0 ? ' + ' : ' − ') + fmt(Math.abs(P.ci), 3) + 'i'], ['c in Mandelbrot set?', conn ? 'yes → Julia set connected' : 'no → Cantor dust'], ['Plateau (never escapes)', fmt(inside * 100, 1) + '% of view'], ['Iterations', String(Math.round(P.iter))], ['Map', 'z ← z² + c']] });
}
