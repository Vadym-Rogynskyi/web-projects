// 1-day Value-at-Risk backtest. Daily returns follow a Student-t with ν
// degrees of freedom scaled to the chosen volatility. VaR is estimated by a
// normal model (z × σ) or historically (the empirical quantile of the last 250
// days). Exceptions are days the loss beats VaR; Basel zones count them.
const W = 250;
let bars, varL, lbl, rand, hist, vars, exc, acc = 0, tot = 0, totExc = 0;
const Zq = c => { const p = 1 - c / 100, t = Math.sqrt(-2 * Math.log(p)); return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3); };

export default {
  id: 'var-backtest',
  intro: 'A year of daily profit and loss for a trading book. The orange line is the bank’s Value-at-Risk: a loss it expects to beat only 1 day in 100. Red bars are days it was wrong. Fat tails make a normal model fail more often.',
  params: [
    { key: 'nu', label: 'Tail heaviness (t degrees of freedom)', min: 3, max: 40, step: 1, value: 4, dp: 0 },
    { key: 'vol', label: 'Daily volatility', min: 0.3, max: 3, step: 0.05, value: 1, unit: '%', dp: 2 },
    { key: 'model', label: 'VaR model (0 normal, 1 historical)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
    { key: 'conf', label: 'Confidence level', min: 95, max: 99.5, step: 0.1, value: 99, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'Fat tails, normal VaR', values: { nu: 3, model: 0, conf: 99 }, desc: 'Normal VaR underestimates rare big losses: too many exceptions.' },
    { name: 'Historical VaR', values: { nu: 3, model: 1, conf: 99 }, desc: 'Using the last 250 days captures fat tails better.' },
    { name: 'Thin tails', values: { nu: 40, model: 0, conf: 99 }, desc: 'Returns close to normal: the normal model works.' },
  ],
  metrics: [
    { key: 'exc', label: 'Exceptions in the last 250 days', dp: 0 },
    { key: 'exp', label: 'Expected exceptions', dp: 1 },
    { key: 'zone', label: 'Basel traffic light' },
    { key: 'var', label: 'VaR today', unit: '%', dp: 2 },
    { key: 'worst', label: 'Worst day in window', unit: '%', dp: 2 },
    { key: 'rate', label: 'Exception rate (all days)', unit: '%', dp: 2 },
  ],
  chart: { key: 'exc', label: 'Exceptions in the rolling 250-day window' },
  clock: 'days',
  camera: { pos: [0, 4, 19], target: [0, 0.5, 0] },
  notes: [
    ['VaR', 'A 99% one-day VaR is the loss that should be exceeded on only 1% of days. Over 250 trading days, about 2.5 exceptions are expected.'],
    ['Basel traffic light', 'Banks backtest 99% VaR over 250 days: 0–4 exceptions is green, 5–9 yellow (higher capital), 10 or more red.'],
    ['Fat tails', 'Returns here follow a Student-t distribution. Fewer degrees of freedom mean fatter tails: big days happen more often than a normal curve predicts.'],
  ],
  setup(ctx) {
    bars = ctx.inst(new ctx.THREE.BoxGeometry(0.06, 1, 0.5), W, '#ffffff'); varL = ctx.line([], '#ff8c5a'); lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 6.5, 0);
    ctx.line([[-10, 0, 0], [10, 0, 0]], '#3a4864');
  },
  rebuild(ctx) { rand = ctx.rng(101); hist = []; vars = []; exc = []; tot = 0; totExc = 0; for (let i = 0; i < W; i++) this.step(ctx, true); },
  step(ctx, warm) {
    const P = ctx.P, nu = P.nu, s = P.vol / 100 * Math.sqrt((nu - 2) / nu);
    let chi = 0; for (let k = 0; k < nu; k++) chi += rand.normal() ** 2;
    const r = s * rand.normal() / Math.sqrt(chi / nu);
    let v;
    if (P.model < 0.5 || hist.length < 60) v = Zq(P.conf) * P.vol / 100;
    else { const srt = [...hist].sort((a, b) => a - b); v = -srt[Math.floor((1 - P.conf / 100) * srt.length)]; }
    hist.push(r); vars.push(v); exc.push(-r > v); if (hist.length > W) { hist.shift(); vars.shift(); exc.shift(); }
    if (!warm) { tot++; if (-r > v) totExc++; }
  },
  update(ctx, dt) {
    acc += dt * 12; while (acc >= 1) { acc--; this.step(ctx); }
    const k = 140; // scale: 1% → 1.4 units
    for (let i = 0; i < W; i++) { const r = hist[i], h = Math.abs(r) * k + 0.01; ctx.setInst(bars, i, -10 + i * 0.08, r >= 0 ? h / 2 : -h / 2, 0, 1, h, 1, exc[i] ? '#ff5a6e' : r >= 0 ? '#7cf0c5' : '#5a8cff'); }
    ctx.setLine(varL, vars.map((v, i) => [-10 + i * 0.08, -v * k, 0.3]));
    const n = exc.filter(Boolean).length, zone = n <= 4 ? 'Green' : n <= 9 ? 'Yellow' : 'Red';
    ctx.setLabel(lbl, `${n} exceptions · ${zone} zone`);
    return { exc: n, exp: W * (1 - ctx.P.conf / 100), zone, var: vars.at(-1) * 100, worst: Math.min(...hist) * 100, rate: tot ? totExc / tot * 100 : 0 };
  },
};
