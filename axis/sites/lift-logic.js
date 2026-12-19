// Three elevators in a 16-floor tower. Passengers appear with random
// origins and destinations (the traffic pattern sets how many start or end
// at the lobby). A dispatch rule assigns each new call to one car.
// Cars travel 1 floor per 1.5 s and spend 3 s at each stop.
const F = 16, NC = 3, FH = 0.7, CAP = 12;
let carsM, peopleM, lbls = [], floorL, rand, cars, waiting, done, acc = 0, clock = 0;

function pick(P, call) {
  const rule = Math.round(P.rule);
  if (rule === 1) { if (call.from === 0) return cars.reduce((b, c, i) => c.stops.length < cars[b].stops.length ? i : b, 0); return Math.min(NC - 1, Math.floor((call.from - 1) / ((F - 1) / NC))); }
  let best = 0, bs = 1e9;
  cars.forEach((c, i) => { const d = Math.abs(c.pos - call.from), away = c.dir && Math.sign(call.from - c.pos) !== c.dir ? 8 : 0, s = d + away + (rule === 2 ? c.stops.length * 2.5 + c.load * 0.5 : 0); if (s < bs) { bs = s; best = i; } });
  return best;
}

export default {
  id: 'lift-logic',
  intro: 'A sixteen-floor office tower with three lifts. People appear on the floors (small cubes) and press a button; a dispatch rule decides which lift comes. Compare rules on waiting time.',
  params: [
    { key: 'rate', label: 'Passengers per minute', min: 4, max: 60, step: 1, value: 24, dp: 0 },
    { key: 'lobby', label: 'Trips starting at the lobby', min: 0, max: 90, step: 1, value: 50, unit: '%', dp: 0 },
    { key: 'rule', label: 'Dispatch (0 nearest, 1 zoned, 2 load-balanced)', min: 0, max: 2, step: 1, value: 2, dp: 0 },
  ],
  scenarios: [
    { name: 'Morning up-peak', values: { lobby: 85, rate: 30, rule: 2 }, desc: 'Most people arrive at the lobby and go up.' },
    { name: 'Zoned lifts', values: { lobby: 85, rate: 30, rule: 1 }, desc: 'Each lift serves a block of floors: fewer stops per trip, longer waits upstairs.' },
    { name: 'Nearest car', values: { lobby: 40, rate: 30, rule: 0 }, desc: 'Sending the closest car ignores how busy it already is.' },
  ],
  metrics: [
    { key: 'wait', label: 'Average wait', unit: 's', dp: 1 },
    { key: 'trip', label: 'Average ride time', unit: 's', dp: 1 },
    { key: 'maxw', label: 'Longest wait now', unit: 's', dp: 0 },
    { key: 'q', label: 'People waiting', dp: 0 },
    { key: 'n', label: 'People delivered', dp: 0 },
    { key: 'rule', label: 'Dispatch rule' },
  ],
  chart: { key: 'wait', label: 'Average waiting time' },
  camera: { pos: [6, 7, 15], target: [0.5, 5.4, 0] },
  notes: [
    ['Calls', 'Passengers arrive at random (a Poisson process). With the lobby share set, that fraction start on the ground floor; the rest go between upper floors or down to the lobby.'],
    ['Rules', 'Nearest: the closest car, penalised if moving away. Zoned: each car owns a third of the upper floors and they share the lobby. Load-balanced: distance plus 2.5 s per queued stop and the car’s load.'],
    ['Movement', 'Each car serves its stops in its current direction before reversing (the classic collective rule), holds up to 12 people, takes 1.5 s per floor and 3 s per stop.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    const shafts = []; for (let i = 0; i < NC; i++) { const x = (i - 1) * 1.6; shafts.push([x - 0.5, 0, 0], [x - 0.5, F * FH, 0], [x + 0.5, 0, 0], [x + 0.5, F * FH, 0]); }
    ctx.line(shafts, '#3a4864', ctx.scene, { segments: true });
    const fl = []; for (let f = 0; f <= F; f++) fl.push([-3, f * FH, 0.6], [5, f * FH, 0.6]); floorL = ctx.line(fl, '#232b3d', ctx.scene, { segments: true });
    carsM = ctx.inst(new THREE.BoxGeometry(0.9, FH * 0.85, 0.9), NC, ctx.acc);
    peopleM = ctx.instProps(ctx.personGeometry('#ffffff'), 300);
    ctx.mesh(new THREE.BoxGeometry(8.5, F * FH, 2.4), '#8fb4ff', { transparent: true, opacity: 0.07, depthWrite: false }).position.set(1, F * FH / 2, -0.2);
    for (let i = 0; i < NC; i++) lbls.push(ctx.label('', '#e9edf5', 0.4));
    for (const f of [0, 5, 10, 15]) { const l = ctx.label(f ? 'Floor ' + f : 'Lobby', '#8d97ab', 0.38); l.position.set(-3.8, f * FH + 0.3, 0.6); }
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(71); cars = Array.from({ length: NC }, () => ({ pos: 0, dir: 0, stops: [], riders: [], load: 0, dwell: 0 })); waiting = []; done = { n: 0, wait: 0, trip: 0 }; acc = 0; clock = 0; },
  rebuild(ctx) { done = { n: 0, wait: 0, trip: 0 }; },
  update(ctx, dt) {
    const P = ctx.P, sdt = Math.min(dt, 0.05) * 3; clock += sdt; acc += sdt * P.rate / 60;
    while (acc >= 1) {
      acc--; let from, to;
      if (rand() < P.lobby / 100) { from = 0; to = 1 + Math.floor(rand() * (F - 1)); }
      else { from = 1 + Math.floor(rand() * (F - 1)); to = rand() < 0.5 ? 0 : 1 + Math.floor(rand() * (F - 1)); if (to === from) to = 0; }
      const call = { from, to, t: clock, car: -1 }; call.car = pick(P, call); waiting.push(call);
      const c = cars[call.car]; if (!c.stops.includes(from)) c.stops.push(from);
    }
    cars.forEach((c, i) => {
      if (c.dwell > 0) { c.dwell -= sdt; return; }
      if (!c.stops.length) { c.dir = 0; return; }
      const up = c.stops.filter(s => s > c.pos - 1e-6), dn = c.stops.filter(s => s < c.pos + 1e-6);
      if (!c.dir) c.dir = up.length >= dn.length ? 1 : -1;
      const tgtList = c.dir > 0 ? up : dn; if (!tgtList.length) { c.dir = -c.dir; return; }
      const tgt = c.dir > 0 ? Math.min(...tgtList) : Math.max(...tgtList);
      const step = sdt / 1.5; if (Math.abs(tgt - c.pos) <= step) {
        c.pos = tgt; c.dwell = 3; c.stops = c.stops.filter(s => s !== tgt);
        const off = c.riders.filter(r => r.to === tgt); off.forEach(r => { done.n++; done.trip += clock - r.board; }); c.riders = c.riders.filter(r => r.to !== tgt);
        const on = waiting.filter(w => w.car === i && w.from === tgt).slice(0, CAP - c.riders.length);
        on.forEach(w => { done.wait += clock - w.t; c.riders.push({ to: w.to, board: clock }); if (!c.stops.includes(w.to)) c.stops.push(w.to); });
        waiting = waiting.filter(w => !on.includes(w)); c.load = c.riders.length;
        if (waiting.some(w => w.car === i && w.from === tgt)) c.stops.push(tgt);
      } else c.pos += Math.sign(tgt - c.pos) * step;
    });
    cars.forEach((c, i) => { ctx.setInst(carsM, i, (i - 1) * 1.6, c.pos * FH + FH * 0.45, 0, 1, 1, 1, ctx.ramp(0.2 + c.load / CAP * 0.8)); ctx.setLabel(lbls[i], c.load + ' aboard'); lbls[i].position.set((i - 1) * 1.6, c.pos * FH + FH + 0.25, 0); });
    const per = {}; for (let k = 0; k < 300; k++) { const w = waiting[k]; if (!w) { ctx.setInst(peopleM, k, 0, -9, 0, 0, 0, 0); continue; } const j = per[w.from] = (per[w.from] || 0) + 1; ctx.setInst(peopleM, k, 2 + j * 0.22, w.from * FH, 0.3, 0.14, 0.14, 0.14, ctx.ramp(Math.min(1, (clock - w.t) / 90))); }
    const n = Math.max(1, done.n), maxw = waiting.reduce((m, w) => Math.max(m, clock - w.t), 0);
    return { wait: done.wait / n, trip: done.trip / n, maxw, q: waiting.length, n: done.n, rule: ['Nearest car', 'Zoned', 'Load-balanced'][Math.round(P.rule)] };
  },
};
