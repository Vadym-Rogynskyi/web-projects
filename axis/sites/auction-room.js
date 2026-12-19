// Sealed-bid auctions with independent private values drawn from U[0,100].
// First-price equilibrium bid = value × (n−1)/n; second-price bid = value.
// Revenue equivalence: both expect (n−1)/(n+1) × 100 for the seller.
const MAXB = 12;
let bidders = [], cols, bids, crown, lbls = [], rand, round, acc = 0, sum;

export default {
  id: 'auction-room',
  intro: 'A new item is auctioned every second. Tall columns are what each bidder privately thinks the item is worth; the bright cap is the bid. The gold ring marks the winner.',
  params: [
    { key: 'n', label: 'Number of bidders', min: 2, max: MAXB, step: 1, value: 5, dp: 0 },
    { key: 'fmt', label: 'First-price (0) or second-price (1)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
    { key: 'shade', label: 'Bid shading vs equilibrium', min: 0.6, max: 1.2, step: 0.01, value: 1, unit: '×', dp: 2 },
    { key: 'noise', label: 'Bidding mistakes', min: 0, max: 20, step: 0.5, value: 0, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'First-price', values: { fmt: 0, shade: 1, noise: 0, n: 5 }, desc: 'Bidders shade bids below value to keep some surplus.' },
    { name: 'Second-price', values: { fmt: 1, shade: 1, noise: 0, n: 5 }, desc: 'Truthful bidding is optimal: the winner pays the second-highest bid.' },
    { name: 'Crowded & noisy', values: { fmt: 0, shade: 1, noise: 12, n: 11 }, desc: 'More bidders raise revenue; mistakes let the wrong bidder win sometimes.' },
  ],
  metrics: [
    { key: 'rev', label: 'Average seller revenue', unit: '$', dp: 2 },
    { key: 'theory', label: 'Theory (n−1)/(n+1)×100', unit: '$', dp: 2 },
    { key: 'eff', label: 'Efficient outcomes', unit: '%', dp: 1 },
    { key: 'surplus', label: 'Average winner surplus', unit: '$', dp: 2 },
    { key: 'last', label: 'Last price paid', unit: '$', dp: 2 },
    { key: 'rounds', label: 'Auctions run', dp: 0 },
  ],
  chart: { key: 'rev', label: 'Running average revenue' },
  camera: { pos: [0, 8, 15], target: [0, 2.5, 0] },
  notes: [
    ['Private values', 'Each bidder draws a value uniformly between $0 and $100 and does not know the others’ values.'],
    ['Equilibrium bids', 'In a first-price auction the optimal bid with n bidders is value × (n − 1)/n. In a second-price auction bidding your true value is a dominant strategy.'],
    ['Revenue equivalence', 'Both formats give the seller the same expected revenue, (n − 1)/(n + 1) × $100, when bidders follow equilibrium. Shading more or less than equilibrium breaks it.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    cols = ctx.inst(new THREE.BoxGeometry(0.8, 1, 0.8), MAXB, '#2e3a55', ctx.scene, { transparent: true, opacity: 0.55 });
    bids = ctx.inst(new THREE.BoxGeometry(0.95, 0.18, 0.95), MAXB, '#7cf0c5');
    crown = ctx.mesh(new THREE.TorusGeometry(0.7, 0.08, 10, 40), '#ffd166'); crown.rotation.x = Math.PI / 2;
    for (let i = 0; i < 2; i++) lbls.push(ctx.label('', '#e9edf5', 0.55));
    for (let i = 0; i < MAXB; i++) bidders.push(ctx.person(['#8fb4ff', '#ff8fb1', '#7cf0c5', '#ffd166'][i % 4]));
    ctx.floor(20, 20);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(5); sum = { rev: 0, eff: 0, sur: 0, k: 0 }; round = null; acc = 1; },
  rebuild() { sum = { rev: 0, eff: 0, sur: 0, k: 0 }; },
  update(ctx, dt) {
    const P = ctx.P, n = Math.round(P.n); acc += dt;
    if (acc >= 1 || !round) {
      acc = 0;
      const v = Array.from({ length: n }, () => rand() * 100);
      const b = v.map(x => Math.max(0, (P.fmt < .5 ? x * (n - 1) / n * P.shade : x * P.shade) * (1 + P.noise / 100 * rand.normal())));
      const order = b.map((x, i) => i).sort((a, c) => b[c] - b[a]);
      const w = order[0], price = P.fmt < .5 ? b[w] : b[order[1]];
      const best = v.indexOf(Math.max(...v));
      sum.k++; sum.rev += price; sum.eff += w === best ? 1 : 0; sum.sur += v[w] - price;
      round = { v, b, w, price };
    }
    const sp = 1.4, x0 = -(n - 1) * sp / 2;
    for (let i = 0; i < MAXB; i++) {
      bidders[i].visible = i < n; bidders[i].position.set(x0 + i * sp, 0, -1.3);
      if (i >= n) { ctx.setInst(cols, i, 0, -9, 0, 0, 0, 0); ctx.setInst(bids, i, 0, -9, 0, 0, 0, 0); continue; }
      const h = round.v[i] / 12, bh = round.b[i] / 12;
      ctx.setInst(cols, i, x0 + i * sp, h / 2, 0, 1, h, 1);
      ctx.setInst(bids, i, x0 + i * sp, bh, 0, 1, 1, 1, i === round.w ? '#ffd166' : ctx.acc);
    }
    crown.position.set(x0 + round.w * sp, round.b[round.w] / 12 + 0.5 + Math.sin(ctx.t * 4) * 0.1, 0);
    ctx.setLabel(lbls[0], (P.fmt < .5 ? 'First-price · pays own bid ' : 'Second-price · pays ') + ctx.fmt(round.price, 2, '$'));
    lbls[0].position.set(0, 10, 0);
    ctx.setLabel(lbls[1], 'Value ' + ctx.fmt(round.v[round.w], 0, '$')); lbls[1].position.set(crown.position.x, crown.position.y + 0.8, 0);
    const k = Math.max(1, sum.k);
    return { rev: sum.rev / k, theory: (n - 1) / (n + 1) * 100, eff: sum.eff / k * 100, surplus: sum.sur / k, last: round.price, rounds: sum.k };
  },
};
