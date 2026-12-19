// Ride-hailing on a 10×10 grid. Ride requests arrive at random, more inside
// a moving hotspot. Each zone's surge multiplier rises with requests per idle
// driver; riders accept with probability m^(−e). Idle drivers drift toward
// neighbouring zones with higher surge.
const G = 10, ND = 60;
let tiles, carsM, riders, lbl, rand, drv, req, acc = 0, stats;

export default {
  id: 'surge-pricing',
  intro: 'A city of ride-hailing zones. Tall red tiles are surging. Riders appear (dots) and drivers (cars) are drawn toward high prices. Watch surge spread demand and supply until the hotspot calms down.',
  params: [
    { key: 'demand', label: 'Requests per minute', min: 10, max: 120, step: 1, value: 50, dp: 0 },
    { key: 'hot', label: 'Share of requests in the hotspot', min: 0, max: 80, step: 1, value: 45, unit: '%', dp: 0 },
    { key: 'k', label: 'Surge sensitivity', min: 0, max: 1.5, step: 0.05, value: 0.6, dp: 2 },
    { key: 'e', label: 'Rider price elasticity', min: 0.2, max: 3, step: 0.05, value: 1.2, dp: 2 },
  ],
  scenarios: [
    { name: 'Concert ends', values: { demand: 70, hot: 65, k: 0.6 }, desc: 'A burst of requests in one area: surge rises and pulls drivers in.' },
    { name: 'Surge off', values: { demand: 70, hot: 65, k: 0 }, desc: 'Without surge, drivers do not move and many requests go unserved.' },
    { name: 'Quiet night', values: { demand: 20, hot: 20, k: 0.6 }, desc: 'Plenty of drivers: prices stay near normal everywhere.' },
  ],
  metrics: [
    { key: 'surge', label: 'Average surge', unit: '×', dp: 2 },
    { key: 'peak', label: 'Highest zone surge', unit: '×', dp: 2 },
    { key: 'served', label: 'Requests served', unit: '%', dp: 1 },
    { key: 'priced', label: 'Riders priced out', unit: '%', dp: 1 },
    { key: 'busy', label: 'Drivers busy', unit: '%', dp: 0 },
    { key: 'rides', label: 'Rides completed', dp: 0 },
  ],
  chart: { key: 'served', label: 'Share of requests served' },
  camera: { pos: [0, 13, 13], target: [0, 0, 0] },
  notes: [
    ['Surge', 'In each zone, multiplier = 1 + k × (waiting riders − idle drivers) ÷ (idle drivers + 1), capped between 1× and 3×.'],
    ['Riders', 'A rider accepts a quote with probability multiplier^(−elasticity). Higher surge prices out some riders and frees drivers for others.'],
    ['Drivers', 'Idle drivers move to the neighbouring zone with the highest surge if it beats their own by 0.1×. A ride takes 2–6 zones of driving.'],
  ],
  fine: 'A stylised marketplace model, not any company’s real algorithm.',
  setup(ctx) {
    tiles = ctx.inst(new ctx.THREE.BoxGeometry(0.95, 1, 0.95), G * G, '#ffffff');
    carsM = ctx.instProps(ctx.carGeometry('#ffffff'), ND); riders = ctx.points(400, 0.18);
    lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 5.5, -5);
  },
  rebuild(ctx) {
    rand = ctx.rng(113);
    drv = Array.from({ length: ND }, () => ({ x: Math.floor(rand() * G), z: Math.floor(rand() * G), busy: 0, tx: 0, tz: 0 }));
    req = []; stats = { all: 0, served: 0, priced: 0 };
  },
  update(ctx, dt) {
    const P = ctx.P, hx = 5 + 3.5 * Math.sin(ctx.t * 0.15), hz = 5 + 3.5 * Math.cos(ctx.t * 0.11);
    const zone = Array.from({ length: G * G }, () => ({ r: 0, d: 0 }));
    for (const q of req) zone[q.z * G + q.x].r++;
    for (const d of drv) if (!d.busy) zone[d.z * G + d.x].d++;
    const surge = zone.map(z => ctx.clamp(1 + P.k * (z.r - z.d) / (z.d + 1), 1, 3));
    acc += dt * P.demand / 60 * 4;
    while (acc >= 1) {
      acc--; stats.all++;
      let x, z; if (rand() < P.hot / 100) { x = Math.round(hx + rand.normal() * 1.2); z = Math.round(hz + rand.normal() * 1.2); } else { x = Math.floor(rand() * G); z = Math.floor(rand() * G); }
      x = ctx.clamp(x, 0, G - 1); z = ctx.clamp(z, 0, G - 1);
      if (rand() > surge[z * G + x] ** -P.e) { stats.priced++; continue; }
      req.push({ x, z, age: 0 });
    }
    for (const d of drv) {
      if (d.busy > 0) { d.busy -= dt * 4; const k = Math.min(1, dt * 1.5); d.x += (d.tx - d.x) * k; d.z += (d.tz - d.z) * k; if (d.busy <= 0) { d.x = Math.round(d.tx); d.z = Math.round(d.tz); } continue; }
      const i = req.findIndex(q => q.x === d.x && q.z === d.z);
      if (i >= 0) { req.splice(i, 1); stats.served++; d.busy = 2 + rand() * 4; d.tx = Math.floor(rand() * G); d.tz = Math.floor(rand() * G); continue; }
      if (rand() < dt * 2) { let best = [d.x, d.z], bs = surge[d.z * G + d.x] + 0.1; for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = d.x + ax, nz = d.z + az; if (nx >= 0 && nx < G && nz >= 0 && nz < G && surge[nz * G + nx] > bs) { bs = surge[nz * G + nx]; best = [nx, nz]; } } d.x = best[0]; d.z = best[1]; }
    }
    req.forEach(q => q.age += dt); req = req.filter(q => q.age < 8);
    const P2 = i => (i - (G - 1) / 2);
    surge.forEach((s, i) => { const h = 0.1 + (s - 1) * 1.6; ctx.setInst(tiles, i, P2(i % G), h / 2 - 0.05, P2(Math.floor(i / G)), 1, h, 1, ctx.ramp(0.35 + (s - 1) / 2 * 0.65)); });
    drv.forEach((d, i) => ctx.setInst(carsM, i, P2(d.x) + 0.15, 0.1 + (surge[Math.round(d.z) * G + Math.round(d.x)] - 1) * 1.6, P2(d.z) + 0.15, 0.09, 0.09, 0.09, d.busy > 0 ? '#ffd166' : '#ffffff'));
    for (let i = 0; i < 400; i++) { const q = req[i]; if (!q) { ctx.setPoint(riders, i, 0, -50, 0); continue; } ctx.setPoint(riders, i, P2(q.x) - 0.25 + (i % 3) * 0.15, 0.2 + (surge[q.z * G + q.x] - 1) * 1.6, P2(q.z) - 0.25, '#ff5a6e'); }
    const avg = surge.reduce((a, b) => a + b, 0) / surge.length;
    ctx.setLabel(lbl, 'Peak surge ' + Math.max(...surge).toFixed(1) + '×');
    return { surge: avg, peak: Math.max(...surge), served: stats.all ? stats.served / stats.all * 100 : 0, priced: stats.all ? stats.priced / stats.all * 100 : 0, busy: drv.filter(d => d.busy > 0).length / ND * 100, rides: stats.served };
  },
};
