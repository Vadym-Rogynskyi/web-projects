// The tennis probability ladder, assuming every point is independent with a
// fixed chance of winning on serve. Hold = P(win a service game); sets are
// solved by recursion over game scores with a 7-point tiebreak at 6–6.
// Simplification: player A serves first in every set.
let surf, ball, lbl, score, rand, live, tallyA = 0, tallyN = 0, acc = 0;
const G0 = 0.5, G1 = 0.8, S = 10;

function hold(p) { const q = 1 - p; return p ** 4 * (1 + 4 * q + 10 * q * q) + 20 * p ** 3 * q ** 3 * p * p / (1 - 2 * p * q); }
function tiebreak(pa, pb) {
  const memo = new Map(), r = pa * (1 - pb) / (pa * (1 - pb) + (1 - pa) * pb);
  const f = (a, b) => {
    if (a >= 7 && a - b >= 2) return 1; if (b >= 7 && b - a >= 2) return 0; if (a === 6 && b === 6) return r;
    const key = a * 20 + b; if (memo.has(key)) return memo.get(key);
    const n = a + b, aServes = n === 0 || Math.floor((n - 1) / 2) % 2 === 1, p = aServes ? pa : 1 - pb;
    const v = p * f(a + 1, b) + (1 - p) * f(a, b + 1); memo.set(key, v); return v;
  };
  return f(0, 0);
}
function setWin(pa, pb) {
  const ha = hold(pa), hb = hold(pb), tb = tiebreak(pa, pb), memo = new Map();
  const f = (a, b) => {
    if (a >= 6 && a - b >= 2) return 1; if (b >= 6 && b - a >= 2) return 0; if (a === 7) return 1; if (b === 7) return 0; if (a === 6 && b === 6) return tb;
    const key = a * 10 + b; if (memo.has(key)) return memo.get(key);
    const p = (a + b) % 2 === 0 ? ha : 1 - hb, v = p * f(a + 1, b) + (1 - p) * f(a, b + 1); memo.set(key, v); return v;
  };
  return f(0, 0);
}
const matchWin = (s, bo) => bo > 3.5 ? s ** 3 * (10 - 15 * s + 6 * s * s) : s * s * (3 - 2 * s);

