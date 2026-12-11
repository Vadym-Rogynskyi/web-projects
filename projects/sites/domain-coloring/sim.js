// Domain colouring: a complex function f(z) painted on the plane. Hue is the argument (angle) of f(z), the height is
// log|f(z)|, and bright rings mark where |f| doubles. Zeros are pits where all colours meet; poles are spikes.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField, hsl, cx } from '../kit/field.js';
const FN = [
  { n: 'z² − 1', f: (z) => cx.sub(cx.mul(z, z), [1, 0]), zeros: 2, poles: 0 },
  { n: '(z² − 1)(z − 2 − i)² / (z² + 2 + 2i)', f: (z) => { const a = cx.sub(cx.mul(z, z), [1, 0]), b = cx.sub(z, [2, 1]); return cx.div(cx.mul(a, cx.mul(b, b)), cx.add(cx.mul(z, z), [2, 2])); }, zeros: 4, poles: 2 },
  { n: '1 / z', f: (z) => cx.div([1, 0], z), zeros: 0, poles: 1 },
  { n: 'z³ − z', f: (z) => cx.sub(cx.pow(z, 3), z), zeros: 3, poles: 0 },
  { n: 'sin z', f: (z) => cx.sin(z), zeros: 1, poles: 0 },
  { n: 'eᶻ', f: (z) => cx.exp(z), zeros: 0, poles: 0 },
  { n: '(z − 1)/(z + 1)', f: (z) => cx.div(cx.sub(z, [1, 0]), cx.add(z, [1, 0])), zeros: 1, poles: 1 },
];
export async function create(canvas, { params, mode }) {
  const P = { fn: 1, hgt: 1, span: 3, spin: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x07070b, cam: { radius: 22, posterRadius: 17, phi: 0.9, theta: 0.5, auto: 0.025 }, hemi: [0xffffff, 0x222, 1.1], sun: [0xffffff, 1.4, 10, 20, 8] });
  const hf = heightField(220, 16); st.scene.add(hf); let key = '', ph = 0;
  function build() {
    const fn = FN[Math.round(P.fn)], S = P.span;
    hf.fill((i, j, u, v) => { const w = fn.f([u * S, -v * S]); const m = cx.abs(w), a = cx.arg(w); let L = Math.log(m + 1e-12); const ring = (Math.log2(m + 1e-12) % 1 + 1) % 1; const l = 0.32 + 0.28 * Math.pow(ring, 0.6); return [Math.max(-3, Math.min(4, L * 0.9)) * P.hgt, ...hsl(a / (2 * Math.PI) + ph, 0.85, isFinite(l) ? l : 0.5)]; });
  }
  build();
  return sim({ st, P, step(dt) { if (P.spin && mode !== 'poster') ph += dt * 0.1 * P.spin; const k = [P.fn, P.hgt, P.span, P.spin ? ph : 0].map((v) => Math.round(v * 100)).join(); if (k !== key) { key = k; build(); } },
    action(a) { if (a === 'next') P.fn = (Math.round(P.fn) + 1) % FN.length; if (a === 'poly') P.fn = 0; if (a === 'pole') P.fn = 2; if (a === 'sin') P.fn = 4; if (a === 'spin') P.spin = P.spin ? 0 : 1; if (a === 'flat') P.hgt = 0; },
    readouts: () => { const fn = FN[Math.round(P.fn)]; return [['f(z)', fn.n], ['Zeros in view', String(fn.zeros)], ['Poles in view', String(fn.poles)], ['Hue', 'arg f(z)'], ['Height', 'log |f(z)|'], ['View', '±' + fmt(P.span, 1) + ' on each axis']]; } });
}
