// Bayesian A/B test with Beta(1,1) priors. Visitors are split 50/50; each
// converts with its variant's true rate. Posteriors are Beta(1 + conversions,
// 1 + failures). P(B > A) uses the normal approximation to the posteriors.
const SNAP = 36, NX = 120;
let ribA = [], ribB = [], lbls = [], rand, s, snaps, acc = 0, sacc = 0;
const lbeta = (a, b) => lgamma(a) + lgamma(b) - lgamma(a + b);
function lgamma(z) { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z); z -= 1; let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i); const t = z + g + 0.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); }
const pdf = (x, a, b) => Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - lbeta(a, b));
function Phi(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }

export default {
  id: 'ab-test',
  intro: 'Visitors stream in and convert or not. The blue and pink ribbons are what we believe each version’s conversion rate is; older beliefs recede into the distance. Watch them narrow and separate.',
  params: [
    { key: 'pa', label: 'True conversion rate A', min: 1, max: 30, step: 0.1, value: 10, unit: '%', dp: 1 },
    { key: 'pb', label: 'True conversion rate B', min: 1, max: 30, step: 0.1, value: 12, unit: '%', dp: 1 },
    { key: 'rate', label: 'Visitors per second', min: 5, max: 200, step: 5, value: 40, dp: 0 },
    { key: 'stop', label: 'Stop at P(B > A) of', min: 80, max: 99.9, step: 0.1, value: 95, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'Real lift', values: { pa: 10, pb: 12 }, desc: 'B is truly 20% better: the test finds it in a few thousand visitors.' },
    { name: 'No difference', values: { pa: 10, pb: 10 }, desc: 'A and B are the same. P(B > A) wanders around 50%; stopping early fools you.' },
    { name: 'Tiny lift', values: { pa: 10, pb: 10.5 }, desc: 'A 5% relative lift needs a very large sample to detect.' },
  ],
  metrics: [
    { key: 'n', label: 'Visitors so far', dp: 0 },
    { key: 'ra', label: 'Observed rate A', unit: '%', dp: 2 },
    { key: 'rb', label: 'Observed rate B', unit: '%', dp: 2 },
    { key: 'pbt', label: 'P(B beats A)', unit: '%', dp: 1 },
    { key: 'lift', label: 'Observed lift of B', unit: '%', dp: 1 },
    { key: 'dec', label: 'Decision' },
  ],
  chart: { key: 'pbt', label: 'Probability B beats A' },
  camera: { pos: [10, 8, 14], target: [0, 1.5, -4] },
  notes: [
    ['Posteriors', 'Starting from a flat Beta(1, 1) prior, after c conversions out of n visitors the belief about a rate is Beta(1 + c, 1 + n − c).'],
    ['Deciding', 'P(B > A) compares the two posteriors. The test stops when it passes your threshold, or calls it inconclusive after 40,000 visitors, then restarts.'],
    ['Peeking', 'In the no-difference scenario, P(B > A) swings widely early on. Checking constantly and stopping at the first good number gives many false wins.'],
  ],
  setup(ctx) {
    for (let i = 0; i < SNAP; i++) { const o = 1 - i / SNAP; ribA.push(ctx.line([], '#8fb4ff', ctx.scene, { opacity: o })); ribB.push(ctx.line([], '#ff8fb1', ctx.scene, { opacity: o })); }
    lbls = [ctx.label('A', '#8fb4ff', 0.55), ctx.label('B', '#ff8fb1', 0.55), ctx.label('', '#ffffff', 0.6)];
    ctx.floor(24, 24);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(23); s = { na: 0, ca: 0, nb: 0, cb: 0, done: null, wait: 0 }; snaps = []; },
  rebuild(ctx) { this.reset(ctx); },
  update(ctx, dt) {
    const P = ctx.P; acc += dt * P.rate;
    if (s.done) { s.wait += dt; if (s.wait > 4) this.reset(ctx); }
    else while (acc >= 1) { acc--; if (rand() < 0.5) { s.na++; if (rand() < P.pa / 100) s.ca++; } else { s.nb++; if (rand() < P.pb / 100) s.cb++; } }
    const aA = 1 + s.ca, bA = 1 + s.na - s.ca, aB = 1 + s.cb, bB = 1 + s.nb - s.cb;
    const mA = aA / (aA + bA), mB = aB / (aB + bB), vA = mA * (1 - mA) / (aA + bA + 1), vB = mB * (1 - mB) / (aB + bB + 1);
    const pbt = Phi((mB - mA) / Math.sqrt(vA + vB)) * 100;
    if (!s.done && s.na + s.nb > 200 && (pbt > P.stop || pbt < 100 - P.stop)) s.done = pbt > 50 ? 'Ship B' : 'Keep A';
    if (!s.done && s.na + s.nb > 40000) s.done = 'Inconclusive';
    sacc += dt;
    const xmax = Math.max(P.pa, P.pb) / 100 * 2, curve = (a, b) => { const c = []; let mx = 0; for (let i = 1; i < NX; i++) { const x = i / NX * xmax; const y = pdf(x, a, b); c.push([x, y]); mx = Math.max(mx, y); } return [c, mx]; };
    if (sacc > 0.25 || !snaps.length) { sacc = 0; snaps.unshift([curve(aA, bA), curve(aB, bB)]); if (snaps.length > SNAP) snaps.pop(); }
    const ymax = Math.max(snaps[0][0][1], snaps[0][1][1]), ky = 6 / ymax, kx = 14 / xmax;
    for (let i = 0; i < SNAP; i++) {
      const sn = snaps[i]; if (!sn) { ctx.setLine(ribA[i], []); ctx.setLine(ribB[i], []); continue; }
      ctx.setLine(ribA[i], sn[0][0].map(([x, y]) => [x * kx - 7, Math.min(8, y * ky), -i * 0.5]));
      ctx.setLine(ribB[i], sn[1][0].map(([x, y]) => [x * kx - 7, Math.min(8, y * ky), -i * 0.5 + 0.15]));
    }
    lbls[0].position.set(mA * kx - 7, 6.8, 0.3); lbls[1].position.set(mB * kx - 7, 7.6, 0.3);
    ctx.setLabel(lbls[2], s.done ? 'Decision: ' + s.done : 'Collecting data…'); lbls[2].position.set(0, 9.5, -2);
    return { n: s.na + s.nb, ra: s.na ? s.ca / s.na * 100 : 0, rb: s.nb ? s.cb / s.nb * 100 : 0, pbt, lift: s.ca && s.na ? ((s.cb / s.nb) / (s.ca / s.na) - 1) * 100 : 0, dec: s.done || 'Running' };
  },
};