export default {
  id: 'match-odds',
  intro: 'The terrain is player A’s chance of winning the match for every pair of serve strengths. The ball marks the current pair. Underneath, a match is played point by point and full matches are simulated in the background.',
  params: [
    { key: 'pa', label: 'A wins points on own serve', min: 50, max: 80, step: 0.5, value: 65, unit: '%', dp: 1 },
    { key: 'pb', label: 'B wins points on own serve', min: 50, max: 80, step: 0.5, value: 62, unit: '%', dp: 1 },
    { key: 'bo', label: 'Best of 3 or 5 sets', min: 3, max: 5, step: 2, value: 3, dp: 0 },
  ],
  scenarios: [
    { name: 'Slight edge', values: { pa: 65, pb: 62, bo: 3 }, desc: 'A 3-point edge on serve becomes a much bigger edge over a match.' },
    { name: 'Grand Slam', values: { pa: 65, pb: 62, bo: 5 }, desc: 'Best of five magnifies the better player’s advantage.' },
    { name: 'Big servers', values: { pa: 78, pb: 77, bo: 3 }, desc: 'Both hold almost every game: tiebreaks decide and upsets are common.' },
  ],
  metrics: [
    { key: 'ha', label: 'A holds serve', unit: '%', dp: 1 },
    { key: 'hb', label: 'B holds serve', unit: '%', dp: 1 },
    { key: 'set', label: 'A wins a set', unit: '%', dp: 1 },
    { key: 'match', label: 'A wins the match', unit: '%', dp: 1 },
    { key: 'sim', label: 'Simulated matches won by A', unit: '%', dp: 1 },
    { key: 'score', label: 'Live match score' },
  ],
  chart: { key: 'match', label: 'A’s match win probability' },
  camera: { pos: [11, 10, 11], target: [0, 2, 0] },
  notes: [
    ['Holding serve', 'With probability p of winning each point, P(hold) = p⁴(1 + 4q + 10q²) + 20p³q³ × p²/(1 − 2pq), where q = 1 − p. The last term covers deuce.'],
    ['Sets and tiebreaks', 'A recursion over every game score gives the set probability. At 6–6 a tiebreak is solved point by point with the real serve rotation.'],
    ['Matches', 'Best of 3: s²(3 − 2s). Best of 5: s³(10 − 15s + 6s²). Small edges in points grow into big edges in matches.'],
  ],
  fine: 'Assumes independent points with fixed serve percentages and that A serves first in each set.',
  setup(ctx) {
    surf = ctx.surface(30, 30, S, S, ctx.scene, { opacity: 0.9 });
    ball = ctx.ball(0.3, '#ffffff'); lbl = ctx.label('', '#ffffff', 0.55); score = ctx.label('', '#e6ff5c', 0.6); score.position.set(0, 8, -5);
    const a = [ctx.label('A serve % →', '#8d97ab', 0.45), ctx.label('B serve % →', '#8d97ab', 0.45)];
    a[0].position.set(0, -0.2, S / 2 + 1); a[1].position.set(-S / 2 - 1.5, -0.2, 0);
    ctx.floor(14, 14, -0.05);
    rand = ctx.rng(43); this.newMatch();
  },
  newMatch() { live = { sets: [0, 0], games: [0, 0], pts: [0, 0], server: 0, done: false, wait: 0 }; },
  rebuild(ctx) {
    const P = ctx.P;
    ctx.setSurface(surf, (u, v) => { const m = matchWin(setWin(G0 + u * (G1 - G0), G0 + v * (G1 - G0)), P.bo); return [m * 5, m]; });
    this._s = setWin(P.pa / 100, P.pb / 100); tallyA = 0; tallyN = 0;
  },
  update(ctx, dt) {
    const P = ctx.P, pa = P.pa / 100, pb = P.pb / 100, need = (Math.round(P.bo) + 1) / 2;
    // background full-match simulations (fast)
    for (let m = 0; m < 3; m++) { let sa = 0, sb = 0; while (sa < need && sb < need) { if (rand() < this._s) sa++; else sb++; } tallyN++; if (sa > sb) tallyA++; }
    // live match, one point at a time
    acc += dt;
    while (acc > 0.18) {
      acc -= 0.18; const L = live;
      if (L.done) { if ((L.wait += 0.18) > 3) this.newMatch(); continue; }
      const w = rand() < (L.server === 0 ? pa : 1 - pb) ? 0 : 1; L.pts[w]++;
      const tb = L.games[0] === 6 && L.games[1] === 6, tgt = tb ? 7 : 4;
      if (L.pts[w] >= tgt && L.pts[w] - L.pts[1 - w] >= 2) {
        L.games[w]++; L.pts = [0, 0]; L.server = 1 - L.server;
        const g = L.games;
        if ((g[w] >= 6 && g[w] - g[1 - w] >= 2) || g[w] === 7) { L.sets[w]++; L.games = [0, 0]; L.server = 0; if (L.sets[w] >= need) L.done = true; }
      }
    }
    const m = matchWin(this._s, P.bo), u = (pa - G0) / (G1 - G0), v = (pb - G0) / (G1 - G0);
    ball.position.set((u - 0.5) * S, m * 5 + 0.35, (v - 0.5) * S);
    ctx.setLabel(lbl, 'A wins ' + (m * 100).toFixed(1) + '%'); lbl.position.copy(ball.position).add(new ctx.THREE.Vector3(0, 0.8, 0));
    const pn = ['0', '15', '30', '40'], tbk = live.games[0] === 6 && live.games[1] === 6;
    const pt = tbk ? live.pts.join('–') : live.pts.map(x => pn[Math.min(3, x)] ).join('–');
    const sc = `Sets ${live.sets.join('–')} · Games ${live.games.join('–')} · ${live.done ? (live.sets[0] > live.sets[1] ? 'A wins' : 'B wins') : pt}`;
    ctx.setLabel(score, sc);
    return { ha: hold(pa) * 100, hb: hold(pb) * 100, set: this._s * 100, match: m * 100, sim: tallyA / Math.max(1, tallyN) * 100, score: sc };
  },
};
