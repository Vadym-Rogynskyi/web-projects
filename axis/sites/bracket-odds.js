// A 64-team single-elimination bracket. Team strength is a rating; the chance
// that A beats B is logistic in the rating gap, calibrated so the gap between
// a 1 and a 16 seed gives about 99% (1-seeds were 158–2 v 16-seeds through
// 2025). Thousands of tournaments are simulated; the 3D bracket shows each
// team's chance to reach every round.
const N = 64, R = 6;
let bars, lbl, rand, res, sims = 0, wins, reach, ratings, seeds;

function seedOrder(n) { let o = [1, 2]; while (o.length < n) { const m = o.length * 2 + 1; o = o.flatMap(s => [s, m - s]); } return o; }

export default {
  id: 'bracket-odds',
  intro: 'A 64-team knockout bracket played thousands of times. Each column of bars is a round; bar height is a team’s chance to get that far. Even the strongest team is usually not the champion, because it has to win six games in a row.',
  params: [
    { key: 'spread', label: 'Spread of team strength', min: 0.2, max: 2, step: 0.05, value: 1, dp: 2 },
    { key: 'upset', label: 'Randomness of single games', min: 0.5, max: 2, step: 0.05, value: 1, dp: 2 },
    { key: 'boost', label: 'Boost the top seed (rating points)', min: 0, max: 8, step: 0.25, value: 0, dp: 2 },
  ],
  scenarios: [
    { name: 'March Madness', values: { spread: 1, upset: 1, boost: 0 }, desc: 'Tuned to NCAA history: 16-seeds almost never win, 12-seeds upset 5-seeds about 3 times in 10.' },
    { name: 'Chaos', values: { spread: 0.6, upset: 1.6, boost: 0 }, desc: 'Teams closer together and games noisier: long shots win more often.' },
    { name: 'Super team', values: { spread: 1, upset: 1, boost: 6 }, desc: 'One dominant team: even then, six straight wins are far from certain.' },
  ],
  metrics: [
    { key: 'top', label: 'Top seed title chance', unit: '%', dp: 1 },
    { key: 'ones', label: 'Any 1-seed wins', unit: '%', dp: 1 },
    { key: 'g1', label: 'Top seed wins a single game v 16', unit: '%', dp: 1 },
    { key: 'cin', label: 'A seed 11+ reaches the Final Four', unit: '%', dp: 1 },
    { key: 'perfect', label: 'Odds of a perfect bracket (chalk picks)', dp: 0 },
    { key: 'n', label: 'Tournaments simulated', dp: 0 },
  ],
  chart: { key: 'top', label: 'Top seed title chance' },
  camera: { pos: [-4, 14, 28], target: [0, 2, 0] },
  sky: ['#1a2540', '#0b1120'],
  notes: [
    ['Ratings', 'Each seed gets a rating that shrinks with seed number, and every simulated season reshuffles teams a little around it. The win chance is 1/(1+e^(−gap/s)), the same curve behind Elo and KenPom-style ratings.'],
    ['Why favourites lose', 'A team with a 90% chance in each round wins all six rounds only 53% of the time; with 80% per round it is 26%.'],
    ['Perfect brackets', 'Picking every favourite still means 63 games each going your way. Even with strong favourites the odds are worse than one in a billion.'],
  ],
  setup(ctx) { bars = ctx.inst(new ctx.THREE.BoxGeometry(0.32, 1, 0.32), N * R, '#ffffff'); lbl = ctx.label('', '#ffffff', 0.7); lbl.position.set(0, 9, 0); for (let r = 0; r < R; r++) { const l = ctx.label(['R32', 'Sweet 16', 'Elite 8', 'Final 4', 'Final', 'Champion'][r], '#9fb0cc', 0.5); l.position.set(-11, 0.3, (r - 2.5) * 3); } },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(64); const order = seedOrder(16);
    seeds = []; ratings = []; for (let reg = 0; reg < 4; reg++) for (const s of order) { seeds.push(s); ratings.push(P.spread * 1.5 * Math.log(17 / s) + (reg === 0 && s === 1 ? P.boost * 0.5 : 0)); }
    reach = Array.from({ length: N }, () => new Array(R).fill(0)); wins = 0; sims = 0; res = { ones: 0, cin: 0, g1w: 0, g1n: 0 };
  },
  update(ctx) {
    const P = ctx.P, rt = new Float64Array(N), p = (a, b) => 1 / (1 + Math.exp(-(rt[a] - rt[b]) / P.upset));
    for (let k = 0; k < 60; k++) {
      for (let t = 0; t < N; t++) rt[t] = ratings[t] + 1.0 * rand.normal();
      let alive = [...Array(N).keys()];
      for (let r = 0; r < R; r++) { const nx = []; for (let i = 0; i < alive.length; i += 2) { const a = alive[i], b = alive[i + 1], pa = p(a, b); if (r === 0 && a === 0) { res.g1n++; } const w = rand() < pa ? a : b; if (r === 0 && a === 0 && w === 0) res.g1w++; nx.push(w); reach[w][r]++; } if (r === 3) { if (nx.some(t => seeds[t] >= 11)) res.cin++; } alive = nx; }
      if (seeds[alive[0]] === 1) res.ones++; sims++;
    }
    for (let t = 0; t < N; t++) for (let r = 0; r < R; r++) { const pr = reach[t][r] / sims, h = Math.max(0.02, pr * 8); ctx.setInst(bars, t * R + r, (t - N / 2 + 0.5) * 0.34, h / 2, (r - 2.5) * 3, 1, h, 1, ctx.ramp(1 - (seeds[t] - 1) / 15)); }
    bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    let chalk = 1; const pa = (a, b) => 1 / (1 + Math.exp(-(ratings[a] - ratings[b]) / P.upset)); let alive = [...Array(N).keys()];
    for (let r = 0; r < R; r++) { const nx = []; for (let i = 0; i < alive.length; i += 2) { const a = alive[i], b = alive[i + 1], q = pa(a, b); chalk *= Math.max(q, 1 - q); nx.push(q >= 0.5 ? a : b); } alive = nx; }
    ctx.setLabel(lbl, `${sims.toLocaleString()} tournaments`);
    return { top: reach[0][5] / sims * 100, ones: res.ones / sims * 100, g1: res.g1w / Math.max(1, res.g1n) * 100, cin: res.cin / sims * 100, perfect: '1 in ' + ctx.fmt(1 / chalk, 0), n: sims };
  },
};
