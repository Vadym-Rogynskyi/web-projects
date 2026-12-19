// Survivorship bias in fund performance. Every fund's yearly return is the
// market return + its true skill (alpha) + luck. Funds whose cumulative
// return falls below a threshold are closed and vanish from the database.
// Averaging only survivors overstates how well funds did.
const N = 400, GS = 20;
let cols, lbl, rand, F, year, mkt, acc = 0;

export default {
  id: 'survivor-bias',
  intro: 'Four hundred funds, none with any real skill. Each year some do badly and are closed; their columns go dark. If you only study the funds still standing, the average looks like skill. The gap is pure survivorship bias.',
  params: [
    { key: 'alpha', label: 'True average skill (alpha)', min: -3, max: 3, step: 0.1, value: 0, unit: '%', dp: 1 },
    { key: 'luck', label: 'Luck: yearly spread between funds', min: 2, max: 20, step: 0.5, value: 8, unit: '%', dp: 1 },
    { key: 'cut', label: 'Closed when cumulative return vs market falls below', min: -40, max: -2, step: 1, value: -12, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'No skill', values: { alpha: 0, luck: 8, cut: -12 }, desc: 'Zero true skill, yet survivors appear to beat the market.' },
    { name: 'Harsh closures', values: { alpha: 0, luck: 8, cut: -5 }, desc: 'Closing funds quickly makes the surviving average look even better.' },
    { name: 'Low dispersion', values: { alpha: 0, luck: 3, cut: -12 }, desc: 'When funds differ little, few close and the bias is small.' },
  ],
  metrics: [
    { key: 'alive', label: 'Funds still open', unit: '%', dp: 1 },
    { key: 'surv', label: 'Survivors’ average excess return per year', unit: '%', dp: 2 },
    { key: 'all', label: 'All funds’ average (the truth)', unit: '%', dp: 2 },
    { key: 'bias', label: 'Survivorship bias', unit: '%', dp: 2 },
    { key: 'year', label: 'Year', dp: 0 },
    { key: 'best', label: 'Best survivor’s excess return', unit: '%', dp: 1 },
  ],
  chart: { key: 'bias', label: 'Survivorship bias (percentage points per year)' },
  clock: 'yrs',
  camera: { pos: [12, 11, 14], target: [0, 1.5, 0] },
  notes: [
    ['Set-up', 'Each year every open fund earns the market return plus alpha plus a random draw with the chosen spread. Returns here are shown relative to the market.'],
    ['Closures', 'A fund whose cumulative return relative to the market drops below the threshold is closed or merged away, as happens to many real underperforming funds.'],
    ['Bias', 'The survivors’ average per year minus the true average of all funds, closed ones included. Studies of mutual-fund databases have found such biases of around 1 percentage point a year.'],
  ],
  setup(ctx) { cols = ctx.inst(new ctx.THREE.BoxGeometry(0.42, 1, 0.42), N, ctx.acc); lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 7, -5); ctx.floor(14, 14, -0.02); },
  rebuild(ctx) { rand = ctx.rng(191); F = Array.from({ length: N }, () => ({ cum: 0, alive: true, sum: 0, yrs: 0 })); year = 0; acc = 0; },
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    if (acc > 0.7) {
      acc = 0; year++;
      for (const f of F) { if (!f.alive) continue; const r = P.alpha / 100 + P.luck / 100 * rand.normal(); f.cum += r; f.sum += r; f.yrs++; if (f.cum < P.cut / 100) f.alive = false; }
      if (year >= 25) this.rebuild(ctx);
    }
    let sS = 0, nS = 0, sA = 0, nA = 0, best = -9;
    F.forEach((f, i) => {
      const h = Math.max(0.03, 1.5 + f.cum * 6); ctx.setInst(cols, i, (i % GS - GS / 2) * 0.55, h / 2, (Math.floor(i / GS) - GS / 2) * 0.55, 1, h, 1, f.alive ? ctx.ramp(0.3 + f.cum * 1.5) : '#2a3142');
      if (f.yrs) { sA += f.sum; nA += f.yrs; if (f.alive) { sS += f.sum; nS += f.yrs; best = Math.max(best, f.sum / f.yrs); } }
    });
    const surv = nS ? sS / nS * 100 : 0, all = nA ? sA / nA * 100 : 0, alive = F.filter(f => f.alive).length;
    ctx.setLabel(lbl, `${alive} of ${N} funds survive · survivors look ${(surv - all) >= 0 ? '+' : ''}${(surv - all).toFixed(1)} pts better`);
    return { alive: alive / N * 100, surv, all, bias: surv - all, year, best: best * 100 };
  },
};
