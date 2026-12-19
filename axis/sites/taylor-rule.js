// Taylor (1993) rule: i = r* + π + aπ(π − π*) + ay·gap.
// A toy economy: inflation responds to the output gap (Phillips curve),
// the gap responds to the real rate (IS curve), plus random shocks.
let surf, ball, trail, path = [], st, rand, lbl, acc = 0;
const PI0 = -2, PI1 = 10, G0 = -6, G1 = 6, W = 12, D = 12;
const rate = (P, pi, g) => P.rstar + pi + P.api * (pi - P.target) + P.ay * g;
const toX = pi => (pi - PI0) / (PI1 - PI0) * W - W / 2, toZ = g => (g - G0) / (G1 - G0) * D - D / 2, toY = i => i * 0.45;

export default {
  id: 'taylor-rule',
  intro: 'The surface is the interest rate the Taylor rule recommends for every mix of inflation and output gap. The white ball is an economy hit by shocks, with the central bank following the rule.',
  params: [
    { key: 'rstar', label: 'Neutral real rate r*', min: 0, max: 3, step: 0.1, value: 1, unit: '%', dp: 1 },
    { key: 'target', label: 'Inflation target π*', min: 1, max: 4, step: 0.1, value: 2, unit: '%', dp: 1 },
    { key: 'api', label: 'Weight on inflation gap', min: 0, max: 2, step: 0.05, value: 0.5, dp: 2 },
    { key: 'ay', label: 'Weight on output gap', min: 0, max: 1.5, step: 0.05, value: 0.5, dp: 2 },
    { key: 'push', label: 'Supply (cost-push) pressure', min: -1, max: 2, step: 0.05, value: 0, unit: '%', dp: 2 },
    { key: 'shock', label: 'Size of random shocks', min: 0, max: 1, step: 0.05, value: 0.3, dp: 2 },
  ],
  scenarios: [
    { name: 'Calm', values: { push: 0, shock: 0.25, api: 0.5, ay: 0.5 }, desc: 'Small shocks. The economy hovers near the target and a neutral rate.' },
    { name: 'Supply shock', values: { push: 1.4, shock: 0.4, api: 0.5, ay: 0.5 }, desc: 'Costs push inflation up while output falls: the rule must choose.' },
    { name: 'Hawkish', values: { push: 1.4, shock: 0.4, api: 1.5, ay: 0.2 }, desc: 'A strong reaction to inflation pulls it back to target faster, at a cost in output.' },
  ],
  metrics: [
    { key: 'pi', label: 'Inflation', unit: '%', dp: 2 },
    { key: 'gap', label: 'Output gap', unit: '%', dp: 2 },
    { key: 'i', label: 'Policy rate (rule)', unit: '%', dp: 2 },
    { key: 'real', label: 'Real rate i − π', unit: '%', dp: 2 },
    { key: 'dev', label: 'Inflation minus target', unit: '%', dp: 2 },
    { key: 'q', label: 'Quarter', dp: 0 },
  ],
  chart: { key: 'pi', label: 'Inflation, quarter by quarter' },
  clock: 'qtrs',
  camera: { pos: [12, 11, 13], target: [0, 1.5, 0] },
  notes: [
    ['The rule', 'i = r* + π + aπ(π − π*) + ay × gap. With the classic weights of 0.5, the rate rises 1.5 points for each extra point of inflation: the Taylor principle.'],
    ['The economy', 'Each quarter, inflation = 0.75 × last inflation + 0.25 × target + 0.3 × gap + cost push + shock. The gap = 0.7 × last gap − 0.4 × (real rate − r*) + shock.'],
    ['What to look for', 'With a weight on inflation near zero the real rate barely moves and inflation drifts. A hawkish weight steadies inflation but deepens the output gap after a supply shock.'],
  ],
  fine: 'A teaching model with made-up coefficients. It is not a forecast and not the policy of any central bank.',
  setup(ctx) {
    surf = ctx.surface(40, 40, W, D, ctx.scene, { opacity: 0.88 });
    ball = ctx.ball(0.28, '#ffffff'); trail = ctx.line([], '#ffffff');
    lbl = ctx.label('', '#ffffff', 0.5);
    const a = [ctx.label('Inflation →', '#8d97ab', 0.45), ctx.label('Output gap →', '#8d97ab', 0.45)];
    a[0].position.set(W / 2 + 1, 0, -D / 2 - 0.5); a[1].position.set(-W / 2 - 1.2, 0, D / 2);
    ctx.floor(14, 14, -1.5);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(11); st = { pi: 2, gap: 0, q: 0 }; path = []; },
  rebuild(ctx) {
    const P = ctx.P;
    ctx.setSurface(surf, (u, v) => { const pi = PI0 + u * (PI1 - PI0), g = G0 + v * (G1 - G0), i = rate(P, pi, g); return [toY(Math.max(-2, i)), (i + 2) / 14]; });
  },
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    while (acc > 0.35) {
      acc -= 0.35; const i = Math.max(0, rate(P, st.pi, st.gap)), real = i - st.pi;
      const pi = 0.75 * st.pi + 0.25 * P.target + 0.3 * st.gap + P.push + P.shock * rand.normal() * 0.6;
      const gap = 0.7 * st.gap - 0.4 * (real - P.rstar) + P.shock * rand.normal() * 0.8 - (P.push > 0 ? 0.15 * P.push : 0);
      st = { pi: ctx.clamp(pi, PI0, PI1), gap: ctx.clamp(gap, G0, G1), q: st.q + 1 };
      path.push([toX(st.pi), toY(Math.max(0, rate(P, st.pi, st.gap))) + 0.3, toZ(st.gap)]); if (path.length > 80) path.shift();
    }
    const i = Math.max(0, rate(P, st.pi, st.gap));
    ball.position.set(toX(st.pi), toY(i) + 0.3, toZ(st.gap)); ctx.setLine(trail, path);
    ctx.setLabel(lbl, 'Rate ' + i.toFixed(2) + '%'); lbl.position.copy(ball.position).add(new ctx.THREE.Vector3(0, 0.8, 0));
    return { pi: st.pi, gap: st.gap, i, real: i - st.pi, dev: st.pi - P.target, q: st.q };
  },
};
