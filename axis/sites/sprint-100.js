// 100 m sprint velocity model (after Furusawa/Hill and Keller): after the
// reaction time, speed rises as v = vmax(1 − e^(−t/τ)), then fades slowly after
// about 6 s as the sprinter tires: × (1 − d·(t − 6)). Distance is integrated
// every 10 ms. Lane 4 uses your settings; the others vary around them.
const NL = 8, L = 100;
let runners = [], marks = [], lbl, rand, race, acc = 0;

function run(p) { let t = 0, x = 0, v = 0, top = 0, topAt = 0, split10 = 0; const tr = []; while (x < L && t < 20) { t += 0.01; const tt = t - p.rt; v = tt <= 0 ? 0 : p.vmax * (1 - Math.exp(-tt / p.tau)) * (1 - p.fade * Math.max(0, tt - 6)); x += v * 0.01; if (v > top) { top = v; topAt = x; } if (!split10 && x >= 10) split10 = t; tr.push(x); } return { t, top, topAt, split10, tr }; }

export default {
  id: 'sprint-100',
  intro: 'Eight sprinters, one gun. Each accelerates hard for the first 40–60 m, holds top speed, then fades a little. Lane 4 (gold) is yours: shave reaction time, raise top speed or accelerate faster and watch the finish order change.',
  params: [
    { key: 'vmax', label: 'Top speed (m/s)', min: 8, max: 12.5, step: 0.05, value: 11.6, dp: 2 },
    { key: 'tau', label: 'Acceleration time constant τ (s)', min: 0.8, max: 1.8, step: 0.01, value: 1.2, dp: 2 },
    { key: 'rt', label: 'Reaction time (s)', min: 0.1, max: 0.3, step: 0.005, value: 0.15, dp: 3 },
    { key: 'fade', label: 'Fatigue after 6 s (per s)', min: 0, max: 0.03, step: 0.001, value: 0.01, dp: 3 },
  ],
  scenarios: [
    { name: 'World final', values: { vmax: 12.1, tau: 1.15, rt: 0.14, fade: 0.008 }, desc: 'Top speed above 12 m/s: a time near 9.6 s, like Bolt’s 9.58 s in 2009.' },
    { name: 'College sprinter', values: { vmax: 10.8, tau: 1.25, rt: 0.16, fade: 0.012 }, desc: 'A strong college athlete runs about 10.5 s.' },
    { name: 'Fast starter', values: { vmax: 11.4, tau: 0.95, rt: 0.13, fade: 0.02 }, desc: 'Explosive start but more fade: leads early, caught late.' },
  ],
  metrics: [
    { key: 't', label: 'Lane 4 time', unit: 's', dp: 2 },
    { key: 'place', label: 'Lane 4 finish place', dp: 0 },
    { key: 'win', label: 'Winning time', unit: 's', dp: 2 },
    { key: 'top', label: 'Lane 4 top speed', unit: 'km/h', dp: 1 },
    { key: 'topAt', label: 'Top speed reached at', unit: 'm', dp: 0 },
    { key: 's10', label: 'First 10 m split', unit: 's', dp: 2 },
  ],
  chart: { key: 't', label: 'Lane 4 time' },
  camera: { pos: [30, 14, 26], target: [55, 0, 0] },
  sky: ['#14284a', '#0b1222'],
  fog: false,
  notes: [
    ['Velocity model', 'Speed approaches top speed exponentially with time constant τ: after τ seconds a sprinter is at 63% of top speed, after 3τ at 95%. This simple form fits elite splits well.'],
    ['Fatigue', 'Even the best lose some speed in the last 30–40 m. The fade term lowers speed by a small share per second after 6 s of running.'],
    ['Reaction', 'World Athletics counts a reaction under 0.100 s as a false start. Elite reactions are about 0.13–0.17 s; 0.05 s saved is roughly half a metre at the line.'],
  ],
  setup(ctx) {
    const T = ctx.THREE;
    const track = ctx.mesh(new T.PlaneGeometry(120, NL * 1.22 + 2), '#b5543c'); track.rotation.x = -Math.PI / 2; track.position.set(50, 0, 0);
    const lines = []; for (let i = 0; i <= NL; i++) { const z = (i - NL / 2) * 1.22; lines.push([-5, 0.01, z], [110, 0.01, z]); } lines.push([0, 0.01, -5], [0, 0.01, 5], [100, 0.01, -5], [100, 0.01, 5]); ctx.line(lines, '#ffffff', ctx.scene, { segments: true });
    for (let i = 0; i < NL; i++) { const p = ctx.person(i === 3 ? '#ffd166' : ctx.ramp(i / NL).getStyle(), ctx.scene, '#1b2433'); p.scale.setScalar(1.8); runners.push(p); }
    for (const d of [10, 30, 50, 70, 90]) { const l = ctx.label(d + ' m', '#e9edf5', 0.9); l.position.set(d, 0.2, NL * 0.66 + 1); }
    lbl = ctx.label('', '#ffffff', 1.4); lbl.position.set(100, 4, 0);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(199);
    race = Array.from({ length: NL }, (_, i) => run(i === 3 ? P : { vmax: P.vmax * (0.985 + 0.012 * rand.normal()), tau: P.tau * (1 + 0.05 * rand.normal()), rt: Math.max(0.11, P.rt + 0.015 * rand.normal()), fade: P.fade }));
  },
  update(ctx) {
    const T = Math.max(...race.map(r => r.t)) + 2, t = ctx.t % T, k = Math.round(t * 100);
    race.forEach((r, i) => { const x = r.tr[Math.min(k, r.tr.length - 1)] ?? 0; runners[i].position.set(x, 0, (i - NL / 2 + 0.5) * 1.22); runners[i].rotation.y = Math.PI / 2; runners[i].rotation.z = -0.15 * Math.min(1, x / 5); });
    const order = race.map((r, i) => [r.t, i]).sort((a, b) => a[0] - b[0]), me = race[3];
    ctx.setLabel(lbl, t > me.t ? `Lane 4: ${me.t.toFixed(2)} s · place ${order.findIndex(o => o[1] === 3) + 1}` : `${t.toFixed(2)} s`);
    return { t: me.t, place: order.findIndex(o => o[1] === 3) + 1, win: order[0][0], top: me.top * 3.6, topAt: me.topAt, s10: me.split10 };
  },
};
