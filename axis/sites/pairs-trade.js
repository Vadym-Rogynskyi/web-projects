// Two prices tied by a mean-reverting spread (Ornstein–Uhlenbeck).
// X follows a random walk; Y = X + spread. The strategy trades the z-score
// of the spread: short above +entry, long below −entry, exit inside ±exit.
const HIST = 200;
let xL, yL, sL, bands = [], pos, lbls = [], rand, s, acc = 0;

export default {
  id: 'pairs-trade',
  intro: 'Two stocks that usually move together (top). Below, the gap between them with entry bands. When the gap stretches past a band the strategy bets it will close; gold marks an open trade.',
  params: [
    { key: 'theta', label: 'Mean-reversion speed θ', min: 0, max: 3, step: 0.05, value: 1.2, dp: 2 },
    { key: 'sig', label: 'Spread volatility', min: 0.2, max: 3, step: 0.05, value: 1, dp: 2 },
    { key: 'entry', label: 'Entry z-score', min: 0.5, max: 3, step: 0.05, value: 1.5, dp: 2 },
    { key: 'exit', label: 'Exit z-score', min: 0, max: 1, step: 0.05, value: 0.2, dp: 2 },
    { key: 'cost', label: 'Cost per round trip', min: 0, max: 0.5, step: 0.01, value: 0.05, unit: '$', dp: 2 },
  ],
  scenarios: [
    { name: 'Tight pair', values: { theta: 1.5, sig: 1 }, desc: 'A strong pull back to the mean: most trades close at a profit.' },
    { name: 'Slow pair', values: { theta: 0.3, sig: 1 }, desc: 'The gap takes a long time to close and trades sit open.' },
    { name: 'Broken pair', values: { theta: 0.02, sig: 1.3 }, desc: 'The relationship breaks down: the spread wanders and losses run.' },
  ],
  metrics: [
    { key: 'z', label: 'Spread z-score', dp: 2 },
    { key: 'pos', label: 'Position' },
    { key: 'pnl', label: 'Total P&L', unit: '$', dp: 2 },
    { key: 'trades', label: 'Closed trades', dp: 0 },
    { key: 'win', label: 'Winning trades', unit: '%', dp: 1 },
    { key: 'hl', label: 'Half-life of a gap', dp: 2 },
  ],
  chart: { key: 'pnl', label: 'Strategy P&L' },
  camera: { pos: [2, 6, 19], target: [0, 1.5, 0] },
  notes: [
    ['The spread', 'ds = −θ × s × dt + σ × dW. The spread is pulled toward zero at speed θ. Its long-run standard deviation is σ/√(2θ), used to turn the spread into a z-score.'],
    ['The rule', 'If z > entry, short the spread (sell Y, buy X). If z < −entry, go long. Close when |z| < exit. Each round trip pays the cost.'],
    ['Half-life', 'ln 2 / θ is the time for a gap to halve on average. When θ falls to near zero the pair is no longer cointegrated and the rule loses money.'],
  ],
  setup(ctx) {
    xL = ctx.line([], '#8fb4ff'); yL = ctx.line([], '#7cf0c5'); sL = ctx.line([], '#ffffff');
    for (let i = 0; i < 5; i++) bands.push(ctx.line([], i === 2 ? '#3a4864' : i % 4 === 0 ? '#ff8c5a' : '#6b7690'));
    pos = ctx.box(0.5, 0.5, 0.5, '#ffd166');
    for (let i = 0; i < 3; i++) lbls.push(ctx.label(['Stock X', 'Stock Y', 'Spread z'][i], ['#8fb4ff', '#7cf0c5', '#ffffff'][i], 0.45));
    ctx.floor(30, 30, -5);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(12); s = { x: 50, sp: 0, pos: 0, entryS: 0, pnl: 0, n: 0, w: 0, h: [[50, 53, 0, 0]] }; acc = 0; },
  rebuild() {},
  update(ctx, dt) {
    const P = ctx.P, dtk = 0.02; acc += dt;
    const sd = P.sig / Math.sqrt(2 * Math.max(P.theta, 0.02));
    while (acc > 0.05) {
      acc -= 0.05;
      s.x += 0.6 * Math.sqrt(dtk) * rand.normal() * 3;
      s.sp += -P.theta * s.sp * dtk + P.sig * Math.sqrt(dtk) * rand.normal();
      const z = s.sp / sd;
      if (!s.pos && z > P.entry) { s.pos = -1; s.entryS = s.sp; }
      else if (!s.pos && z < -P.entry) { s.pos = 1; s.entryS = s.sp; }
      else if (s.pos && Math.abs(z) < P.exit) { const g = s.pos * (s.sp - s.entryS) - P.cost; s.pnl += g; s.n++; if (g > 0) s.w++; s.pos = 0; }
      s.h.push([s.x, s.x + s.sp + 3, z, s.pos]); if (s.h.length > HIST) s.h.shift();
    }
    const kx = 16 / HIST, xm = s.h.at(-1)[0];
    ctx.setLine(xL, s.h.map((h, i) => [-8 + i * kx, 4 + (h[0] - xm) * 0.6, 0]));
    ctx.setLine(yL, s.h.map((h, i) => [-8 + i * kx, 4 + (h[1] - xm) * 0.6, 0]));
    ctx.setLine(sL, s.h.map((h, i) => [-8 + i * kx, -1.5 + ctx.clamp(h[2], -4, 4) * 0.8, 0]));
    [P.entry, P.exit, 0, -P.exit, -P.entry].forEach((z, i) => ctx.setLine(bands[i], [[-8, -1.5 + z * 0.8, 0], [8, -1.5 + z * 0.8, 0]]));
    const last = s.h.at(-1), unreal = s.pos ? s.pos * (s.sp - s.entryS) : 0;
    pos.visible = !!s.pos; pos.position.set(8.6, -1.5 + ctx.clamp(last[2], -4, 4) * 0.8, 0); pos.rotation.y += dt * 2;
    lbls[0].position.set(-9.5, 4 + (s.h[0][0] - xm) * 0.6, 0); lbls[1].position.set(-9.5, 4 + (s.h[0][1] - xm) * 0.6, 0); lbls[2].position.set(-9.5, -1.5, 0);
    return { z: last[2], pos: s.pos > 0 ? 'Long spread' : s.pos < 0 ? 'Short spread' : 'Flat', pnl: s.pnl + unreal, trades: s.n, win: s.n ? s.w / s.n * 100 : 0, hl: P.theta > 0.01 ? Math.log(2) / P.theta : Infinity };
  },
};
