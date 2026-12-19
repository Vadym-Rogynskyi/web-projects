// Elo ratings for 16 players with hidden true strength. Each match:
// expected score E = 1/(1 + 10^((Rb − Ra)/400)); the true win chance uses
// true strengths. Ratings update by K × (result − E).
const N = 16;
let truth, rating, ghost, solid, names = [], rand, games, upsets, acc = 0, hist;

const spearman = (a, b) => {
  const rk = x => { const o = x.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]); const r = []; o.forEach(([, i], k) => r[i] = k); return r; };
  const ra = rk(a), rb = rk(b); let d = 0; for (let i = 0; i < N; i++) d += (ra[i] - rb[i]) ** 2; return 1 - 6 * d / (N * (N * N - 1));
};

export default {
  id: 'elo-ladder',
  intro: 'Sixteen players. Ghost columns are their true strength, which no one can see. Solid columns are Elo ratings, which start equal and move after every match. Watch the ratings sort themselves out.',
  params: [
    { key: 'K', label: 'K-factor (update size)', min: 4, max: 64, step: 1, value: 24, dp: 0 },
    { key: 'spread', label: 'Spread of true skill', min: 50, max: 400, step: 5, value: 200, dp: 0 },
    { key: 'luck', label: 'Match randomness', min: 0.5, max: 2, step: 0.05, value: 1, unit: '×', dp: 2 },
    { key: 'pace', label: 'Matches per second', min: 2, max: 60, step: 1, value: 12, dp: 0 },
  ],
  scenarios: [
    { name: 'Standard', values: { K: 24, spread: 200, luck: 1 }, desc: 'A typical K and skill spread: ratings converge within a few hundred matches.' },
    { name: 'High K', values: { K: 60, spread: 200, luck: 1 }, desc: 'Big updates react fast but keep bouncing around the truth.' },
    { name: 'Close field', values: { K: 16, spread: 60, luck: 1.6 }, desc: 'Players are near-equal and results are noisy: rankings stay shuffled.' },
  ],
  metrics: [
    { key: 'rho', label: 'Rank agreement with truth', dp: 3 },
    { key: 'mae', label: 'Average rating error', dp: 0 },
    { key: 'games', label: 'Matches played', dp: 0 },
    { key: 'up', label: 'Upsets (lower-rated wins)', unit: '%', dp: 1 },
    { key: 'top', label: 'Top-rated is truly best' },
    { key: 'range', label: 'Rating range', dp: 0 },
  ],
  chart: { key: 'rho', label: 'Spearman rank correlation with true skill' },
  camera: { pos: [0, 9, 20], target: [0, 3.5, 0] },
  notes: [
    ['Expected score', 'Before a match, player A expects E = 1/(1 + 10^((R_B − R_A)/400)). A 200-point gap means the stronger player is expected to win about 76%.'],
    ['Update', 'After the match A’s rating moves by K × (result − E). Winning as a favourite earns little; an upset earns a lot. Ratings always sum to the same total.'],
    ['Convergence', 'Rank agreement is the Spearman correlation between ratings and true strength. Larger K learns faster but stays noisier.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    ghost = ctx.inst(new THREE.BoxGeometry(0.7, 1, 0.7), N, '#ffffff', ctx.scene, { transparent: true, opacity: 0.18 });
    solid = ctx.inst(new THREE.BoxGeometry(0.55, 1, 0.55), N, ctx.acc);
    for (let i = 0; i < N; i++) names.push(ctx.label('', '#e9edf5', 0.38));
    ctx.floor(24, 24);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(47);
    truth = Array.from({ length: N }, () => 1500 + P.spread * rand.normal()).sort((a, b) => a - b);
    rating = new Array(N).fill(1500); games = 0; upsets = 0; acc = 0;
  },
  update(ctx, dt) {
    const P = ctx.P; acc += dt * P.pace;
    while (acc >= 1) {
      acc--; const a = Math.floor(rand() * N); let b = Math.floor(rand() * (N - 1)); if (b >= a) b++;
      const pTrue = 1 / (1 + 10 ** ((truth[b] - truth[a]) / (400 * P.luck))), aWins = rand() < pTrue ? 1 : 0;
      const E = 1 / (1 + 10 ** ((rating[b] - rating[a]) / 400));
      if ((aWins && rating[a] < rating[b]) || (!aWins && rating[b] < rating[a])) upsets++;
      rating[a] += P.K * (aWins - E); rating[b] -= P.K * (aWins - E); games++;
    }
    const lo = 900, Y = r => Math.max(0.05, (r - lo) / 140);
    for (let i = 0; i < N; i++) {
      const x = (i - (N - 1) / 2) * 1.2;
      ctx.setInst(ghost, i, x, Y(truth[i]) / 2, 0, 1, Y(truth[i]), 1);
      ctx.setInst(solid, i, x, Y(rating[i]) / 2, 0, 1, Y(rating[i]), 1, ctx.ramp((rating[i] - 1100) / 800));
      ctx.setLabel(names[i], Math.round(rating[i]) + ''); names[i].position.set(x, Y(Math.max(rating[i], truth[i])) + 0.5, 0);
    }
    const mae = rating.reduce((s, r, i) => s + Math.abs(r - truth[i] + (truth.reduce((a, b) => a + b, 0) / N - 1500)), 0) / N;
    return { rho: spearman(rating, truth), mae, games, up: games ? upsets / games * 100 : 0, top: rating.indexOf(Math.max(...rating)) === N - 1 ? 'Yes' : 'Not yet', range: Math.max(...rating) - Math.min(...rating) };
  },
};
