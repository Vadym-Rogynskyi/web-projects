// Two-stage dividend discount model. Stage 1: dividends grow at g1 for N
// years. Stage 2: the Gordon formula D(N+1)/(r − g2) gives the terminal
// value. The surface is the single-stage value D1/(r − g) over g and r.
let surf, ball, lbl, bars, lbls = [];
const G0 = 0, G1 = 8, R0 = 4, R1 = 14, W = 12, D = 12;
function value(P, g2 = P.g2, r = P.r) {
  const rr = r / 100, gg = g2 / 100, g1 = P.g1 / 100, n = Math.round(P.n);
  if (rr <= gg + 0.0025) return { v: NaN, pv: [], tv: NaN };
  let d = P.D0, v = 0; const pv = [];
  for (let t = 1; t <= n; t++) { d *= 1 + g1; const x = d / (1 + rr) ** t; pv.push(x); v += x; }
  const tv = d * (1 + gg) / (rr - gg) / (1 + rr) ** n;
  return { v: v + tv, pv, tv };
}

export default {
  id: 'gordon-growth',
  intro: 'The terrain is a stock’s value for every pair of long-run growth and required return. It shoots up as growth approaches the discount rate. Bars in front are today’s value of each early dividend.',
  params: [
    { key: 'D0', label: 'Dividend just paid', min: 0.5, max: 6, step: 0.1, value: 2, unit: '$', dp: 2 },
    { key: 'g1', label: 'Early growth (stage 1)', min: 0, max: 25, step: 0.5, value: 8, unit: '%', dp: 1 },
    { key: 'n', label: 'Years of early growth', min: 0, max: 15, step: 1, value: 5, dp: 0 },
    { key: 'g2', label: 'Long-run growth g', min: 0, max: 7, step: 0.1, value: 3, unit: '%', dp: 1 },
    { key: 'r', label: 'Required return r', min: 4, max: 14, step: 0.1, value: 9, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'Mature utility', values: { g1: 3, n: 3, g2: 2.5, r: 7 }, desc: 'Steady, slow growth and a low required return.' },
    { name: 'Growth company', values: { g1: 18, n: 10, g2: 4, r: 10 }, desc: 'A decade of fast growth then a normal rate.' },
    { name: 'g near r', values: { g1: 6, n: 3, g2: 6.2, r: 7 }, desc: 'When long-run growth nears the discount rate, the value explodes and becomes fragile.' },
  ],
  metrics: [
    { key: 'v', label: 'Intrinsic value per share', unit: '$', dp: 2 },
    { key: 'tvs', label: 'Share from terminal value', unit: '%', dp: 1 },
    { key: 'pd', label: 'Value ÷ dividend', unit: '×', dp: 1 },
    { key: 'sens', label: 'If g rises 0.5 point', unit: '%', dp: 1 },
    { key: 'spread', label: 'r − g', unit: '%', dp: 2 },
    { key: 'yield', label: 'Forward dividend yield', unit: '%', dp: 2 },
  ],
  chart: { key: 'v', label: 'Intrinsic value' },
  camera: { pos: [13, 10, 12], target: [0, 2, 0] },
  notes: [
    ['Gordon growth', 'For dividends growing at g forever, value = D1/(r − g). It only works when r > g, and it becomes extremely sensitive as g approaches r.'],
    ['Two stages', 'Early dividends are discounted one by one: D0(1 + g1)^t/(1 + r)^t. After N years the Gordon formula values the rest, discounted back N years.'],
    ['Reading it', 'In most valuations the terminal value is the largest share of the total, so the long-run growth assumption matters most.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    surf = ctx.surface(40, 40, W, D, ctx.scene, { opacity: 0.9 });
    ball = ctx.ball(0.3, '#ffffff'); lbl = ctx.label('', '#ffffff', 0.55);
    bars = ctx.inst(new THREE.BoxGeometry(0.45, 1, 0.45), 15, '#ffd166');
    const a = [ctx.label('growth g →', '#8d97ab', 0.45), ctx.label('required return r →', '#8d97ab', 0.45)];
    a[0].position.set(0, -0.3, D / 2 + 1.5); a[1].position.set(-W / 2 - 2.2, -0.3, 0);
  },
  rebuild(ctx) {
    const P = ctx.P;
    ctx.setSurface(surf, (u, v) => { const g = G0 + u * (G1 - G0), r = R0 + v * (R1 - R0); const val = r - g > 0.5 ? P.D0 * (1 + g / 100) / ((r - g) / 100) : 400; const y = Math.min(400, val); return [Math.log10(1 + y) * 3, Math.min(1, y / 200)]; });
  },
  update(ctx) {
    const P = ctx.P, res = value(P), up = value(P, P.g2 + 0.5);
    const x = (P.g2 - G0) / (G1 - G0) * W - W / 2, z = (P.r - R0) / (R1 - R0) * D - D / 2;
    const single = P.r - P.g2 > 0.5 ? P.D0 * (1 + P.g2 / 100) / ((P.r - P.g2) / 100) : 400;
    ball.position.set(x, Math.log10(1 + Math.min(400, single)) * 3 + 0.35, z);
    ctx.setLabel(lbl, Number.isFinite(res.v) ? 'Two-stage value $' + res.v.toFixed(2) : 'r must exceed g'); lbl.position.copy(ball.position).add(new ctx.THREE.Vector3(0, 0.9, 0));
    for (let i = 0; i < 15; i++) { const pv = res.pv[i]; if (pv == null) ctx.setInst(bars, i, 0, -9, 0, 0, 0, 0); else ctx.setInst(bars, i, -W / 2 + 0.6 + i * 0.8, pv * 0.6 / 2, D / 2 + 0.6, 1, pv * 0.6, 1, ctx.ramp(i / 15)); }
    bars.position.y = 0;
    const d1 = P.D0 * (1 + (P.n > 0 ? P.g1 : P.g2) / 100);
    return { v: res.v, tvs: res.tv / res.v * 100, pd: res.v / P.D0, sens: (up.v / res.v - 1) * 100, spread: P.r - P.g2, yield: d1 / res.v * 100 };
  },
};
