// A dealer quoting around a random-walk mid price. Order arrivals on each
// side follow intensity λ = A·e^(−k·δ), where δ is the distance from mid
// (Avellaneda–Stoikov style). Quotes skew against inventory.
const HIST = 160;
let mid, bidL, askL, fills, inv, pnl, lbls = [], rand, s, acc = 0;

export default {
  id: 'market-maker',
  intro: 'The white line is the fair price. The dealer posts a bid below and an ask above. Buyers and sellers hit the quotes at random; the tower is the dealer’s inventory and the dealer skews quotes to push it back to zero.',
  params: [
    { key: 'half', label: 'Half-spread quoted', min: 0.01, max: 0.5, step: 0.01, value: 0.1, unit: '$', dp: 2 },
    { key: 'skew', label: 'Inventory skew per unit', min: 0, max: 0.05, step: 0.001, value: 0.01, unit: '$', dp: 3 },
    { key: 'vol', label: 'Price volatility per second', min: 0.01, max: 0.4, step: 0.01, value: 0.08, unit: '$', dp: 2 },
    { key: 'flow', label: 'Order flow (orders per second)', min: 1, max: 20, step: 0.5, value: 6, dp: 1 },
    { key: 'k', label: 'Order sensitivity to price', min: 2, max: 30, step: 0.5, value: 10, dp: 1 },
  ],
  scenarios: [
    { name: 'Balanced', values: { half: 0.1, skew: 0.01, vol: 0.06 }, desc: 'Moderate spread and skew keep inventory near zero.' },
    { name: 'No skew', values: { half: 0.1, skew: 0, vol: 0.12 }, desc: 'Without skewing, inventory wanders and price moves hit P&L.' },
    { name: 'Volatile', values: { half: 0.25, skew: 0.02, vol: 0.3 }, desc: 'In a fast market the dealer widens out and leans harder on inventory.' },
  ],
  metrics: [
    { key: 'pnl', label: 'Mark-to-market P&L', unit: '$', dp: 2 },
    { key: 'inv', label: 'Inventory (units)', dp: 0 },
    { key: 'fills', label: 'Trades filled', dp: 0 },
    { key: 'edge', label: 'Spread captured', unit: '$', dp: 2 },
    { key: 'maxinv', label: 'Largest position', dp: 0 },
    { key: 'mid', label: 'Fair price', unit: '$', dp: 2 },
  ],
  chart: { key: 'pnl', label: 'Dealer P&L' },
  camera: { pos: [4, 6, 18], target: [3, 2, 0] },
  notes: [
    ['Quotes', 'Bid = mid − half-spread − skew × inventory. Ask = mid + half-spread − skew × inventory. Long inventory lowers both quotes so the dealer sells more and buys less.'],
    ['Order arrivals', 'Each side is hit with intensity flow × e^(−k × distance from mid). Wider quotes earn more per trade but trade less.'],
    ['P&L', 'Cash from trades plus inventory valued at mid. Spread captured is the sum of distances from mid on every fill: the dealer’s gross edge before price moves.'],
  ],
  setup(ctx) {
    mid = ctx.line([], '#ffffff'); bidL = ctx.line([], '#7cf0c5'); askL = ctx.line([], '#ff8fb1');
    fills = ctx.points(400, 0.25); inv = ctx.box(1, 1, 1, '#ffd166'); pnl = ctx.box(1, 1, 1, '#8fb4ff');
    for (let i = 0; i < 3; i++) lbls.push(ctx.label('', '#e9edf5', 0.45));
    ctx.floor(30, 30);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(8); s = { mid: 100, inv: 0, cash: 0, n: 0, edge: 0, maxinv: 0, h: [[0, 100, 99.9, 100.1]], f: [], t: 0 }; acc = 0; },
  rebuild() {},
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    while (acc > 0.05) {
      acc -= 0.05; s.t += 0.05;
      s.mid += P.vol * Math.sqrt(0.05) * rand.normal();
      const bid = s.mid - P.half - P.skew * s.inv, ask = s.mid + P.half - P.skew * s.inv;
      const lb = P.flow * Math.exp(-P.k * (s.mid - bid)) * 0.05, la = P.flow * Math.exp(-P.k * (ask - s.mid)) * 0.05;
      if (rand() < lb) { s.inv++; s.cash -= bid; s.n++; s.edge += s.mid - bid; s.f.push([s.t, bid, 0]); }
      if (rand() < la) { s.inv--; s.cash += ask; s.n++; s.edge += ask - s.mid; s.f.push([s.t, ask, 1]); }
      s.maxinv = Math.max(s.maxinv, Math.abs(s.inv));
      s.h.push([s.t, s.mid, bid, ask]); if (s.h.length > HIST) s.h.shift();
      if (s.f.length > 400) s.f.shift();
    }
    const t0 = s.h[0][0], kx = 16 / (HIST * 0.05), m0 = s.mid, ky = 6;
    const X = t => (t - t0) * kx - 8, Y = p => 3 + (p - m0) * ky;
    ctx.setLine(mid, s.h.map(h => [X(h[0]), Y(h[1]), 0])); ctx.setLine(bidL, s.h.map(h => [X(h[0]), Y(h[2]), 0])); ctx.setLine(askL, s.h.map(h => [X(h[0]), Y(h[3]), 0]));
    for (let i = 0; i < 400; i++) { const f = s.f[i]; if (f && f[0] >= t0) ctx.setPoint(fills, i, X(f[0]), Y(f[1]), 0.2, f[2] ? '#ff8fb1' : '#7cf0c5'); else ctx.setPoint(fills, i, 0, -50, 0); }
    const ih = Math.abs(s.inv) * 0.15 + 0.02; inv.scale.y = ih; inv.position.set(10.5, s.inv >= 0 ? ih / 2 : -ih / 2 + 0.01, 0);
    const P_ = s.cash + s.inv * s.mid, ph = Math.abs(P_) * 0.6 + 0.02; pnl.scale.y = ph; pnl.position.set(12.5, P_ >= 0 ? ph / 2 : -ph / 2, 0); pnl.material.color.set(P_ >= 0 ? '#8fb4ff' : '#ff5a6e');
    ctx.setLabel(lbls[0], 'Inventory ' + s.inv); lbls[0].position.set(10.5, Math.max(ih, 0) + 0.8, 0);
    ctx.setLabel(lbls[1], 'P&L ' + ctx.fmt(P_, 2, '$')); lbls[1].position.set(12.8, Math.max(ph, 0) + 1.6, 0);
    ctx.setLabel(lbls[2], 'Bid ' + (s.h.at(-1)[2]).toFixed(2) + '  ·  Ask ' + (s.h.at(-1)[3]).toFixed(2)); lbls[2].position.set(0, 7, 0);
    return { pnl: P_, inv: s.inv, fills: s.n, edge: s.edge, maxinv: s.maxinv, mid: s.mid };
  },
};
