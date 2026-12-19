// Lump sum vs dollar-cost averaging. Each market is monthly geometric
// Brownian motion with drift μ and volatility σ. Lump sum invests $12,000 at
// month 0; DCA invests equal parts at the start of each month for n months.
// Both are valued at the end of month n.
const NPT = 800, CASH = 12000;
let pts, diag, lbl, rand, res, acc = 0;

export default {
  id: 'dca-race',
  intro: 'Hundreds of possible years in the market. Each dot is one: across is the lump-sum result, up is dollar-cost averaging. Dots below the glass plane are markets where investing everything at once won.',
  params: [
    { key: 'mu', label: 'Expected annual return', min: -10, max: 20, step: 0.5, value: 8, unit: '%', dp: 1 },
    { key: 'sig', label: 'Annual volatility', min: 5, max: 50, step: 1, value: 16, unit: '%', dp: 0 },
    { key: 'n', label: 'Months to spread the money over', min: 2, max: 24, step: 1, value: 12, dp: 0 },
  ],
  scenarios: [
    { name: 'Stock market', values: { mu: 8, sig: 16, n: 12 }, desc: 'Positive expected returns: lump sum wins about two times in three.' },
    { name: 'Bear market', values: { mu: -8, sig: 25, n: 12 }, desc: 'If prices tend to fall, waiting helps: DCA wins most of the time.' },
    { name: 'Crypto-like', values: { mu: 15, sig: 60, n: 12 }, desc: 'Huge volatility: DCA narrows the spread of outcomes at a cost in average return.' },
  ],
  metrics: [
    { key: 'win', label: 'Lump sum wins', unit: '%', dp: 1 },
    { key: 'ls', label: 'Average lump-sum value', unit: '$', dp: 0 },
    { key: 'dca', label: 'Average DCA value', unit: '$', dp: 0 },
    { key: 'lsw', label: 'Worst 5% lump sum', unit: '$', dp: 0 },
    { key: 'dcaw', label: 'Worst 5% DCA', unit: '$', dp: 0 },
    { key: 'n', label: 'Markets simulated', dp: 0 },
  ],
  chart: { key: 'win', label: 'Share of markets where lump sum wins' },
  camera: { pos: [4, 3, 19], target: [0, 0, 0] },
  notes: [
    ['Why lump sum usually wins', 'When the expected return is positive, money invested earlier has more time to grow. DCA keeps part of the cash out of the market for months.'],
    ['Why DCA can still appeal', 'DCA lowers the worst outcomes, because a crash right after investing hurts less. It trades expected return for comfort.'],
    ['Simulation', 'Monthly log-returns are normal with mean μ/12 − σ²/24 and spread σ/√12. A new market is drawn about 60 times a second and the last 800 are shown.'],
  ],
  fine: 'Simulated markets; past or simulated results do not predict real returns. Not financial advice.',
  setup(ctx) {
    pts = ctx.points(NPT, 0.24);
    const g = new ctx.THREE.PlaneGeometry(14, 14); diag = ctx.mesh(g, '#ffffff', { transparent: true, opacity: 0.12, side: ctx.THREE.DoubleSide, depthWrite: false });
    diag.rotation.set(Math.PI / 2, 0, Math.PI / 4, 'ZYX');
    lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 6, 0);
    const a = [ctx.label('lump sum →', '#7cf0c5', 0.45), ctx.label('DCA ↑', '#8fb4ff', 0.45)]; a[0].position.set(6, -7.5, 0); a[1].position.set(-7.5, 6, 0);
  },
  rebuild(ctx) { rand = ctx.rng(103); res = []; },
  update(ctx, dt) {
    const P = ctx.P, n = Math.round(P.n), m = P.mu / 100 / 12 - (P.sig / 100) ** 2 / 24, s = P.sig / 100 / Math.sqrt(12);
    acc += dt * 60;
    while (acc >= 1) { acc--;
      let price = 1, units = 0; const part = CASH / n;
      const lsUnits = CASH; for (let k = 0; k < n; k++) { units += part / price; price *= Math.exp(m + s * rand.normal()); }
      res.push([lsUnits * price, units * price]); if (res.length > 4000) res.shift();
    }
    const sc = v => (v / CASH - 1) * 20;
    for (let i = 0; i < NPT; i++) { const r = res[res.length - 1 - i]; if (!r) { ctx.setPoint(pts, i, 0, -50, 0); continue; } const x = ctx.clamp(sc(r[0]), -7, 7), y = ctx.clamp(sc(r[1]), -7, 7); ctx.setPoint(pts, i, x, y, ((i * 37) % 100 / 100 - 0.5) * 6, r[0] > r[1] ? '#7cf0c5' : '#8fb4ff'); }
    const N = res.length || 1, win = res.filter(r => r[0] > r[1]).length / N * 100;
    const q = k => { const s2 = res.map(r => r[k]).sort((a, b) => a - b); return s2[Math.floor(0.05 * s2.length)] || 0; };
    ctx.setLabel(lbl, `Lump sum wins ${win.toFixed(0)}% of markets`);
    return { win, ls: res.reduce((a, r) => a + r[0], 0) / N, dca: res.reduce((a, r) => a + r[1], 0) / N, lsw: q(0), dcaw: q(1), n: res.length };
  },
};
