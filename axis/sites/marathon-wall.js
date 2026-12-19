// "Hitting the wall": a runner burns carbohydrate faster at higher pace.
// Glycogen store G0 (g) plus gels taken; carb burn rate grows with the share
// of VO2max used. When glycogen runs out, pace drops by ~25%. Energy cost of
// running ≈ 1 kcal per kg per km; carb fraction rises from ~50% at easy pace
// to ~95% near threshold.
let runner, others = [], road, lbl, km = [], st;

function race(P) {
  const pace = P.pace * 60; // s per km
  const v = 1000 / pace, intensity = Math.min(1, (v / P.vthr) ** 1.5), carbFrac = 0.35 + 0.6 * intensity ** 2;
  const gPerKm = P.mass * 1.0 * carbFrac / 4.1; // kcal→g carbs
  let g = P.gly, x = 0, t = 0, wall = null; const tr = [];
  const gels = P.gels, gelAt = [...Array(gels)].map((_, i) => 42.195 * (i + 1) / (gels + 1));
  let gi = 0;
  while (x < 42.195) {
    const sp = g > 0 ? v : v * 0.75; const dx = sp * 5 / 1000; x += dx; t += 5; g -= gPerKm * dx * (g > 0 ? 1 : 0.6);
    if (gi < gels && x >= gelAt[gi]) { g += 22 * (g > 0 ? 1 : 0.5); gi++; }
    if (g <= 0 && wall === null) wall = x; if (g < 0) g = 0;
    if (tr.length === 0 || t - tr.at(-1).t >= 30) tr.push({ t, x, g, sp });
  }
  return { tr, t, wall, gPerKm, carbFrac, v };
}

export default {
  id: 'marathon-wall',
  intro: 'Why marathoners “hit the wall” around 30 km. The runner’s glycogen tank (the bar above them) drains faster the harder they run. When it empties, pace collapses. Gels and a slightly easier pace can carry the tank to the finish.',
  params: [
    { key: 'pace', label: 'Target pace (min per km)', min: 2.9, max: 7, step: 0.05, value: 4.75, dp: 2 },
    { key: 'vthr', label: 'Threshold speed (m/s)', min: 3, max: 6.2, step: 0.05, value: 4.0, dp: 2 },
    { key: 'gly', label: 'Glycogen stored (g)', min: 300, max: 700, step: 10, value: 500, dp: 0 },
    { key: 'mass', label: 'Body mass (kg)', min: 45, max: 100, step: 1, value: 70, dp: 0 },
    { key: 'gels', label: 'Energy gels taken (≈22 g each)', min: 0, max: 8, step: 1, value: 2, dp: 0 },
  ],
  scenarios: [
    { name: 'Too ambitious', values: { pace: 4.4, gly: 480, gels: 1 }, desc: 'A pace close to threshold empties the tank in the mid-30s of kilometres.' },
    { name: 'Well fuelled', values: { pace: 4.75, gly: 600, gels: 5 }, desc: 'Carb-loading and regular gels get to the finish.' },
    { name: 'Easy runner', values: { pace: 6, gly: 500, gels: 0, vthr: 3.4 }, desc: 'A slower runner burns more fat, so the wall comes late or never.' },
  ],
  metrics: [
    { key: 'time', label: 'Finish time' },
    { key: 'wall', label: 'Hit the wall at', unit: 'km', dp: 1 },
    { key: 'lost', label: 'Time lost to the wall' },
    { key: 'cf', label: 'Energy from carbohydrate', unit: '%', dp: 0 },
    { key: 'burn', label: 'Carbs burned per km', unit: 'g', dp: 1 },
    { key: 'need', label: 'Carbs needed for 42.2 km', unit: 'g', dp: 0 },
  ],
  chart: { key: 'gnow', label: 'Glycogen left' },
  camera: { pos: [-10, 6, 14], target: [2, 1, 0] },
  sky: ['#7fb2df', '#d9e8f3'],
  fog: false,
  notes: [
    ['Energy cost', 'Running costs about 1 kcal per kilogram per kilometre at any pace. A 70 kg runner uses roughly 2,950 kcal over a marathon.'],
    ['Fuel mix', 'At easy pace a large share comes from fat; near threshold almost all comes from carbohydrate, which holds only about 400–600 g in muscle and liver.'],
    ['The wall', 'When glycogen is gone the body must rely on fat, which supplies energy more slowly. Pace typically drops 20–30%.'],
  ],
  fine: 'A simplified fuel model for learning, not personal race or nutrition advice.',
  setup(ctx) {
    const T = ctx.THREE; road = ctx.group(); const r = ctx.mesh(new T.PlaneGeometry(200, 5), '#4a4f5a', {}, road); r.rotation.x = -Math.PI / 2;
    const g = ctx.mesh(new T.PlaneGeometry(200, 60), '#5c8f4e'); g.rotation.x = -Math.PI / 2; g.position.y = -0.02;
    runner = ctx.person('#ffd166', ctx.scene, '#1b2433'); runner.rotation.y = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const p = ctx.person(ctx.ramp(i / 6).getStyle(), road, '#2a3142'); p.rotation.y = Math.PI / 2; others.push(p); }
    for (let i = 0; i < 20; i++) { const t = ctx.tree(road); t.position.set(i * 10 - 100, 0, (i % 2 ? 5 : -5)); t.scale.setScalar(1.6); }
    this._bar = ctx.box(1.6, 0.15, 0.15, '#7cf0c5'); this._barBg = ctx.box(1.6, 0.15, 0.1, '#2a3142');
    lbl = ctx.label('', '#1b2433', 0.5);
  },
  rebuild(ctx) { st = { t: 0, plan: race(ctx.P) }; },
  update(ctx, dt) {
    const P = ctx.P, pl = st.plan; st.t += dt * 140; if (st.t > pl.t + 300) st.t = 0;
    const i = Math.min(pl.tr.length - 1, Math.floor(st.t / 30)), s = pl.tr[i];
    road.position.x = -((s.x * 1000) % 100) * 1; runner.position.set(0, 0, 0); runner.rotation.z = s.g > 0 ? -0.12 : -0.02;
    others.forEach((o, k) => { o.position.set(((k * 37 + st.t * 0.02 * (1 - k * 0.05)) % 60) - 30 - road.position.x, 0, (k % 3 - 1) * 1.3); });
    const f = s.g / P.gly; this._bar.scale.x = Math.max(0.001, Math.min(1.2, f)); this._bar.position.set(-0.8 + 0.8 * this._bar.scale.x, 2.4, 0); this._barBg.position.set(0, 2.4, -0.03);
    this._bar.material.color.set(f > 0.25 ? '#7cf0c5' : f > 0 ? '#ffd166' : '#ff5a6e');
    ctx.setLabel(lbl, `${s.x.toFixed(1)} km · ${Math.round(s.g)} g left`); lbl.position.set(0, 3, 0);
    const mmss = x => { x = Math.round(x); return Math.floor(x / 3600) + ':' + String(Math.floor(x % 3600 / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
    const even = 42195 / pl.v;
    return { time: mmss(pl.t), wall: pl.wall ?? 'none', lost: pl.wall ? '+' + Math.round((pl.t - even) / 60) + ' min' : 'none', cf: pl.carbFrac * 100, burn: pl.gPerKm, need: pl.gPerKm * 42.195, gnow: s.g };
  },
};
