// A one-way avenue with six signals. Each light has the same cycle and
// green share; each is offset from the one before. Cars arrive at random,
// drive at the speed limit and stop for red lights and for the car ahead.
// The ideal progression speed is spacing ÷ offset.
const NS = 6, MAXC = 120, ROAD = 1500; // metres
let lights = [], poles, carsM, lbl, rand, cars, acc = 0, done, stats;

export default {
  id: 'green-wave',
  intro: 'Cars flow along an avenue through six traffic lights. When each light turns green just as the platoon arrives, cars sail through: a green wave. Change the offset or the speed and watch queues form.',
  params: [
    { key: 'cycle', label: 'Signal cycle (s)', min: 40, max: 140, step: 1, value: 80, dp: 0 },
    { key: 'green', label: 'Green share of the cycle', min: 25, max: 75, step: 1, value: 50, unit: '%', dp: 0 },
    { key: 'offset', label: 'Offset between lights (s)', min: 0, max: 60, step: 0.5, value: 18, dp: 1 },
    { key: 'speed', label: 'Speed limit (km/h)', min: 30, max: 70, step: 1, value: 50, dp: 0 },
    { key: 'flow', label: 'Arrivals (cars per minute)', min: 4, max: 30, step: 1, value: 14, dp: 0 },
  ],
  scenarios: [
    { name: 'Green wave', values: { offset: 18, speed: 50 }, desc: 'Offset matches spacing ÷ speed (250 m at 50 km/h): almost no stops.' },
    { name: 'All together', values: { offset: 0, speed: 50 }, desc: 'All lights change at once: cars catch reds at every other light.' },
    { name: 'Wrong speed', values: { offset: 18, speed: 32 }, desc: 'Driving too slowly for the wave makes cars fall behind the greens.' },
  ],
  metrics: [
    { key: 'delay', label: 'Average delay per car', unit: 's', dp: 1 },
    { key: 'stops', label: 'Average stops per car', dp: 2 },
    { key: 'tput', label: 'Cars through per hour', dp: 0 },
    { key: 'prog', label: 'Ideal wave speed', unit: 'km/h', dp: 1 },
    { key: 'queue', label: 'Cars waiting now', dp: 0 },
    { key: 'n', label: 'Cars completed', dp: 0 },
  ],
  chart: { key: 'delay', label: 'Average delay per car' },
  camera: { pos: [2, 12, 10], target: [0, 0, 0.5] },
  notes: [
    ['Signal timing', 'Every light runs the same cycle. Light k turns green k × offset seconds after the first, so a car driving at spacing ÷ offset meets green after green.'],
    ['Cars', 'Each car accelerates toward the speed limit, keeps at least an 8 m gap plus a 1.2 s headway behind the car ahead, and stops at a red stop line if it cannot clear it.'],
    ['Delay', 'Delay = actual travel time − free-flow time over 1.5 km. The lights are 250 m apart.'],
  ],
  setup(ctx) {
    const { THREE } = ctx, K = 20 / ROAD;
    const road = ctx.mesh(new THREE.PlaneGeometry(22, 1.6), '#262c38'); road.rotation.x = -Math.PI / 2;
    poles = ctx.inst(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), NS, '#8d97ab');
    for (let i = 0; i < NS; i++) { const x = ((i + 1) * 250 - ROAD / 2) * K; ctx.setInst(poles, i, x, 0.8, -1.1); lights.push(ctx.ball(0.18, '#ff5a6e')); lights[i].position.set(x, 1.7, -1.1); }
    carsM = ctx.instProps(ctx.carGeometry('#ffffff'), MAXC);
    const rr = ctx.rng(4); for (let x = -10; x <= 10; x += 1.6) for (const z of [-2.6, 2.6]) { const b = ctx.building(1.2, 0.5 + rr() * 1.3, 1.2, ctx.scene, Math.floor(rr() * 99)); b.position.x = x; b.position.z = z * 1.1; }
    for (let x = -9.2; x <= 10; x += 1.6) for (const z of [-1.4, 1.4]) { const t = ctx.tree(); t.scale.setScalar(0.22); t.position.set(x, 0, z); }
    lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 4, 0);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(67); cars = []; stats = { n: 0, delay: 0, stops: 0, t: 0 }; acc = 0; },
  rebuild(ctx) { stats = { n: 0, delay: 0, stops: 0, t: 0 }; },
  update(ctx, dt) {
    const P = ctx.P, vmax = P.speed / 3.6, K = 20 / ROAD, sim = Math.min(dt, 0.05) * 6;
    const isGreen = (i, t) => { const ph = ((t - i * P.offset) % P.cycle + P.cycle) % P.cycle; return ph < P.cycle * P.green / 100; };
    stats.t += sim; this._clock = (this._clock || 0) + sim; const t = this._clock;
    acc += sim * P.flow / 60;
    if (acc >= 1 && cars.length < MAXC && (!cars.length || cars.at(-1).x > 12)) { acc--; cars.push({ x: 0, v: vmax, t0: t, stops: 0, stopped: false }); }
    for (let k = 0; k < cars.length; k++) {
      const c = cars[k], ahead = cars[k - 1];
      let limit = vmax;
      if (ahead) { const gap = ahead.x - c.x - 8; limit = Math.min(limit, Math.max(0, gap / 1.2)); }
      for (let i = 0; i < NS; i++) { const sx = (i + 1) * 250, d = sx - c.x; if (d > 0 && d < 60 && !isGreen(i, t)) { const canClear = d < c.v * 1.0; if (!canClear) limit = Math.min(limit, Math.max(0, (d - 2) / 2.5)); } }
      const a = limit > c.v ? 2.5 : -6; c.v = Math.max(0, Math.min(limit, c.v + a * sim)); c.x += c.v * sim;
      if (c.v < 0.5 && !c.stopped) { c.stopped = true; c.stops++; } if (c.v > 3) c.stopped = false;
    }
    while (cars.length && cars[0].x > ROAD) { const c = cars.shift(); stats.n++; stats.delay += t - c.t0 - ROAD / vmax; stats.stops += c.stops; }
    for (let i = 0; i < NS; i++) lights[i].material.color.set(isGreen(i, t) ? '#5ae07a' : '#ff5a6e');
    for (let k = 0; k < MAXC; k++) { const c = cars[k]; if (c) ctx.setInst(carsM, k, (c.x - ROAD / 2) * K, 0, 0.3, 0.06, 0.06, 0.06, c.v < 1 ? '#ff5a6e' : ctx.ramp(c.v / vmax)); else ctx.setInst(carsM, k, 0, -9, 0, 0, 0, 0); }
    const q = cars.filter(c => c.v < 1).length, n = Math.max(1, stats.n);
    ctx.setLabel(lbl, `${q} cars stopped · ${(stats.stops / n).toFixed(2)} stops per car`);
    return { delay: stats.delay / n, stops: stats.stops / n, tput: stats.n / Math.max(stats.t, 1) * 3600, prog: P.offset > 0 ? 250 / P.offset * 3.6 : Infinity, queue: q, n: stats.n };
  },
};
