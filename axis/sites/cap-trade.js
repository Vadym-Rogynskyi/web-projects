// Cap and trade. Factory i emits eᵢ tonnes and can abate at marginal cost
// kᵢ·aᵢ (so total cost ½kᵢaᵢ²). Given a cap, the permit price p clears the
// market when Σ min(eᵢ, p/kᵢ) = Σe − cap. Every factory then abates until
// its marginal cost equals p, which is the cheapest way to hit the cap.
const NF = 10;
let plants = [], smoke, lbl, rand, F, price = 0;

function abate(p) { return F.reduce((s, f) => s + Math.min(f.e, p / f.k), 0); }
function clear(need) { let lo = 0, hi = 1e4; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (abate(m) < need) lo = m; else hi = m; } return (lo + hi) / 2; }

export default {
  id: 'cap-trade',
  intro: 'Ten factories must cut pollution to a cap. Smoke height is what each still emits. Factories that can cut cheaply cut more and sell permits to those that cannot; a single carbon price emerges as the market settles.',
  params: [
    { key: 'cap', label: 'Cap (share of current emissions)', min: 20, max: 100, step: 1, value: 60, unit: '%', dp: 0 },
    { key: 'spread', label: 'Difference in abatement costs', min: 1, max: 30, step: 0.5, value: 10, unit: '×', dp: 1 },
    { key: 'speed', label: 'Market adjustment speed', min: 0.1, max: 2, step: 0.05, value: 0.6, dp: 2 },
  ],
  scenarios: [
    { name: '40% cut', values: { cap: 60, spread: 10 }, desc: 'A 40% cut with varied costs: trading saves a lot versus equal cuts.' },
    { name: 'Deep cut', values: { cap: 25, spread: 10 }, desc: 'A 75% cut: the permit price climbs steeply.' },
    { name: 'Similar firms', values: { cap: 60, spread: 1.2 }, desc: 'When costs are alike, trading saves little.' },
  ],
  metrics: [
    { key: 'price', label: 'Permit price', unit: '$', dp: 2 },
    { key: 'clear', label: 'Market-clearing price', unit: '$', dp: 2 },
    { key: 'costT', label: 'Total cost with trading', unit: '$', dp: 0 },
    { key: 'costU', label: 'Total cost with equal cuts', unit: '$', dp: 0 },
    { key: 'save', label: 'Saving from trading', unit: '%', dp: 1 },
    { key: 'emit', label: 'Emissions vs cap', unit: '%', dp: 1 },
  ],
  chart: { key: 'price', label: 'Permit price as the market adjusts' },
  camera: { pos: [0, 9, 17], target: [0, 2.5, 0] },
  sky: ['#26344f', '#0f1522'],
  notes: [
    ['Equal marginal cost', 'With a single price, every factory abates until its next tonne costs exactly the permit price. No other split of the same total cut is cheaper.'],
    ['The price', 'Supply of abatement at price p is Σ min(eᵢ, p/kᵢ). The market clears where that equals the required cut. Here the price moves toward that level a little each beat (tâtonnement).'],
    ['Equal cuts', 'The comparison makes every factory cut the same share. Expensive cutters pay a lot; cheap cutters stop early. The saving shows the value of trading.'],
  ],
  fine: 'Stylised costs and emissions; real permit markets add banking, offsets and price floors.',
  setup(ctx) {
    for (let i = 0; i < NF; i++) {
      const x = (i - (NF - 1) / 2) * 1.9, b = ctx.building(1.3, 1.2, 1.3, ctx.scene, i + 5); b.position.x = x;
      const stack = ctx.mesh(new ctx.THREE.CylinderGeometry(0.15, 0.2, 1.6, 12), '#c9ced9'); stack.position.set(x + 0.35, 2, 0.3);
      plants.push({ x, label: ctx.label('', '#e9edf5', 0.38) });
    }
    smoke = ctx.inst(new ctx.THREE.SphereGeometry(0.22, 10, 8), NF * 14, '#9aa3b5', ctx.scene, { transparent: true, opacity: 0.55 });
    lbl = ctx.label('', '#7cf0c5', 0.6); lbl.position.set(0, 9, 0); ctx.floor(26, 26);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(97);
    F = Array.from({ length: NF }, (_, i) => ({ e: 60 + rand() * 80, k: Math.exp(Math.log(P.spread) * (i / (NF - 1) - 0.5)) * (0.6 + rand() * 0.8) }));
    this._need = F.reduce((s, f) => s + f.e, 0) * (1 - P.cap / 100); this._clear = clear(this._need);
  },
  update(ctx, dt) {
    const P = ctx.P, need = this._need, cl = this._clear;
    price += (cl - price) * Math.min(1, dt * P.speed) + (rand() - 0.5) * cl * 0.02 * dt;
    let k = 0, costT = 0, costU = 0, emit = 0, tot = 0;
    F.forEach((f, i) => {
      const a = Math.min(f.e, price / f.k), left = f.e - a, au = f.e * (1 - P.cap / 100);
      costT += 0.5 * f.k * Math.min(f.e, cl / f.k) ** 2; costU += 0.5 * f.k * au * au; emit += left; tot += f.e;
      const h = left / 140 * 5, x = plants[i].x + 0.35;
      for (let j = 0; j < 14; j++) { const s = (j / 14 + ctx.t * 0.25) % 1; ctx.setInst(smoke, k++, x + Math.sin(j * 3 + ctx.t) * 0.2 * s, 2.8 + s * h, 0.3, 0.6 + s * 1.4 * (h / 5 + 0.2), 0.6 + s * 1.4 * (h / 5 + 0.2), 0.6 + s * 1.4 * (h / 5 + 0.2)); }
      ctx.setLabel(plants[i].label, 'cuts ' + Math.round(a / f.e * 100) + '%'); plants[i].label.position.set(plants[i].x, -0.4, 1.4);
    });
    ctx.setLabel(lbl, 'Permit price $' + price.toFixed(2) + ' / tonne');
    return { price, clear: cl, costT, costU, save: (1 - costT / costU) * 100, emit: emit / (tot * P.cap / 100) * 100 };
  },
};
