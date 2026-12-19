// Economic order quantity with a reorder point. Daily demand is random
// (normal), orders of size Q arrive after a lead time, and the reorder point
// covers expected lead-time demand plus safety stock z·σ·√L.
const DAYS = 120;
let ribbon, rop, eoqL, stack, truck, lbl, rand, sim, acc = 0;
const zOf = s => { const p = s / 100; const t = Math.sqrt(-2 * Math.log(1 - p)); return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3); };

function plan(P) {
  const D = P.d * 365, Q = Math.sqrt(2 * D * P.S / P.H), ss = zOf(P.svc) * P.sd * Math.sqrt(P.L), R = P.d * P.L + ss;
  return { D, Q, ss, R, cost: D / Q * P.S + (Q / 2 + ss) * P.H };
}

export default {
  id: 'eoq-sawtooth',
  intro: 'The ribbon is inventory over the last 120 days. Stock falls with daily sales, an order goes out at the reorder line, and a truck of exactly the economic order quantity arrives after the lead time.',
  params: [
    { key: 'd', label: 'Average daily demand (units)', min: 5, max: 80, step: 1, value: 30, dp: 0 },
    { key: 'sd', label: 'Demand variability (σ per day)', min: 0, max: 25, step: 0.5, value: 8, dp: 1 },
    { key: 'S', label: 'Cost per order', min: 20, max: 500, step: 5, value: 150, unit: '$', dp: 0 },
    { key: 'H', label: 'Holding cost per unit per year', min: 0.5, max: 20, step: 0.5, value: 4, unit: '$', dp: 1 },
    { key: 'L', label: 'Lead time (days)', min: 1, max: 20, step: 1, value: 6, dp: 0 },
    { key: 'svc', label: 'Target service level', min: 80, max: 99.9, step: 0.1, value: 95, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'Steady', values: { sd: 4, L: 5, svc: 95 }, desc: 'Predictable demand needs little safety stock.' },
    { name: 'Volatile', values: { sd: 18, L: 10, svc: 95 }, desc: 'Noisy demand and a long lead time push the reorder point up.' },
    { name: 'Lean', values: { sd: 18, L: 10, svc: 82 }, desc: 'A lower service target saves holding cost but stockouts appear.' },
  ],
  metrics: [
    { key: 'Q', label: 'Economic order quantity', dp: 0 },
    { key: 'R', label: 'Reorder point', dp: 0 },
    { key: 'ss', label: 'Safety stock', dp: 0 },
    { key: 'orders', label: 'Orders per year', dp: 1 },
    { key: 'cost', label: 'Annual order + holding cost', unit: '$', dp: 0 },
    { key: 'fill', label: 'Days in stock (simulated)', unit: '%', dp: 1 },
  ],
  chart: { key: 'inv', label: 'Units on hand' },
  clock: 'days',
  camera: { pos: [5, 10, 25], target: [3, 3, 1] },
  notes: [
    ['EOQ', 'Q* = √(2DS/H). Ordering more often costs more in order fees; ordering more at once costs more to hold. Q* balances the two, and total cost is flat near it.'],
    ['Reorder point', 'R = daily demand × lead time + safety stock. Safety stock = z × σ × √L, where z comes from the service level (1.645 for 95%).'],
    ['The simulation', 'Each day demand is drawn from a normal distribution. When stock on hand plus stock on order falls to R, an order of Q is placed and arrives L days later.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    ribbon = ctx.line([], ctx.acc); rop = ctx.line([], '#ff8c5a'); eoqL = ctx.label('Reorder point', '#ff8c5a', 0.45);
    stack = ctx.box(2, 1, 2, '#3a4864'); truck = ctx.car('#ffd166'); truck.scale.setScalar(0.5); lbl = ctx.label('', '#e9edf5', 0.5);
    ctx.floor(30, 30);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(9); sim = { inv: 300, hist: [], pipe: [], day: 0, inStock: 0 }; acc = 0; },
  rebuild(ctx) { this._p = plan(ctx.P); },
  update(ctx, dt) {
    const P = ctx.P, p = this._p; acc += dt * 8;
    while (acc >= 1) {
      acc--; sim.day++;
      sim.pipe = sim.pipe.filter(o => { if (o.due <= sim.day) { sim.inv += o.q; return false; } return true; });
      const dem = Math.max(0, P.d + P.sd * rand.normal());
      if (sim.inv >= dem) sim.inStock++;
      sim.inv = Math.max(0, sim.inv - dem);
      const pos = sim.inv + sim.pipe.reduce((a, o) => a + o.q, 0);
      if (pos <= p.R) sim.pipe.push({ q: p.Q, due: sim.day + Math.round(P.L) });
      sim.hist.push(sim.inv); if (sim.hist.length > DAYS) sim.hist.shift();
    }
    const top = Math.max(p.Q + p.R, 1), ky = 8 / top, kx = 16 / DAYS;
    ctx.setLine(ribbon, sim.hist.map((v, i) => [-8 + i * kx, v * ky, 0]));
    ctx.setLine(rop, [[-8, p.R * ky, 0], [8, p.R * ky, 0]]); eoqL.position.set(9.6, p.R * ky, 0);
    const h = Math.max(0.05, sim.inv * ky); stack.scale.y = h; stack.position.set(11, h / 2, 3);
    const o = sim.pipe[0]; truck.visible = !!o;
    if (o) { const k = 1 - (o.due - sim.day - acc) / P.L; truck.position.set(11 + (1 - k) * 10, 0, 6); truck.rotation.y = Math.PI; }
    ctx.setLabel(lbl, Math.round(sim.inv) + ' on hand'); lbl.position.set(11, h + 0.8, 3);
    return { Q: p.Q, R: p.R, ss: p.ss, orders: p.D / p.Q, cost: p.cost, fill: sim.inStock / Math.max(1, sim.day) * 100, inv: sim.inv };
  },
};
