// Simpson's paradox with two treatments and two severity groups. Treatment A
// works better in each group, but doctors give A mostly to severe cases, so
// pooled over everyone A looks worse. Patients arrive one by one into the bins.
let bars = [], people, lbls = [], rand, cnt, acc = 0, total = 0;
const KEYS = ['A-mild', 'B-mild', 'A-severe', 'B-severe', 'A-all', 'B-all'];

export default {
  id: 'simpson-paradox',
  intro: 'Patients arrive and are treated with A (green) or B (blue). In mild cases and in severe cases separately, A has the higher recovery rate. Pooled together, B wins. The reason is who got which treatment, not which works.',
  params: [
    { key: 'pAm', label: 'Recovery with A, mild', min: 50, max: 99, step: 1, value: 93, unit: '%', dp: 0 },
    { key: 'pBm', label: 'Recovery with B, mild', min: 50, max: 99, step: 1, value: 87, unit: '%', dp: 0 },
    { key: 'pAs', label: 'Recovery with A, severe', min: 10, max: 90, step: 1, value: 73, unit: '%', dp: 0 },
    { key: 'pBs', label: 'Recovery with B, severe', min: 10, max: 90, step: 1, value: 69, unit: '%', dp: 0 },
    { key: 'skew', label: 'Share of A given to severe cases', min: 10, max: 95, step: 1, value: 75, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Classic reversal', values: { pAm: 93, pBm: 87, pAs: 73, pBs: 69, skew: 75 }, desc: 'Based on the kidney-stone study: A better in each group, worse overall.' },
    { name: 'Balanced', values: { pAm: 93, pBm: 87, pAs: 73, pBs: 69, skew: 25 }, desc: 'If both treatments get the same mix of patients, no reversal.' },
    { name: 'Extreme skew', values: { pAm: 95, pBm: 85, pAs: 55, pBs: 45, skew: 92 }, desc: 'A is 10 points better in both groups and still loses overall.' },
  ],
  metrics: [
    { key: 'am', label: 'A recovery, mild', unit: '%', dp: 1 },
    { key: 'bm', label: 'B recovery, mild', unit: '%', dp: 1 },
    { key: 'as', label: 'A recovery, severe', unit: '%', dp: 1 },
    { key: 'bs', label: 'B recovery, severe', unit: '%', dp: 1 },
    { key: 'gap', label: 'Pooled A minus pooled B', unit: '%', dp: 1 },
    { key: 'paradox', label: 'Reversal' },
  ],
  chart: { key: 'gap', label: 'Pooled A minus pooled B' },
  camera: { pos: [2, 7, 14], target: [0, 2.5, 0] },
  notes: [
    ['The data', 'The default rates follow the famous 1986 kidney-stone comparison: open surgery (A) beat the newer method (B) for both small and large stones, yet B had the higher overall success rate.'],
    ['Why', 'Severe cases recover less often whichever treatment they get. If A is mostly given to severe cases, A’s pooled rate is dragged down by the mix, not by the treatment.'],
    ['Lesson', 'Comparing pooled rates is only fair if the groups are balanced, as in a randomised trial. Otherwise compare within groups or adjust for the confounder.'],
  ],
  setup(ctx) {
    const xs = [-6, -4.8, -1.2, 0, 3.6, 4.8];
    KEYS.forEach((k, i) => { bars.push({ box: ctx.box(1, 1, 1, i % 2 ? '#8fb4ff' : '#7cf0c5'), ghost: ctx.mesh(new ctx.THREE.BoxGeometry(1.02, 1, 1.02), '#ffffff', { transparent: true, opacity: 0.08 }), x: xs[i], l: ctx.label('', '#e9edf5', 0.42) }); });
    [['Mild', -5.4], ['Severe', -0.6], ['Everyone', 4.2]].forEach(([t, x]) => { const l = ctx.label(t, '#ffd166', 0.55); l.position.set(x, -0.6, 1.2); });
    people = ctx.instProps(ctx.personGeometry('#ffffff'), 60); lbls = [ctx.label('', '#ffffff', 0.55)]; lbls[0].position.set(0, 8.5, 0); ctx.floor(20, 20, -0.02);
  },
  rebuild(ctx) { rand = ctx.rng(193); cnt = {}; KEYS.forEach(k => cnt[k] = [0, 0]); total = 0; },
  update(ctx, dt) {
    const P = ctx.P; acc += dt * 40;
    while (acc >= 1) {
      acc--; total++; if (total > 2000) this.rebuild(ctx);
      const severe = rand() < 0.5, giveA = severe ? rand() < P.skew / 100 * 1.0 : rand() < (1 - P.skew / 100), t = giveA ? 'A' : 'B';
      const p = (giveA ? (severe ? P.pAs : P.pAm) : (severe ? P.pBs : P.pBm)) / 100, ok = rand() < p ? 1 : 0;
      for (const k of [`${t}-${severe ? 'severe' : 'mild'}`, `${t}-all`]) { cnt[k][0] += ok; cnt[k][1]++; }
    }
    const rate = k => cnt[k][1] ? cnt[k][0] / cnt[k][1] * 100 : 0;
    bars.forEach((b, i) => { const r = rate(KEYS[i]), h = r / 100 * 7 + 0.01; b.box.scale.set(1, h, 1); b.box.position.set(b.x, h / 2, 0); b.ghost.scale.set(1, 7, 1); b.ghost.position.set(b.x, 3.5, 0); ctx.setLabel(b.l, r.toFixed(0) + '% · n=' + cnt[KEYS[i]][1]); b.l.position.set(b.x, h + 0.5, 0.6); });
    for (let i = 0; i < 60; i++) { const ph = (ctx.t * 0.5 + i / 60) % 1; ctx.setInst(people, i, -9 + ph * 16, 0, 3 + (i % 5) * 0.5, 0.45, 0.45, 0.45, i % 2 ? '#8fb4ff' : '#7cf0c5'); }
    const am = rate('A-mild'), bm = rate('B-mild'), as = rate('A-severe'), bs = rate('B-severe'), gap = rate('A-all') - rate('B-all');
    const paradox = am > bm && as > bs && gap < 0 ? 'Yes: A better in each group, worse pooled' : 'No';
    ctx.setLabel(lbls[0], paradox.startsWith('Yes') ? 'Reversal! A wins each group but loses overall' : 'No reversal');
    return { am, bm, as, bs, gap, paradox };
  },
};
