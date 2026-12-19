// Stopping distance = reaction distance v·t_r + braking distance v²/(2 μ g),
// on a slope add g·sinθ. Three lanes: dry (μ 0.8), wet (0.5), ice (0.1),
// each with a car braking from the same speed toward a crossing child figure.
const G = 9.81, SURF = [['Dry', 0.8, '#3a3f4a'], ['Wet', 0.5, '#2e3d52'], ['Ice', 0.1, '#cfe4f2']];
let cars = [], lbls = [], peds, lines, st;

export default {
  id: 'braking-distance',
  intro: 'Three identical cars see a hazard at the same moment: one on a dry road, one on a wet road, one on ice. Each first travels during the driver’s reaction time, then brakes. Stopping distance grows with the square of speed, which is why a few km/h near a school matter.',
  params: [
    { key: 'kmh', label: 'Speed (km/h)', min: 20, max: 130, step: 1, value: 50, dp: 0 },
    { key: 'tr', label: 'Reaction time (s)', min: 0.5, max: 2.5, step: 0.05, value: 1.5, dp: 2 },
    { key: 'slope', label: 'Downhill slope', min: 0, max: 10, step: 0.5, value: 0, unit: '%', dp: 1 },
    { key: 'gap', label: 'Distance to the hazard (m)', min: 10, max: 120, step: 1, value: 30, dp: 0 },
  ],
  scenarios: [
    { name: 'Town at 50', values: { kmh: 50, tr: 1.5, gap: 30 }, desc: 'On a dry road the car stops in about 33 m. On ice, it is still moving fast at 30 m.' },
    { name: 'School zone 30', values: { kmh: 30, tr: 1.5, gap: 30 }, desc: 'At 30 km/h the dry and wet cars stop well short.' },
    { name: 'Distracted', values: { kmh: 50, tr: 2.5, gap: 30 }, desc: 'A glance at a phone adds a full second of travel before braking.' },
  ],
  metrics: [
    { key: 'react', label: 'Reaction distance', unit: 'm', dp: 1 },
    { key: 'dry', label: 'Stopping distance, dry', unit: 'm', dp: 1 },
    { key: 'wet', label: 'Stopping distance, wet', unit: 'm', dp: 1 },
    { key: 'ice', label: 'Stopping distance, ice', unit: 'm', dp: 1 },
    { key: 'hit', label: 'Impact speed on wet road at the hazard', unit: 'km/h', dp: 0 },
    { key: 'safe', label: 'Highest dry speed that stops in time', unit: 'km/h', dp: 0 },
  ],
  chart: { key: 'dry', label: 'Dry stopping distance' },
  camera: { pos: [-12, 14, 26], target: [22, 0, 0] },
  sky: ['#78acdc', '#d6e7f4'],
  fog: false,
  notes: [
    ['Two parts', 'Reaction distance = speed × reaction time (about 1–1.5 s for an alert driver). Braking distance = v²/(2μg): double the speed, four times the braking distance.'],
    ['Grip', 'Typical tyre–road friction: about 0.7–0.9 dry asphalt, 0.4–0.6 wet, 0.05–0.15 on ice.'],
    ['Slopes', 'Downhill, gravity works against the brakes: the deceleration becomes g(μ − slope).'],
  ],
  setup(ctx) {
    const T = ctx.THREE;
    SURF.forEach(([n, mu, col], i) => { const r = ctx.mesh(new T.PlaneGeometry(160, 3.4), col, { roughness: i === 2 ? 0.1 : 0.8 }); r.rotation.x = -Math.PI / 2; r.position.set(60, 0.01, (i - 1) * 4); const c = ctx.car(['#d84a4a', '#3a6bd1', '#ffd166'][i]); c.scale.setScalar(1.3); cars.push(c); const l = ctx.label(n, '#1b2433', 0.8); lbls.push(l); });
    const g = ctx.mesh(new T.PlaneGeometry(300, 60), '#5c8f4e'); g.rotation.x = -Math.PI / 2; peds = ctx.group(); for (let i = 0; i < 3; i++) { const p = ctx.person('#ff8a3d', peds); p.scale.setScalar(0.75); p.position.z = (i - 1) * 4; }
    lines = ctx.line([], '#ffffff', ctx.scene, { segments: true, opacity: 0.8 });
    for (let i = 0; i < 16; i++) { const t = ctx.tree(); t.position.set(i * 9 - 10, 0, i % 2 ? 10 : -10); t.scale.setScalar(1.5); }
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P, v = P.kmh / 3.6, s = P.slope / 100, cyc = 9, t = ctx.t % cyc, react = v * P.tr;
    const stopD = mu => react + v * v / (2 * G * Math.max(0.01, mu - s));
    peds.position.set(P.gap, 0, 0);
    ctx.setLine(lines, [[0, 0.03, -6], [0, 0.03, 6], [P.gap, 0.03, -6], [P.gap, 0.03, 6]]);
    SURF.forEach(([n, mu], i) => {
      const a = G * Math.max(0.01, mu - s); let x;
      if (t < P.tr) x = v * t; else { const tb = t - P.tr, ts = v / a; x = react + (tb < ts ? v * tb - a * tb * tb / 2 : v * v / (2 * a)); }
      x = Math.min(x, 140); cars[i].position.set(x - 2, 0, (i - 1) * 4); cars[i].rotation.y = 0;
      ctx.setLabel(lbls[i], `${n}: ${stopD(mu).toFixed(0)} m`); lbls[i].position.set(x - 2, 2.4, (i - 1) * 4);
    });
    const aw = G * Math.max(0.01, 0.5 - s), dleft = P.gap - react, hit = dleft <= 0 ? v : Math.sqrt(Math.max(0, v * v - 2 * aw * dleft));
    const ad = G * Math.max(0.01, 0.8 - s), vsafe = -ad * P.tr + Math.sqrt((ad * P.tr) ** 2 + 2 * ad * P.gap);
    return { react, dry: stopD(0.8), wet: stopD(0.5), ice: stopD(0.1), hit: hit * 3.6, safe: vsafe * 3.6 };
  },
};
