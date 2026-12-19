// Vibration modes of an ideal circular membrane fixed at the rim:
// u(r,θ,t) = J_m(j_mn·r/a)·cos(mθ)·cos(2π f_mn t), with f_mn ∝ j_mn, the
// n-th zero of the Bessel function J_m. Two modes are mixed and played.
const Z = [[2.4048, 5.5201, 8.6537], [3.8317, 7.0156, 10.1735], [5.1356, 8.4172, 11.6198], [6.3802, 9.761, 13.0152]];
const G = 60, R = 5;
let surf, rim, lbl, cache = {};
function J(m, x) { let s = 0; const K = 48; for (let k = 0; k < K; k++) { const t = (k + 0.5) / K * Math.PI; s += Math.cos(m * t - x * Math.sin(t)); } return s / K; }
function table(m, n) {
  const key = m + '_' + n; if (cache[key]) return cache[key];
  const a = new Float32Array((G + 1) * (G + 1)), j = Z[m][n - 1];
  for (let q = 0; q <= G; q++) for (let p = 0; p <= G; p++) { const x = p / G * 2 - 1, y = q / G * 2 - 1, r = Math.hypot(x, y); a[q * (G + 1) + p] = r > 1 ? 0 : J(m, j * r) * Math.cos(m * Math.atan2(y, x)); }
  return (cache[key] = a);
}

export default {
  id: 'drumhead',
  intro: 'A drum skin vibrating in two of its natural modes at once. Lines of stillness (nodal circles and diameters) appear where the skin never moves. The autopilot switches modes; frequencies are not whole-number multiples, which is why drums sound “unpitched”.',
  params: [
    { key: 'm1', label: 'Mode A: nodal diameters m', min: 0, max: 3, step: 1, value: 0, dp: 0 },
    { key: 'n1', label: 'Mode A: ring number n', min: 1, max: 3, step: 1, value: 1, dp: 0 },
    { key: 'm2', label: 'Mode B: nodal diameters m', min: 0, max: 3, step: 1, value: 1, dp: 0 },
    { key: 'n2', label: 'Mode B: ring number n', min: 1, max: 3, step: 1, value: 1, dp: 0 },
    { key: 'mix', label: 'Mix of mode B', min: 0, max: 1, step: 0.01, value: 0.4, dp: 2 },
    { key: 'f0', label: 'Fundamental frequency (Hz)', min: 50, max: 300, step: 1, value: 110, dp: 0 },
  ],
  scenarios: [
    { name: 'Fundamental', values: { m1: 0, n1: 1, m2: 1, n2: 1, mix: 0.15 }, desc: 'The whole skin moves up and down together, with a little of the first wobble mode.' },
    { name: 'Two diameters', values: { m1: 2, n1: 1, m2: 0, n2: 2, mix: 0.5 }, desc: 'Two nodal diameters plus a ring mode.' },
    { name: 'Rich strike', values: { m1: 1, n1: 2, m2: 3, n2: 1, mix: 0.6 }, desc: 'Higher modes, as when a drum is struck off-centre.' },
  ],
  metrics: [
    { key: 'fa', label: 'Mode A frequency', unit: 'Hz', dp: 1 },
    { key: 'fb', label: 'Mode B frequency', unit: 'Hz', dp: 1 },
    { key: 'ra', label: 'Mode A ratio to fundamental', dp: 3 },
    { key: 'rb', label: 'Mode B ratio to fundamental', dp: 3 },
    { key: 'nodes', label: 'Mode A nodal lines' },
    { key: 'disp', label: 'Centre displacement', dp: 3 },
  ],
  chart: { key: 'disp', label: 'Displacement at the centre' },
  camera: { pos: [7, 7, 8], target: [0, 0, 0] },
  notes: [
    ['Bessel modes', 'Each mode has m straight nodal diameters and n − 1 nodal circles. Its shape across the radius is the Bessel function J_m, scaled so the rim is a zero.'],
    ['Frequencies', 'f_mn = f₀₁ × j_mn / j₀₁, where j_mn is the n-th zero of J_m. The (1,1) mode is 1.594× the fundamental and (2,1) is 2.136×: not harmonic.'],
    ['Playback', 'The animation slows real frequencies down by the same factor for every mode, so the ratios between them are kept.'],
  ],
  setup(ctx) {
    surf = ctx.surface(G, G, R * 2, R * 2);
    const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; pts.push([Math.cos(a) * R, 0, Math.sin(a) * R]); }
    rim = ctx.tube(pts, 0.12, '#c9a2ff');
    lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 3.4, -R);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, m1 = Math.round(P.m1), n1 = Math.round(P.n1), m2 = Math.round(P.m2), n2 = Math.round(P.n2);
    const A = table(m1, n1), B = table(m2, n2), ra = Z[m1][n1 - 1] / Z[0][0], rb = Z[m2][n2 - 1] / Z[0][0];
    const w = ctx.t * 2 * Math.PI * 0.7, ca = Math.cos(w * ra) * (1 - P.mix), cb = Math.cos(w * rb) * P.mix;
    ctx.setSurface(surf, (u, v) => { const k = Math.round(v * G) * (G + 1) + Math.round(u * G), z = A[k] * ca + B[k] * cb, r = Math.hypot(u * 2 - 1, v * 2 - 1); return r > 1.001 ? [0, null] : [z * 1.6, 0.5 + z * 0.8]; });
    const c = Math.round(G / 2) * (G + 1) + Math.round(G / 2);
    ctx.setLabel(lbl, `(${m1},${n1}) + (${m2},${n2})`);
    return { fa: P.f0 * ra, fb: P.f0 * rb, ra, rb, nodes: `${m1} diameters · ${n1 - 1} circles`, disp: A[c] * ca + B[c] * cb };
  },
};
