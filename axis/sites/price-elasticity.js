// Constant-elasticity demand Q = A·p^(−e). With unit cost c and e > 1,
// profit is maximised at p* = c·e/(e − 1). An autopilot pricing manager
// tests prices with noisy sales and climbs the profit curve.
let dCurve, rCurve, pCurve, probe, star, lbls = [], test, rand, acc = 0, guesses = 0;
const PMAX = 60, XS = 16 / PMAX;
const qty = (P, p) => P.A * Math.pow(p, -P.e);

export default {
  id: 'price-elasticity',
  intro: 'Three curves over price: demand in blue, revenue in green and profit in gold. The white probe is a pricing manager testing prices against noisy sales until it settles near the profit peak.',
  params: [
    { key: 'e', label: 'Price elasticity of demand', min: 1.15, max: 4, step: 0.05, value: 2, dp: 2 },
    { key: 'c', label: 'Unit cost', min: 2, max: 20, step: 0.5, value: 8, unit: '$', dp: 1 },
    { key: 'A', label: 'Market size (scale)', min: 2000, max: 40000, step: 500, value: 12000, dp: 0 },
    { key: 'noise', label: 'Sales noise', min: 0, max: 30, step: 1, value: 10, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Typical', values: { e: 2, c: 8 }, desc: 'Elasticity 2: the best price is double the unit cost.' },
    { name: 'Loyal buyers', values: { e: 1.3, c: 8 }, desc: 'Inelastic demand supports a high markup.' },
    { name: 'Commodity', values: { e: 3.6, c: 8 }, desc: 'Price-sensitive buyers: the best markup is thin.' },
  ],
  metrics: [
    { key: 'price', label: 'Manager’s current price', unit: '$', dp: 2 },
    { key: 'opt', label: 'Optimal price c·e/(e−1)', unit: '$', dp: 2 },
    { key: 'markup', label: 'Optimal markup on cost', unit: '%', dp: 1 },
    { key: 'q', label: 'Units sold at current price', dp: 0 },
    { key: 'profit', label: 'Profit at current price', unit: '$', dp: 0 },
    { key: 'gap', label: 'Profit left on the table', unit: '%', dp: 2 },
  ],
  chart: { key: 'price', label: 'Price tested by the manager' },
  camera: { pos: [6, 8, 18], target: [7, 3, 0] },
  notes: [
    ['Elasticity', 'Elasticity e is the % fall in quantity for a 1% price rise. With constant elasticity, Q = A × p^(−e).'],
    ['The best price', 'Profit = (p − c) × Q. Setting its slope to zero gives p* = c × e/(e − 1), the Lerner rule: markup over price = 1/e.'],
    ['The manager', 'Every half second the manager tries a price a little above and below its current one, reads noisy profit, and moves toward the better side with a shrinking step.'],
  ],
  setup(ctx) {
    dCurve = ctx.line([], '#8fb4ff'); rCurve = ctx.line([], '#7cf0c5'); pCurve = ctx.line([], '#ffd166');
    probe = ctx.ball(0.3, '#ffffff'); star = ctx.ball(0.18, '#ffd166');
    ['Demand', 'Revenue', 'Profit', ''].forEach((t, i) => lbls.push(ctx.label(t, ['#8fb4ff', '#7cf0c5', '#ffd166', '#ffffff'][i], 0.45)));
    ctx.floor(24, 24);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(2); test = { p: 40, step: 6 }; guesses = 0; },
  rebuild() {},
  update(ctx, dt) {
    const P = ctx.P, opt = P.c * P.e / (P.e - 1), prof = p => (p - P.c) * qty(P, p);
    const pmax = prof(Math.min(opt, PMAX)), rmax = Math.max(...[...Array(60)].map((_, i) => (i + 1) * qty(P, i + 1)));
    const ky = 7 / Math.max(pmax, 1), kr = 7 / rmax, kq = 7 / qty(P, 1);
    const D = [], R = [], Pf = [];
    for (let i = 1; i <= 120; i++) { const p = i / 2; D.push([p * XS, qty(P, p) * kq, -3]); R.push([p * XS, p * qty(P, p) * kr, 0]); Pf.push([p * XS, Math.max(-1, prof(p) * ky), 3]); }
    ctx.setLine(dCurve, D); ctx.setLine(rCurve, R); ctx.setLine(pCurve, Pf);
    lbls[0].position.set(1.5, 7.5, -3); lbls[1].position.set(PMAX * XS - 2, R[R.length - 1][1] + 1, 0); lbls[2].position.set(Math.min(opt, PMAX) * XS, 8.2, 3);
    acc += dt;
    if (acc > 0.5) {
      acc = 0; guesses++;
      const n = () => 1 + P.noise / 100 * rand.normal();
      const up = prof(test.p + test.step) * n(), dn = prof(Math.max(P.c + 0.1, test.p - test.step)) * n();
      test.p = ctx.clamp(test.p + (up > dn ? 1 : -1) * test.step * 0.6, P.c + 0.1, PMAX);
      test.step = Math.max(0.15, test.step * 0.93);
      if (guesses % 40 === 0) test.step = 6;
    }
    probe.position.set(test.p * XS, Math.max(-1, prof(test.p) * ky) + 0.35, 3);
    star.position.set(Math.min(opt, PMAX) * XS, pmax * ky, 3);
    ctx.setLabel(lbls[3], '$' + test.p.toFixed(2)); lbls[3].position.copy(probe.position).add(new ctx.THREE.Vector3(0, 0.8, 0));
    const pc = prof(test.p);
    return { price: test.p, opt, markup: (opt / P.c - 1) * 100, q: qty(P, test.p), profit: pc, gap: (1 - pc / prof(opt)) * 100 };
  },
};
