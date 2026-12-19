// Beer-game style supply chain: shop → wholesaler → distributor → factory.
// Each stage forecasts demand by exponential smoothing and orders up to
// toward forecast × (lead time + 1) + safety stock, closing 40% of the gap each week. Orders and shipments each take
// the lead time to arrive. Order swings grow at every step upstream.
const NS = 4, NAMES = ['Shop', 'Wholesaler', 'Distributor', 'Factory'], HIST = 120;
let towers = [], ribbons = [], lbls = [], rand, st, acc = 0;

export default {
  id: 'bullwhip',
  intro: 'Customer demand barely wobbles, but each company up the chain over-reacts to the orders it sees. The ribbons are weekly orders at each stage; the further from the shop, the wilder they swing.',
  params: [
    { key: 'L', label: 'Lead time (weeks)', min: 1, max: 6, step: 1, value: 2, dp: 0 },
    { key: 'alpha', label: 'Forecast smoothing α', min: 0.05, max: 0.9, step: 0.01, value: 0.4, dp: 2 },
    { key: 'noise', label: 'Customer demand noise', min: 0, max: 30, step: 1, value: 10, unit: '%', dp: 0 },
    { key: 'shock', label: 'Demand step size', min: 0, max: 50, step: 1, value: 20, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Typical', values: { L: 2, alpha: 0.4, noise: 10, shock: 20 }, desc: 'A 20% jump in demand ripples upstream as a much bigger surge and crash.' },
    { name: 'Long lead time', values: { L: 5, alpha: 0.4, noise: 10, shock: 20 }, desc: 'Longer delays force bigger safety buffers and wilder orders.' },
    { name: 'Calm forecasting', values: { L: 2, alpha: 0.1, noise: 10, shock: 20 }, desc: 'Smoothing forecasts more heavily damps the whip.' },
  ],
  metrics: [
    { key: 'r1', label: 'Shop order swing ÷ demand swing', unit: '×', dp: 2 },
    { key: 'r2', label: 'Wholesaler', unit: '×', dp: 2 },
    { key: 'r3', label: 'Distributor', unit: '×', dp: 2 },
    { key: 'r4', label: 'Factory', unit: '×', dp: 2 },
    { key: 'backlog', label: 'Shop backlog now', dp: 0 },
    { key: 'week', label: 'Week', dp: 0 },
  ],
  chart: { key: 'r4', label: 'Factory order variability vs demand' },
  clock: 'wks',
  camera: { pos: [9, 9, 15], target: [0, 2, 0] },
  notes: [
    ['Policy', 'Each stage forecasts F ← αD + (1 − α)F from the orders it receives, then orders the forecast plus 40% of the gap between its target stock, F × (L + 1) plus one week of safety, and its inventory position (on hand + on order − backlog). Real managers correct gaps gradually like this.'],
    ['Why it amplifies', 'A rise in demand raises the forecast and the target at the same time, so each stage orders the increase plus extra to refill its buffer. The next stage sees an even bigger jump.'],
    ['Measure', 'The bullwhip ratio is the standard deviation of a stage’s orders divided by the standard deviation of customer demand, over the last 60 weeks.'],
  ],
  setup(ctx) {
    for (let i = 0; i < NS; i++) {
      const x = -6 + i * 4; const b = ctx.building(1.6, 1 + i * 0.4, 1.6, ctx.scene, i + 11); b.position.set(x, (1 + i * 0.4) / 2, -4);
      towers.push(ctx.box(1, 1, 1, ctx.ramp(i / 3))); ribbons.push(ctx.line([], ctx.ramp(0.2 + i * 0.25)));
      const l = ctx.label(NAMES[i], '#e9edf5', 0.5); l.position.set(x, 3.6 + i * 0.4, -4); lbls.push(l);
    }
    ctx.floor(30, 30);
  },
  rebuild(ctx) {
    rand = ctx.rng(109);
    st = { w: 0, inv: Array(NS).fill(24), back: Array(NS).fill(0), F: Array(NS).fill(10), pipeIn: Array.from({ length: NS }, () => []), ordH: Array.from({ length: NS }, () => []), dem: [] };
  },
  step(ctx) {
    const P = ctx.P, L = Math.round(P.L); st.w++;
    let incoming = 10 * (st.w > 20 ? 1 + P.shock / 100 : 1) * (1 + P.noise / 100 * rand.normal());
    incoming = Math.max(0, incoming); st.dem.push(incoming);
    for (let i = 0; i < NS; i++) {
      const arrived = st.pipeIn[i].length >= L ? st.pipeIn[i].shift() : 10; st.inv[i] += arrived;
      const need = incoming + st.back[i], ship = Math.min(st.inv[i], need); st.inv[i] -= ship; st.back[i] = need - ship;
      st.F[i] = P.alpha * incoming + (1 - P.alpha) * st.F[i];
      const pos = st.inv[i] - st.back[i] + st.pipeIn[i].reduce((a, b) => a + b, 0), target = st.F[i] * (L + 1) + st.F[i];
      const order = Math.max(0, st.F[i] + 0.4 * (target - pos));
      st.pipeIn[i].push(order); // supplier delivers in full after L weeks (simplified)
      st.ordH[i].push(order); if (st.ordH[i].length > HIST) st.ordH[i].shift();
      incoming = order;
    }
    if (st.dem.length > HIST) st.dem.shift();
  },
  update(ctx, dt) {
    acc += dt * 3; while (acc >= 1) { acc--; this.step(ctx); }
    const sd = a => { const b = a.slice(-60), m = b.reduce((x, y) => x + y, 0) / b.length; return Math.sqrt(b.reduce((x, y) => x + (y - m) ** 2, 0) / b.length); };
    const ds = sd(st.dem) || 1, r = st.ordH.map(o => sd(o) / ds);
    for (let i = 0; i < NS; i++) {
      const x = -6 + i * 4, h = Math.max(0.05, st.inv[i] / 15); towers[i].scale.y = h; towers[i].position.set(x, h / 2, 0);
      ctx.setLine(ribbons[i], st.ordH[i].map((o, k) => [x - 1.5 + k / HIST * 3, Math.min(9, o / 8), 2 + 0]));
      ribbons[i].position.z = 0;
    }
    return { r1: r[0], r2: r[1], r3: r[2], r4: r[3], backlog: st.back[0], week: st.w };
  },
};
