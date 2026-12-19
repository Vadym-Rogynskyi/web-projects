// Time-series momentum. Daily returns = trend + noise, where the trend is an
// AR(1) process with persistence ρ. The rule holds +1 (long) if the last L
// days' return is positive, −1 (short) otherwise, paying a cost per switch.
const H = 400;
let px, eq, bh, lbl, rand, s, acc = 0;

export default {
  id: 'momentum-run',
  intro: 'A market price (white), buy-and-hold (blue) and a trend-following rule (green) that goes long after rises and short after falls. When trends persist the rule shines; when they do not, trading costs eat it.',
  params: [
    { key: 'rho', label: 'Trend persistence ρ', min: 0, max: 0.995, step: 0.005, value: 0.98, dp: 3 },
    { key: 'str', label: 'Trend strength', min: 0, max: 3, step: 0.05, value: 1, dp: 2 },
    { key: 'L', label: 'Look-back (days)', min: 5, max: 120, step: 1, value: 40, dp: 0 },
    { key: 'cost', label: 'Cost per switch', min: 0, max: 50, step: 1, value: 10, unit: 'bp', dp: 0 },
  ],
  scenarios: [
    { name: 'Trending', values: { rho: 0.985, str: 1.2, L: 40 }, desc: 'Persistent trends: the rule catches long moves both ways.' },
    { name: 'Random walk', values: { rho: 0, str: 0, L: 40 }, desc: 'No trends at all: the rule only pays costs.' },
    { name: 'Too fast', values: { rho: 0.985, str: 1.2, L: 6 }, desc: 'A short look-back reacts to noise and switches constantly.' },
  ],
  metrics: [
    { key: 'strat', label: 'Strategy return', unit: '%', dp: 1 },
    { key: 'hold', label: 'Buy-and-hold return', unit: '%', dp: 1 },
    { key: 'ss', label: 'Strategy Sharpe (annual)', dp: 2 },
    { key: 'hs', label: 'Buy-and-hold Sharpe', dp: 2 },
    { key: 'trades', label: 'Switches', dp: 0 },
    { key: 'pos', label: 'Position now' },
  ],
  chart: { key: 'strat', label: 'Cumulative strategy return' },
  clock: 'days',
  camera: { pos: [0, 4, 18], target: [0, 2, 0] },
  notes: [
    ['The market', 'Each day the return is a hidden trend plus noise (1% daily). The trend follows trend × ρ + shock, so high ρ means trends last many weeks.'],
    ['The rule', 'Look back L days: if the price is up, go long; if down, go short. Every change of position costs the chosen number of basis points.'],
    ['Reading the result', 'Sharpe ratio = mean daily return ÷ its standard deviation × √252. Trend following tends to do best in long, one-directional markets and suffers in choppy ones.'],
  ],
  fine: 'Simulated prices; not a trading recommendation.',
  setup(ctx) { px = ctx.line([], '#ffffff'); bh = ctx.line([], '#8fb4ff'); eq = ctx.line([], '#7cf0c5'); lbl = ctx.label('', '#7cf0c5', 0.5); ctx.floor(30, 30, -3); },
  rebuild(ctx) { rand = ctx.rng(107); s = { p: [100], e: [1], b: [1], trend: 0, pos: 1, n: 0, rs: [], rb: [] }; for (let i = 0; i < H; i++) this.step(ctx); },
  step(ctx) {
    const P = ctx.P;
    s.trend = P.rho * s.trend + Math.sqrt(1 - P.rho * P.rho) * 0.0012 * P.str * rand.normal();
    const r = s.trend + 0.01 * rand.normal(), p0 = s.p.at(-1), p = p0 * Math.exp(r);
    const back = s.p[Math.max(0, s.p.length - 1 - Math.round(P.L))], want = p0 >= back ? 1 : -1;
    let rs = s.pos * r; if (want !== s.pos) { rs -= P.cost / 1e4; s.n++; s.pos = want; }
    s.p.push(p); s.e.push(s.e.at(-1) * Math.exp(rs)); s.b.push(s.b.at(-1) * Math.exp(r)); s.rs.push(rs); s.rb.push(r);
    for (const k of ['p', 'e', 'b']) if (s[k].length > H) s[k].shift(); if (s.rs.length > 1500) { s.rs.shift(); s.rb.shift(); }
  },
  update(ctx, dt) {
    acc += dt * 25; while (acc >= 1) { acc--; this.step(ctx); }
    const X = i => -10 + i / H * 20, e0 = s.e[0], b0 = s.b[0], p0 = s.p[0];
    ctx.setLine(px, s.p.map((v, i) => [X(i), 2 + Math.log(v / p0) * 8, -1]));
    ctx.setLine(bh, s.b.map((v, i) => [X(i), 2 + Math.log(v / b0) * 8, 0]));
    ctx.setLine(eq, s.e.map((v, i) => [X(i), 2 + Math.log(v / e0) * 8, 1]));
    lbl.position.set(10.8, 2 + Math.log(s.e.at(-1) / e0) * 8, 1); ctx.setLabel(lbl, 'rule');
    const sh = a => { const m = a.reduce((x, y) => x + y, 0) / a.length, v = a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length; return m / Math.sqrt(v) * Math.sqrt(252); };
    return { strat: (s.e.at(-1) / e0 - 1) * 100, hold: (s.b.at(-1) / b0 - 1) * 100, ss: sh(s.rs), hs: sh(s.rb), trades: s.n, pos: s.pos > 0 ? 'Long' : 'Short' };
  },
};
