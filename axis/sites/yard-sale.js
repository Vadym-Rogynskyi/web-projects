// The yard-sale model of wealth exchange (Chakraborti; Boghosian). In each
// trade two random people flip a fair coin and the loser pays the winner a
// share f of the poorer person's wealth. Although every trade is fair, wealth
// concentrates. An optional tax τ redistributes a little each round.
const N = 400, GS = 20;
let cols, lorenz, lbl, rand, w, rounds = 0;
function gini(a) { const s = [...a].sort((x, y) => x - y), n = s.length, tot = s.reduce((x, y) => x + y, 0); let g = 0; s.forEach((v, i) => g += (2 * (i + 1) - n - 1) * v); return g / (n * tot); }

export default {
  id: 'yard-sale',
  intro: 'Four hundred people start with equal wealth (each column). They trade in fair coin-flip bets, yet columns sort themselves into a few towers and many stubs. The curve is the Lorenz curve; the further it sags, the more unequal.',
  params: [
    { key: 'f', label: 'Stake as share of the poorer trader’s wealth', min: 1, max: 30, step: 0.5, value: 10, unit: '%', dp: 1 },
    { key: 'tax', label: 'Redistribution per round', min: 0, max: 5, step: 0.05, value: 0, unit: '%', dp: 2 },
    { key: 'speed', label: 'Trades per second (thousands)', min: 1, max: 30, step: 1, value: 8, dp: 0 },
  ],
  scenarios: [
    { name: 'Free trade', values: { f: 10, tax: 0 }, desc: 'No redistribution: wealth keeps concentrating toward a few people.' },
    { name: 'Small tax', values: { f: 10, tax: 0.5 }, desc: 'A little redistribution each round settles the economy at moderate inequality.' },
    { name: 'High stakes', values: { f: 25, tax: 0.5 }, desc: 'Bigger bets concentrate wealth faster than the tax can spread it.' },
  ],
  metrics: [
    { key: 'g', label: 'Gini coefficient', dp: 3 },
    { key: 't10', label: 'Top 10% share', unit: '%', dp: 1 },
    { key: 't1', label: 'Top 1% share', unit: '%', dp: 1 },
    { key: 'med', label: 'Median wealth (start = 100)', dp: 1 },
    { key: 'max', label: 'Richest person', dp: 0 },
    { key: 'rounds', label: 'Rounds', dp: 0 },
  ],
  chart: { key: 'g', label: 'Gini coefficient' },
  camera: { pos: [14, 12, 14], target: [0, 2, 0] },
  notes: [
    ['Fair but lopsided', 'Each bet is fair, but stakes are set by the poorer side. A rich person risks little of their wealth when trading with the poor; a poor person risks a lot. Losses compound for those who fall behind.'],
    ['Redistribution', 'Each round, a share τ of everyone’s wealth is collected and shared equally. This is enough to stop collapse into total concentration.'],
    ['Gini', '0 means everyone has the same; 1 means one person has everything. For reference, US household wealth Gini is around 0.8. Columns are sorted by wealth each frame.'],
  ],
  fine: 'A toy model studied by econophysicists; it leaves out work, saving, inheritance and returns on capital.',
  setup(ctx) {
    cols = ctx.inst(new ctx.THREE.BoxGeometry(0.42, 1, 0.42), N, ctx.acc); lorenz = ctx.line([], '#ffd166');
    lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 9, -5);
    ctx.line([[-5, 0.02, 6.5], [5, 10.02, 6.5]], '#8d97ab', ctx.scene, { opacity: 0.4 });
  },
  rebuild(ctx) { rand = ctx.rng(131); w = new Float64Array(N).fill(100); rounds = 0; },
  update(ctx, dt) {
    const P = ctx.P, k = Math.round(P.speed * 1000 * dt);
    for (let i = 0; i < k; i++) { const a = Math.floor(rand() * N), b = Math.floor(rand() * N); if (a === b) continue; const s = P.f / 100 * Math.min(w[a], w[b]); if (rand() < 0.5) { w[a] += s; w[b] -= s; } else { w[a] -= s; w[b] += s; } }
    if (k) { rounds += k / N; if (P.tax > 0) { let pot = 0; for (let i = 0; i < N; i++) { const t = w[i] * P.tax / 100 * k / N; w[i] -= t; pot += t; } for (let i = 0; i < N; i++) w[i] += pot / N; } }
    const s = [...w].sort((x, y) => x - y), tot = s.reduce((x, y) => x + y, 0);
    s.forEach((v, i) => { const h = Math.min(14, v / 40) + 0.02; ctx.setInst(cols, i, (i % GS - GS / 2) * 0.5, h / 2, (Math.floor(i / GS) - GS / 2) * 0.5, 1, h, 1, ctx.ramp(Math.min(1, v / 400))); });
    const L = []; let c = 0; s.forEach((v, i) => { c += v; if (i % 8 === 7 || i === N - 1) L.push([-5 + (i + 1) / N * 10, c / tot * 10, 6.5]); }); L.unshift([-5, 0, 6.5]); ctx.setLine(lorenz, L);
    const g = gini(s); ctx.setLabel(lbl, 'Gini ' + g.toFixed(2));
    return { g, t10: s.slice(-N / 10).reduce((x, y) => x + y, 0) / tot * 100, t1: s.slice(-N / 100).reduce((x, y) => x + y, 0) / tot * 100, med: (s[N / 2 - 1] + s[N / 2]) / 2, max: s[N - 1], rounds };
  },
};
