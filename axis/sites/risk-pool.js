// Risk pooling. Each member has probability p of a claim per year; claim
// sizes are lognormal with the chosen mean. The pool charges everyone the same
// premium = expected loss × (1 + loading). Cost per member has standard
// deviation σ/√N, so a bigger pool is far more predictable.
const SHOW = 400;
let houses, bars, lbl, rand, hist, years, ruin, lastClaims, acc = 0;

export default {
  id: 'risk-pool',
  intro: 'A neighbourhood shares the cost of house fires and floods. Each year a few homes flash red with a claim. Bars show what each year cost per member: the bigger the pool, the tighter they bunch around the fair premium.',
  params: [
    { key: 'N', label: 'Members in the pool', min: 10, max: 5000, step: 10, value: 400, dp: 0 },
    { key: 'p', label: 'Chance of a claim per year', min: 0.5, max: 20, step: 0.1, value: 4, unit: '%', dp: 1 },
    { key: 'L', label: 'Average claim', min: 1000, max: 100000, step: 1000, value: 25000, unit: '$', dp: 0 },
    { key: 'load', label: 'Premium loading', min: 0, max: 50, step: 1, value: 15, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Neighbourhood', values: { N: 400, p: 4, load: 15 }, desc: 'Four hundred homes: claims per member vary but stay near the premium.' },
    { name: 'Small club', values: { N: 20, p: 4, load: 15 }, desc: 'Twenty members: one bad year can cost several times the premium.' },
    { name: 'Big insurer', values: { N: 5000, p: 4, load: 5 }, desc: 'Five thousand members: so predictable that a thin margin is enough.' },
  ],
  metrics: [
    { key: 'el', label: 'Expected loss per member', unit: '$', dp: 0 },
    { key: 'prem', label: 'Premium charged', unit: '$', dp: 0 },
    { key: 'sd', label: 'Yearly spread per member (σ/√N)', unit: '$', dp: 0 },
    { key: 'last', label: 'Last year’s cost per member', unit: '$', dp: 0 },
    { key: 'ruin', label: 'Years claims beat premiums', unit: '%', dp: 1 },
    { key: 'years', label: 'Years simulated', dp: 0 },
  ],
  chart: { key: 'last', label: 'Claims cost per member, year by year' },
  clock: 'yrs',
  camera: { pos: [0, 14, 20], target: [0, 1, 0] },
  notes: [
    ['Pooling', 'One home faces a small chance of a large loss. Spread across N homes, the cost per member is an average, and averages vary less: the standard deviation falls as 1/√N.'],
    ['Premium', 'Expected loss = p × average claim. The loading covers costs and the risk that a year comes in worse than average.'],
    ['Claim sizes', 'Claims are lognormal with a spread of σ = 1 on the log scale, so a few claims are much larger than the average. The red bar marks years where claims exceeded premiums.'],
  ],
  fine: 'A teaching model of pooling; real insurers also reinsure, invest reserves and price by risk.',
  setup(ctx) {
    const { THREE } = ctx;
    const g = ctx.merge([[new THREE.BoxGeometry(0.6, 0.45, 0.6), ctx.M4(0, 0.225), '#c9ced9'], [new THREE.ConeGeometry(0.5, 0.35, 4), ctx.M4(0, 0.62, 0, 0, Math.PI / 4), '#8a4b3a']]);
    houses = ctx.instProps(g, SHOW);
    for (let i = 0; i < SHOW; i++) ctx.setInst(houses, i, (i % 20 - 9.5) * 0.9, 0, (Math.floor(i / 20) - 9.5) * 0.9, 1, 1, 1, '#ffffff');
    bars = ctx.inst(new THREE.BoxGeometry(0.35, 1, 0.35), 40, ctx.acc);
    lbl = ctx.label('', '#ffd166', 0.55); ctx.floor(24, 24);
  },
  rebuild(ctx) { rand = ctx.rng(89); hist = []; years = 0; ruin = 0; lastClaims = new Set(); },
  update(ctx, dt) {
    const P = ctx.P, N = Math.round(P.N), el = P.p / 100 * P.L, prem = el * (1 + P.load / 100), mu = Math.log(P.L) - 0.5;
    acc += dt;
    if (acc > 1) {
      acc = 0; years++; let total = 0; lastClaims = new Set();
      for (let i = 0; i < N; i++) if (rand() < P.p / 100) { total += Math.exp(mu + rand.normal()); if (i < SHOW) lastClaims.add(i); }
      const per = total / N; hist.push(per); if (hist.length > 40) hist.shift(); if (per > prem) ruin++;
    }
    const fade = Math.max(0, 1 - acc * 1.2);
    for (let i = 0; i < SHOW; i++) ctx.setInst(houses, i, (i % 20 - 9.5) * 0.9, 0, (Math.floor(i / 20) - 9.5) * 0.9, i < N ? 1 : 0, i < N ? 1 : 0, i < N ? 1 : 0, lastClaims.has(i) && fade > 0 ? '#ff5a6e' : '#ffffff');
    const top = Math.max(prem * 3, ...hist);
    for (let k = 0; k < 40; k++) { const v = hist[k]; if (v == null) { ctx.setInst(bars, k, 0, -9, 0, 0, 0, 0); continue; } const h = v / top * 8 + 0.02; ctx.setInst(bars, k, -9.75 + k * 0.5, h / 2, -11, 1, h, 1, v > prem ? '#ff5a6e' : ctx.acc); }
    ctx.setLabel(lbl, 'premium ' + ctx.fmt(prem, 0, '$')); lbl.position.set(11, prem / top * 8, -11);
    const sd = Math.sqrt(P.p / 100 * Math.exp(2 * mu + 2) - el * el) / Math.sqrt(N);
    return { el, prem, sd, last: hist.at(-1) ?? 0, ruin: years ? ruin / years * 100 : 0, years };
  },
};
