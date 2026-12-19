// Block and tackle with n supporting rope segments: ideal effort W/n, with n
// metres of rope pulled per metre of lift. With friction, each sheave passes on
// only a fraction e of the tension, so the segment tensions fall by e from one
// to the next; they must still add up to W. The effort is found by walking the
// rope tensions sheave by sheave.
const G = 9.81;
let top, bottom, load, ropes, worker, lbl, st;

function effort(W, n, e) { // rope leaves the top block to the worker; tensions fall by e per sheave along the rope
  // tensions T1..Tn on the n supporting segments, T_{k+1} = e T_k, with sum = W; effort Fp = T1 / e (over one more sheave)
  let s = 0; for (let k = 0; k < n; k++) s += Math.pow(e, k); const T1 = W / s; return T1 / e;
}

export default {
  id: 'pulley-block',
  intro: 'A block and tackle trades rope for force. With four rope segments holding the load, you pull with a quarter of the weight but must haul four metres of rope for every metre of lift. Friction in each pulley takes back some of the advantage.',
  params: [
    { key: 'n', label: 'Supporting rope segments', min: 1, max: 8, step: 1, value: 4, dp: 0 },
    { key: 'kg', label: 'Load (kg)', min: 10, max: 1000, step: 5, value: 200, dp: 0 },
    { key: 'e', label: 'Sheave efficiency', min: 0.8, max: 1, step: 0.005, value: 0.95, dp: 3 },
    { key: 'lift', label: 'Lift height (m)', min: 0.5, max: 5, step: 0.1, value: 2, dp: 1 },
  ],
  scenarios: [
    { name: '4-part tackle', values: { n: 4, kg: 200, e: 0.95 }, desc: 'A 200 kg engine block lifted with about 58 kg of pull.' },
    { name: 'Single pulley', values: { n: 1, kg: 50, e: 0.95 }, desc: 'One fixed pulley only changes the direction of pull.' },
    { name: 'Rusty 8-part', values: { n: 8, kg: 500, e: 0.85 }, desc: 'Friction stacks up: an 8-part tackle with poor bearings gives far less than 8×.' },
  ],
  metrics: [
    { key: 'F', label: 'Pull needed', unit: 'N', dp: 0 },
    { key: 'Fkg', label: 'Feels like lifting', unit: 'kg', dp: 1 },
    { key: 'MA', label: 'Real mechanical advantage', unit: '×', dp: 2 },
    { key: 'eff', label: 'System efficiency', unit: '%', dp: 1 },
    { key: 'rope', label: 'Rope to pull', unit: 'm', dp: 1 },
    { key: 'work', label: 'Work by the puller', unit: 'kJ', dp: 2 },
  ],
  chart: { key: 'MA', label: 'Mechanical advantage' },
  camera: { pos: [3, 3.5, 7], target: [0, 2.5, 0] },
  sky: ['#2a3550', '#121826'],
  notes: [
    ['Ideal', 'The load hangs on n rope segments that all carry the same tension, so each carries W/n. Lifting the load by h shortens every segment by h, so n·h of rope must be pulled.'],
    ['Friction', 'Each sheave the rope turns over passes on only a fraction e of the tension. The model follows the tension around each sheave, which is how rigging tables are built.'],
    ['Energy', 'Even ideally, work in = work out: a smaller force over a longer distance. Friction makes the work in larger.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; const beam = ctx.box(4, 0.3, 0.3, '#6b4a2e'); beam.position.y = 5.2;
    top = ctx.group(); bottom = ctx.group(); load = ctx.box(0.9, 0.7, 0.9, '#8d97ab'); ropes = ctx.line([], '#e9d8a6', ctx.scene, { segments: true });
    worker = ctx.person('#3a6bd1'); worker.position.set(2.2, 0, 0.3); worker.rotation.y = -Math.PI / 2;
    const fl = ctx.mesh(new T.PlaneGeometry(14, 10), '#3a3f4a'); fl.rotation.x = -Math.PI / 2; lbl = ctx.label('', '#ffffff', 0.25); lbl.position.set(0, 6, 0);
  },
  rebuild(ctx) {
    const P = ctx.P, T = ctx.THREE; ctx.clear(top); ctx.clear(bottom);
    const nt = Math.ceil(P.n / 2), nb = Math.floor(P.n / 2);
    for (let i = 0; i < nt; i++) { const s = ctx.mesh(new T.CylinderGeometry(0.18, 0.18, 0.08, 20), '#c9ced9', { metalness: 0.6 }, top); s.rotation.x = Math.PI / 2; s.position.set(0, 0, -0.2 + i * 0.13); }
    for (let i = 0; i < nb; i++) { const s = ctx.mesh(new T.CylinderGeometry(0.16, 0.16, 0.08, 20), '#c9ced9', { metalness: 0.6 }, bottom); s.rotation.x = Math.PI / 2; s.position.set(0, 0, -0.2 + i * 0.13); }
    top.position.set(0, 4.8, 0); st = { nt, nb };
  },
  update(ctx) {
    const P = ctx.P, W = P.kg * G, F = effort(W, P.n, P.e), cyc = 6, ph = (ctx.t % cyc) / cyc, y = 0.35 + P.lift * Math.min(1, ph * 1.3) * (ph < 0.85 ? 1 : 0) * 0.5;
    load.position.y = y; bottom.position.set(0, y + 0.75, 0);
    const seg = []; for (let k = 0; k < P.n; k++) { const x = (k - (P.n - 1) / 2) * 0.09, z = -0.2 + Math.floor(k / 2) * 0.13; seg.push([x, 4.8, z], [x, bottom.position.y, z]); }
    seg.push([0.2, 4.8, 0], [2.0, 1.3, 0.3]); ctx.setLine(ropes, seg);
    ctx.setLabel(lbl, `pull ${Math.round(F)} N for a ${P.kg} kg load`);
    const MA = W / F;
    return { F, Fkg: F / G, MA, eff: MA / P.n * 100, rope: P.n * P.lift, work: F * P.n * P.lift / 1000 };
  },
};
