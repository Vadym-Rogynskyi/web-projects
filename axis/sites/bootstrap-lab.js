// Nonparametric bootstrap of the sample mean. A skewed (lognormal) sample
// is drawn once; then it is resampled with replacement over and over and each
// resample's mean lands in a histogram. Percentile interval = 2.5th–97.5th.
const NB = 40;
let bars, sampleM, ciL, lbl, rand, sample, means, acc = 0;

export default {
  id: 'bootstrap-lab',
  intro: 'In front, one skewed sample of real-looking data. Behind it, the means of thousands of resamples pile up into a histogram: the bootstrap estimate of how uncertain the average is.',
  params: [
    { key: 'n', label: 'Sample size', min: 5, max: 400, step: 1, value: 40, dp: 0 },
    { key: 'skew', label: 'Skew of the data (lognormal σ)', min: 0.1, max: 1.5, step: 0.05, value: 0.8, dp: 2 },
    { key: 'speed', label: 'Resamples per second', min: 10, max: 500, step: 10, value: 150, dp: 0 },
  ],
  scenarios: [
    { name: 'Small sample', values: { n: 15, skew: 0.8 }, desc: 'Few points: the bootstrap distribution is wide and lumpy.' },
    { name: 'Large sample', values: { n: 300, skew: 0.8 }, desc: 'More data: the distribution of the mean tightens and turns bell-shaped.' },
    { name: 'Very skewed', values: { n: 40, skew: 1.4 }, desc: 'Heavy right tail: the interval is lopsided, which the bootstrap captures.' },
  ],
  metrics: [
    { key: 'mean', label: 'Sample mean', dp: 3 },
    { key: 'se', label: 'Bootstrap standard error', dp: 3 },
    { key: 'se0', label: 'Formula s/√n', dp: 3 },
    { key: 'lo', label: '95% interval low', dp: 3 },
    { key: 'hi', label: '95% interval high', dp: 3 },
    { key: 'b', label: 'Resamples so far', dp: 0 },
  ],
  chart: { key: 'se', label: 'Bootstrap standard error as resamples grow' },
  camera: { pos: [3, 9, 17], target: [0, 2.5, 0] },
  notes: [
    ['Resampling', 'Draw n values from your own sample with replacement, take the mean, and repeat. The spread of those means estimates the standard error without a formula.'],
    ['Interval', 'The 95% percentile interval runs from the 2.5th to the 97.5th percentile of the resampled means (orange markers).'],
    ['Check', 'For the mean, the bootstrap SE should be close to s/√n. For skewed data and small n the bootstrap interval is uneven around the mean, a hint the normal formula is off.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    bars = ctx.inst(new THREE.BoxGeometry(0.36, 1, 0.9), NB, '#ffffff');
    sampleM = ctx.inst(new THREE.SphereGeometry(0.12, 10, 8), 400, '#8fb4ff');
    ciL = ctx.line([], '#ff8c5a', ctx.scene, { segments: true }); lbl = ctx.label('', '#e9edf5', 0.5);
    ctx.floor(24, 24);
  },
  rebuild(ctx) {
    const P = ctx.P, n = Math.round(P.n); rand = ctx.rng(41);
    sample = Array.from({ length: n }, () => Math.exp(P.skew * rand.normal())); means = []; acc = 0;
  },
  update(ctx, dt) {
    const P = ctx.P, n = sample.length; acc += dt * P.speed;
    while (acc >= 1 && means.length < 20000) { acc--; let s = 0; for (let i = 0; i < n; i++) s += sample[Math.floor(rand() * n)]; means.push(s / n); }
    const m = sample.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(sample.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1));
    const lo = m - 4.5 * sd / Math.sqrt(n), hi = m + 4.5 * sd / Math.sqrt(n), W = 15, X = v => (v - lo) / (hi - lo) * W - W / 2;
    const h = new Array(NB).fill(0); for (const v of means) { const k = Math.floor((v - lo) / (hi - lo) * NB); if (k >= 0 && k < NB) h[k]++; }
    const hm = Math.max(1, ...h);
    for (let i = 0; i < NB; i++) { const y = h[i] / hm * 6; ctx.setInst(bars, i, -W / 2 + (i + 0.5) * W / NB, y / 2, -1, 1, y, 1, ctx.ramp(0.25 + y / 9)); }
    const sx = Math.max(...sample);
    for (let i = 0; i < 400; i++) { if (i >= n) { ctx.setInst(sampleM, i, 0, -9, 0, 0, 0, 0); continue; } ctx.setInst(sampleM, i, -7.5 + sample[i] / sx * 15, 0.15 + (i % 4) * 0.25, 3 + Math.floor(i / 4) % 6 * 0.3); }
    const srt = [...means].sort((a, b) => a - b), q = p => srt[Math.floor(p * (srt.length - 1))] ?? m;
    const bm = means.reduce((a, b) => a + b, 0) / Math.max(1, means.length), se = Math.sqrt(means.reduce((a, x) => a + (x - bm) ** 2, 0) / Math.max(1, means.length - 1));
    ctx.setLine(ciL, [[X(q(0.025)), 0, -1.6], [X(q(0.025)), 7, -1.6], [X(q(0.975)), 0, -1.6], [X(q(0.975)), 7, -1.6], [X(m), 0, -1.6], [X(m), 7.6, -1.6]]);
    ctx.setLabel(lbl, 'mean ' + m.toFixed(2)); lbl.position.set(X(m), 8.2, -1.6);
    return { mean: m, se, se0: sd / Math.sqrt(n), lo: q(0.025), hi: q(0.975), b: means.length };
  },
};
