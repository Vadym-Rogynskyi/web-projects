// A reserve-backed stablecoin. Each step random sell/buy pressure pushes the
// market price. When price < $1, arbitrageurs buy coins and redeem them for $1
// of reserves (minus a fee); when > $1 they mint and sell. If reserves run
// out, redemptions stop and the price can fall freely (a depeg).
const H = 300;
let line, peg, tank, tankW, supplyB, lbl, rand, st, acc = 0;

export default {
  id: 'stablecoin-peg',
  intro: 'The white line is the market price of a coin meant to be worth $1. Arbitrage pulls it back whenever it drifts, paid for out of the reserve tank. Back the coin with too little and a big wave of selling drains the tank and breaks the peg.',
  params: [
    { key: 'res', label: 'Reserves backing each coin', min: 10, max: 120, step: 1, value: 100, unit: '%', dp: 0 },
    { key: 'shock', label: 'Selling pressure in a panic', min: 0, max: 15, step: 0.5, value: 4, unit: '%', dp: 1 },
    { key: 'arb', label: 'Arbitrage speed', min: 0.05, max: 1, step: 0.01, value: 0.4, dp: 2 },
    { key: 'fee', label: 'Redemption fee', min: 0, max: 100, step: 1, value: 10, unit: 'bp', dp: 0 },
  ],
  scenarios: [
    { name: 'Fully backed', values: { res: 100, shock: 6, arb: 0.4 }, desc: 'Every coin is redeemable for $1: panics are absorbed and the peg holds.' },
    { name: 'Thin reserves', values: { res: 25, shock: 6, arb: 0.4 }, desc: 'Only 25% backing: a run drains reserves and the price breaks below $1.' },
    { name: 'Slow arbitrage', values: { res: 100, shock: 6, arb: 0.08 }, desc: 'Fully backed but slow to redeem: the price wobbles further before recovering.' },
  ],
  metrics: [
    { key: 'price', label: 'Market price', unit: '$', dp: 4 },
    { key: 'dev', label: 'Deviation from peg', unit: 'bp', dp: 0 },
    { key: 'resv', label: 'Reserves left', unit: '%', dp: 1 },
    { key: 'supply', label: 'Coins outstanding (millions)', dp: 1 },
    { key: 'red', label: 'Redeemed this run (millions)', dp: 1 },
    { key: 'status', label: 'Status' },
  ],
  chart: { key: 'price', label: 'Market price' },
  clock: 'hrs',
  camera: { pos: [4, 5, 23], target: [3, 2.5, 0] },
  notes: [
    ['Arbitrage', 'If the coin trades at $0.97, buying it and redeeming for $1 earns 3%. That buying lifts the price. Each step, arbitrageurs close the chosen share of the gap beyond the fee.'],
    ['Reserves', 'Redemptions are paid from reserves. With full backing the issuer can always pay. With partial backing, a long run empties the tank and redemptions stop.'],
    ['Panics', 'Every 25 hours of model time a panic adds heavy selling for several hours. The run restarts when reserves are gone or after 250 hours.'],
  ],
  fine: 'A simplified model; real stablecoins differ in reserve assets, redemption access and regulation.',
  setup(ctx) {
    line = ctx.line([], '#ffffff'); peg = ctx.line([[-8, 3, 0], [8, 3, 0]], '#7cf0c5', ctx.scene, { opacity: 0.6 });
    tank = ctx.mesh(new ctx.THREE.CylinderGeometry(1.2, 1.2, 5, 32, 1, true), '#8fb4ff', { transparent: true, opacity: 0.18, side: ctx.THREE.DoubleSide });
    tank.position.set(11, 2.5, 0); tankW = ctx.mesh(new ctx.THREE.CylinderGeometry(1.15, 1.15, 1, 32), '#ffd166'); supplyB = ctx.box(1, 1, 1, '#c9a2ff');
    lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 6.5, 0);
    const a = [ctx.label('$1 peg', '#7cf0c5', 0.45), ctx.label('reserves', '#ffd166', 0.45), ctx.label('supply', '#c9a2ff', 0.45)]; a[0].position.set(-9, 3, 0); a[1].position.set(11, 5.6, 0); a[2].position.set(14, 4.5, 0);
    ctx.floor(34, 34, -0.02);
  },
  rebuild(ctx) { rand = ctx.rng(127); st = { p: 1, S: 100, R: 100 * ctx.P.res / 100, red: 0, h: [], t: 0, broken: false }; },
  step(ctx) {
    const P = ctx.P; st.t++;
    const panic = (st.t % 25) < 6 && st.t > 10 ? P.shock / 100 : 0;
    st.p *= Math.exp(0.002 * rand.normal() - panic * (0.3 + 0.7 * rand()) * 0.3);
    const fee = P.fee / 1e4;
    if (st.p < 1 - fee && st.R > 0) { const gap = (1 - fee - st.p) * P.arb, amt = Math.min(st.R, st.S * gap * 2); st.R -= amt; st.S -= amt; st.red += amt; st.p += gap * Math.min(1, amt / (st.S * gap * 2 + 1e-9)); }
    else if (st.p > 1 + fee) { const gap = (st.p - 1 - fee) * P.arb; st.S += st.S * gap; st.R += st.S * gap; st.p -= gap; }
    if (st.R <= 0.01) st.broken = true;
    st.h.push(st.p); if (st.h.length > H) st.h.shift();
    if (st.t > 250 || (st.broken && st.p < 0.5)) this.rebuild(ctx);
  },
  update(ctx, dt) {
    acc += dt * 8; while (acc >= 1) { acc--; this.step(ctx); }
    ctx.setLine(line, st.h.map((p, i) => [-8 + i / H * 16, 3 + (p - 1) * 30, 0]));
    const f = ctx.clamp(st.R / 120, 0, 1); tankW.scale.y = Math.max(0.02, f * 5); tankW.position.set(11, f * 2.5, 0);
    const sh = st.S / 30; supplyB.scale.set(1, sh, 1); supplyB.position.set(14, sh / 2, 0);
    const status = st.broken ? 'Depegged' : Math.abs(st.p - 1) > 0.01 ? 'Under stress' : 'Holding';
    ctx.setLabel(lbl, status + ' · $' + st.p.toFixed(3));
    return { price: st.p, dev: (st.p - 1) * 1e4, resv: st.R / st.S * 100, supply: st.S, red: st.red, status };
  },
};
