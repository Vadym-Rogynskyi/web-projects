// Vasicek short-rate model: dr = a(b − r)dt + σ dW. Zero-coupon bond price
// P(T) = A(T)·e^(−B(T)·r), B = (1 − e^(−aT))/a,
// A = exp((b − σ²/(2a²))(B − T) − σ²B²/(4a)); yield = −ln P / T.
const NP = 40, NT = 120; // paths, months shown
let lines = [], curve, lbls = [], rand, paths, acc = 0;
const yieldOf = (P, r, T) => { const a = P.a, b = P.b / 100, s = P.s / 100, B = (1 - Math.exp(-a * T)) / a, lnA = (b - s * s / (2 * a * a)) * (B - T) - s * s * B * B / (4 * a); return -(lnA - B * r) / T; };

export default {
  id: 'vasicek-rates',
  intro: 'Forty possible futures for the short-term interest rate, each pulled back toward a long-run level. On the right, the bond yield curve the model implies from today’s average rate.',
  params: [
    { key: 'a', label: 'Speed of mean reversion a', min: 0.02, max: 1.5, step: 0.01, value: 0.3, dp: 2 },
    { key: 'b', label: 'Long-run rate b', min: 0, max: 8, step: 0.05, value: 4, unit: '%', dp: 2 },
    { key: 's', label: 'Volatility σ', min: 0.1, max: 3, step: 0.05, value: 1, unit: '%', dp: 2 },
    { key: 'r0', label: 'Starting rate', min: 0, max: 10, step: 0.05, value: 5.5, unit: '%', dp: 2 },
  ],
  scenarios: [
    { name: 'Easing', values: { r0: 5.5, b: 3.5, a: 0.4, s: 0.9 }, desc: 'Rates start high and drift down toward 3.5%: the curve slopes down (inverted).' },
    { name: 'Low & rising', values: { r0: 0.5, b: 4, a: 0.3, s: 0.8 }, desc: 'A near-zero start with a 4% anchor: a steep, upward-sloping curve.' },
    { name: 'Wild', values: { r0: 4, b: 4, a: 0.08, s: 2.4 }, desc: 'Weak reversion and high volatility: paths fan out and some go negative.' },
  ],
  metrics: [
    { key: 'r', label: 'Average short rate now', unit: '%', dp: 2 },
    { key: 'y2', label: '2-year yield', unit: '%', dp: 2 },
    { key: 'y10', label: '10-year yield', unit: '%', dp: 2 },
    { key: 'slope', label: '10y − 2y slope', unit: '%', dp: 2 },
    { key: 'neg', label: 'Paths below zero', unit: '%', dp: 0 },
    { key: 'hl', label: 'Half-life of a shock', unit: 'yrs', dp: 1 },
  ],
  chart: { key: 'slope', label: 'Yield curve slope (10y − 2y)' },
  camera: { pos: [6, 9, 20], target: [2, 2.5, 0] },
  notes: [
    ['The model', 'The short rate drifts toward b at speed a and is shaken by random shocks of size σ. Each path is simulated month by month with dt = 1/12.'],
    ['Yield curve', 'Vasicek gives a closed-form price for every zero-coupon bond. Yields above today’s rate mean the market expects rates to rise; below means it expects cuts.'],
    ['Weakness', 'Because shocks are normal, rates can go negative. That was once seen as a flaw; after 2014 some government yields really did fall below zero.'],
  ],
  fine: 'A one-factor textbook model; real curves also carry term premia and many factors.',
  setup(ctx) {
    for (let i = 0; i < NP; i++) lines.push(ctx.line([], ctx.ramp(i / NP), ctx.scene, { opacity: 0.55 }));
    curve = ctx.tube([[0, 0, 0], [1, 0, 0]], 0.05, '#ffd166');
    lbls = [ctx.label('rate paths →', '#8d97ab', 0.45), ctx.label('yield curve', '#ffd166', 0.5), ctx.label('0%', '#8d97ab', 0.4)];
    ctx.floor(30, 30, -0.02); ctx.line([[-10, 0, -6], [10, 0, -6]], '#ff5a6e', ctx.scene, { opacity: 0.6 });
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(83); paths = [];
    for (let i = 0; i < NP; i++) { const p = [P.r0 / 100]; for (let t = 1; t < NT; t++) { const r = p[t - 1]; p.push(r + P.a * (P.b / 100 - r) / 12 + P.s / 100 * Math.sqrt(1 / 12) * rand.normal()); } paths.push(p); }
  },
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    while (acc > 0.12) { acc -= 0.12; for (const p of paths) { const r = p[NT - 1]; p.shift(); p.push(r + P.a * (P.b / 100 - r) / 12 + P.s / 100 * Math.sqrt(1 / 12) * rand.normal()); } }
    const Y = r => r * 100 * 0.7;
    paths.forEach((p, i) => ctx.setLine(lines[i], p.map((r, t) => [-10 + t / NT * 14, Y(r), -6 + i / NP * 12])));
    const rNow = paths.reduce((s, p) => s + p[NT - 1], 0) / NP, mats = [], pts = [];
    for (let k = 0; k <= 30; k++) { const T = 0.25 + k; mats.push(T); pts.push([6 + k / 30 * 6, Y(yieldOf(P, rNow, T)), 0]); }
    curve.geometry.dispose(); curve.geometry = new ctx.THREE.TubeGeometry(new ctx.THREE.CatmullRomCurve3(pts.map(p => new ctx.THREE.Vector3(...p))), 60, 0.06, 8);
    lbls[0].position.set(-6, 0.3, 7); lbls[1].position.set(9, Y(yieldOf(P, rNow, 30)) + 0.8, 0); lbls[2].position.set(-11, 0, -6);
    const y2 = yieldOf(P, rNow, 2), y10 = yieldOf(P, rNow, 10);
    return { r: rNow * 100, y2: y2 * 100, y10: y10 * 100, slope: (y10 - y2) * 100, neg: paths.filter(p => p[NT - 1] < 0).length / NP * 100, hl: Math.log(2) / P.a };
  },
};
