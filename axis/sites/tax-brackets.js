// US federal income tax, tax year 2025, single filer. Brackets apply to
// taxable income = gross income − standard deduction ($15,750 for single
// filers after the 2025 law change). Each slice of income is taxed only at its
// own bracket's rate: the marginal rate is the rate on the next dollar.
const BR = [[0, 0.10], [11925, 0.12], [48475, 0.22], [103350, 0.24], [197300, 0.32], [250525, 0.35], [626350, 0.37]];
const XMAX = 800000;
let steps, eff, ball, fill, lbl;
function tax(ti) { let t = 0; for (let i = 0; i < BR.length; i++) { const lo = BR[i][0], hi = i + 1 < BR.length ? BR[i + 1][0] : Infinity; if (ti > lo) t += (Math.min(ti, hi) - lo) * BR[i][1]; } return t; }
const marg = ti => { let r = 0.1; for (const [lo, rt] of BR) if (ti > lo) r = rt; return r; };
const X = inc => Math.sqrt(inc / XMAX) * 18 - 9; // square-root scale so low incomes are readable

export default {
  id: 'tax-brackets',
  intro: 'The staircase is the 2025 US federal tax rate on each slice of income for a single filer. The glowing curve is the effective rate on the whole income. The ball shows one person: their top slice is taxed at the step’s height, but their average rate is much lower.',
  params: [
    { key: 'inc', label: 'Gross income', min: 10000, max: 800000, step: 1000, value: 55000, unit: '$', dp: 0 },
    { key: 'ded', label: 'Deduction', min: 0, max: 60000, step: 250, value: 15750, unit: '$', dp: 0 },
  ],
  scenarios: [
    { name: 'First job', values: { inc: 55000, ded: 15750 }, desc: 'A $55,000 salary: top slice at 12%, but under 9% of total income goes to federal income tax.' },
    { name: 'Manager', values: { inc: 140000, ded: 15750 }, desc: 'A $140,000 salary reaches the 24% bracket; the average rate is far lower.' },
    { name: 'High earner', values: { inc: 700000, ded: 15750 }, desc: 'Only income above $626,350 of taxable income pays the top 37% rate.' },
  ],
  metrics: [
    { key: 'ti', label: 'Taxable income', unit: '$', dp: 0 },
    { key: 'tax', label: 'Federal income tax', unit: '$', dp: 0 },
    { key: 'marg', label: 'Marginal rate', unit: '%', dp: 0 },
    { key: 'eff', label: 'Effective rate on gross income', unit: '%', dp: 2 },
    { key: 'after', label: 'After federal income tax', unit: '$', dp: 0 },
    { key: 'month', label: 'Per month', unit: '$', dp: 0 },
  ],
  chart: { key: 'eff', label: 'Effective tax rate' },
  camera: { pos: [2, 9, 18], target: [0, 3, 0] },
  notes: [
    ['How brackets work', 'Income is cut into slices. For 2025 single filers: 10% up to $11,925 of taxable income, 12% to $48,475, 22% to $103,350, 24% to $197,300, 32% to $250,525, 35% to $626,350 and 37% above.'],
    ['Deduction', 'Taxable income is gross income minus the standard deduction, $15,750 for single filers in 2025 (or itemised deductions if larger).'],
    ['Myth', 'Moving into a higher bracket never lowers take-home pay: only the dollars above the threshold pay the higher rate.'],
  ],
  fine: 'Federal income tax only: no state tax, payroll taxes, credits or other deductions. Figures from IRS 2025 tables; check irs.gov for your situation. Not tax advice.',
  setup(ctx) {
    steps = ctx.inst(new ctx.THREE.BoxGeometry(1, 1, 3), BR.length, '#ffffff', ctx.scene, { transparent: true, opacity: 0.85 });
    eff = ctx.line([], '#ffd166'); fill = ctx.inst(new ctx.THREE.BoxGeometry(1, 1, 3.05), BR.length, ctx.acc);
    ball = ctx.ball(0.3, '#ffffff'); lbl = ctx.label('', '#ffffff', 0.55);
    BR.forEach(([lo, r]) => { const l = ctx.label(Math.round(r * 100) + '%', '#e9edf5', 0.45); const hi = BR[BR.indexOf(BR.find(b => b[0] === lo)) + 1]?.[0] ?? 900000; l.position.set((X(lo + 15750) + X(Math.min(hi + 15750, XMAX))) / 2, r * 20 + 0.6, 1.6); });
    for (const v of [50000, 100000, 200000, 400000, 800000]) { const l = ctx.label('$' + v / 1000 + 'k', '#8d97ab', 0.4); l.position.set(X(v), -0.5, 2); }
    ctx.floor(24, 24, -0.01);
  },
  rebuild(ctx) {
    const P = ctx.P;
    BR.forEach(([lo, r], i) => { const hi = i + 1 < BR.length ? BR[i + 1][0] : XMAX, a = X(Math.min(XMAX, lo + P.ded)), b = X(Math.min(XMAX, hi + P.ded)), w = Math.max(0.001, b - a); ctx.setInst(steps, i, (a + b) / 2, r * 10, 0, w, r * 20, 1, ctx.ramp(0.15 + i * 0.12)); });
    const c = []; for (let k = 1; k <= 200; k++) { const inc = k / 200 * XMAX, ti = Math.max(0, inc - P.ded); c.push([X(inc), tax(ti) / inc * 20, 1.8]); } ctx.setLine(eff, c);
  },
  update(ctx) {
    const P = ctx.P, ti = Math.max(0, P.inc - P.ded), t = tax(ti), x = X(P.inc);
    BR.forEach(([lo, r], i) => { const hi = i + 1 < BR.length ? BR[i + 1][0] : XMAX, a = X(Math.min(XMAX, lo + P.ded)), b = X(Math.min(XMAX, hi + P.ded, Math.max(P.inc, lo + P.ded))), w = Math.max(0, Math.min(b, x) - a); ctx.setInst(fill, i, a + w / 2, r * 10, 0, Math.max(0.0001, w), r * 20 + 0.02, 1, '#7cf0c5'); });
    ball.position.set(x, t / P.inc * 20, 1.8); ctx.setLabel(lbl, `$${Math.round(P.inc / 1000)}k → ${(t / P.inc * 100).toFixed(1)}% average`); lbl.position.copy(ball.position).add(new ctx.THREE.Vector3(0, 1, 0));
    return { ti, tax: t, marg: marg(ti) * 100, eff: t / P.inc * 100, after: P.inc - t, month: (P.inc - t) / 12 };
  },
};
