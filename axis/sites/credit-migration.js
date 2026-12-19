// Markov chain of credit ratings. The one-year matrix below is an
// illustrative average in the shape of published agency studies (not any
// agency's actual table). Stress scales downgrade and default odds.
const R = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'CCC', 'D'];
const BASE = [
  [90.8, 8.3, 0.7, 0.1, 0.1, 0, 0, 0],
  [0.6, 90.6, 7.8, 0.6, 0.2, 0.1, 0.05, 0.05],
  [0.1, 2.3, 91.3, 5.5, 0.5, 0.2, 0.05, 0.05],
  [0.02, 0.3, 5.9, 86.9, 5.3, 1.1, 0.2, 0.2],
  [0.03, 0.1, 0.6, 7.7, 80.5, 8.8, 1.2, 1.1],
  [0, 0.1, 0.2, 0.4, 6.5, 83.5, 4.1, 5.2],
  [0.2, 0, 0.2, 1.2, 2.6, 11.7, 64.9, 19.2],
  [0, 0, 0, 0, 0, 0, 0, 100],
];
const N = 400;
let blocks, bars, lbls = [], rating, rand, year, acc = 0, M;

function matrix(stress) {
  return BASE.map((row, i) => {
    const r = row.map((v, j) => j > i ? v * stress : j < i ? v / Math.sqrt(stress) : v);
    const off = r.reduce((a, v, j) => a + (j === i ? 0 : v), 0);
    r[i] = Math.max(0, 100 - off);
    const s = r.reduce((a, b) => a + b, 0); return r.map(v => v / s);
  });
}

export default {
  id: 'credit-migration',
  intro: 'Four hundred bonds start in one rating bucket. Each year every bond moves according to a transition matrix. Columns show how the portfolio spreads from AAA to default.',
  params: [
    { key: 'start', label: 'Starting rating (0 = AAA … 6 = CCC)', min: 0, max: 6, step: 1, value: 3, dp: 0 },
    { key: 'stress', label: 'Economic stress multiplier', min: 0.5, max: 3, step: 0.05, value: 1, unit: '×', dp: 2 },
    { key: 'lgd', label: 'Loss given default', min: 20, max: 90, step: 1, value: 60, unit: '%', dp: 0 },
    { key: 'horizon', label: 'Years before restart', min: 5, max: 30, step: 1, value: 15, dp: 0 },
  ],
  scenarios: [
    { name: 'Normal cycle', values: { stress: 1, start: 3 }, desc: 'A BBB portfolio under average conditions.' },
    { name: 'Recession', values: { stress: 2.4, start: 3 }, desc: 'Downgrades and defaults more than double.' },
    { name: 'Junk in a boom', values: { stress: 0.6, start: 5 }, desc: 'B-rated bonds in good times: some upgrade, fewer default.' },
  ],
  metrics: [
    { key: 'year', label: 'Year', dp: 0 },
    { key: 'def', label: 'Cumulative default rate', unit: '%', dp: 1 },
    { key: 'ig', label: 'Still investment grade', unit: '%', dp: 1 },
    { key: 'loss', label: 'Cumulative credit loss', unit: '%', dp: 2 },
    { key: 'pd1', label: 'One-year default odds (start)', unit: '%', dp: 2 },
    { key: 'avg', label: 'Most common rating' },
  ],
  chart: { key: 'def', label: 'Cumulative default rate' },
  clock: 'yrs',
  camera: { pos: [2, 11, 19], target: [0, 3, 0] },
  notes: [
    ['Transition matrix', 'Row i gives the chance a bond rated i is in each rating one year later. It is a Markov chain: next year depends only on today’s rating.'],
    ['Stress', 'The stress multiplier scales every downgrade and default probability and shrinks upgrades. The chance of staying put absorbs the difference.'],
    ['Loss', 'Credit loss = defaults × loss given default. Investment grade means BBB or better.'],
  ],
  fine: 'Illustrative one-year transition rates in the shape of published agency studies; not an agency’s actual table and not advice.',
  setup(ctx) {
    const { THREE } = ctx;
    blocks = ctx.inst(new THREE.BoxGeometry(0.28, 0.28, 0.28), N, '#ffffff');
    R.forEach((r, i) => { const l = ctx.label(r, i >= 7 ? '#ff5a6e' : i >= 4 ? '#ffb86b' : '#7cf0c5', 0.55); l.position.set((i - 3.5) * 2.3, -0.4, 1.6); lbls.push(l); });
    bars = R.map(() => ctx.label('', '#e9edf5', 0.45));
    ctx.floor(24, 24);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(4); rating = new Array(N).fill(Math.round(ctx.P.start)); year = 0; acc = 0; },
  rebuild(ctx) { M = matrix(ctx.P.stress); if (year === 0) rating.fill(Math.round(ctx.P.start)); },
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    if (acc > 1.2) {
      acc = 0; year++;
      for (let k = 0; k < N; k++) { let u = rand(), j = 0; const row = M[rating[k]]; while (j < 7 && u > row[j]) { u -= row[j]; j++; } rating[k] = j; }
      if (year >= P.horizon) { year = 0; rating.fill(Math.round(P.start)); }
    }
    const cnt = new Array(8).fill(0);
    for (let k = 0; k < N; k++) {
      const r = rating[k], i = cnt[r]++, x = (r - 3.5) * 2.3 + (i % 5 - 2) * 0.32, z = (Math.floor(i / 5) % 5 - 2) * 0.32, y = 0.15 + Math.floor(i / 25) * 0.32;
      ctx.setInst(blocks, k, x, y, z, 1, 1, 1, r === 7 ? '#ff5a6e' : ctx.ramp(1 - r / 7));
    }
    cnt.forEach((c, i) => { ctx.setLabel(bars[i], c ? (c / N * 100).toFixed(0) + '%' : ''); bars[i].position.set((i - 3.5) * 2.3, 0.6 + Math.ceil(c / 25) * 0.32, 0); });
    const mode = cnt.indexOf(Math.max(...cnt));
    return { year, def: cnt[7] / N * 100, ig: (cnt[0] + cnt[1] + cnt[2] + cnt[3]) / N * 100, loss: cnt[7] / N * P.lgd, pd1: M[Math.round(P.start)][7] * 100, avg: R[mode] };
  },
};
