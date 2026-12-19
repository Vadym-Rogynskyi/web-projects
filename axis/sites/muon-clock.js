// Muons made ~15 km up by cosmic rays have a rest lifetime of 2.197 µs.
// Without time dilation, at v ≈ c they would travel only ~660 m on average.
// With γ = 1/√(1−β²), the lab-frame lifetime is γτ, so many reach the ground.
// Shown: a shower of muons, each decaying at a random time, with and without
// relativity side by side.
const TAU = 2.197e-6, C = 2.998e8, N = 400;
let rel, cls, lbl, rand, muR, muC, born;

export default {
  id: 'muon-clock',
  intro: 'Cosmic rays create muons high in the atmosphere. Muons live about 2.2 millionths of a second, far too short to cross 15 km even at light speed. Yet detectors on the ground catch plenty. Left: the world without relativity. Right: the real one, where the muons’ clocks run slow.',
  params: [
    { key: 'beta', label: 'Muon speed (fraction of light speed)', min: 0.9, max: 0.9999, step: 0.0001, value: 0.995, dp: 4 },
    { key: 'h', label: 'Production height (km)', min: 2, max: 20, step: 0.1, value: 15, dp: 1 },
  ],
  scenarios: [
    { name: 'Typical muon', values: { beta: 0.995, h: 15 }, desc: 'γ ≈ 10: the average muon travels about 6.6 km instead of 660 m.' },
    { name: 'Mount Washington', values: { beta: 0.994, h: 1.9 }, desc: 'The 1963 Frisch–Smith experiment counted muons on a 1,907 m mountain and at sea level.' },
    { name: 'Very energetic', values: { beta: 0.9999, h: 15 }, desc: 'γ ≈ 71: almost all survive to the ground.' },
  ],
  metrics: [
    { key: 'gamma', label: 'Time dilation factor γ', dp: 2 },
    { key: 'dClass', label: 'Mean range without relativity', unit: 'm', dp: 0 },
    { key: 'dRel', label: 'Mean range with relativity', unit: 'km', dp: 2 },
    { key: 'pC', label: 'Reach ground (no relativity)', unit: '%', dp: 4 },
    { key: 'pR', label: 'Reach ground (relativity)', unit: '%', dp: 2 },
    { key: 'own', label: 'Trip time on the muon’s clock', unit: 'µs', dp: 2 },
  ],
  chart: { key: 'pR', label: 'Share reaching the ground' },
  camera: { pos: [0, 4, 15], target: [0, 4, 0] },
  sky: ['#0d1a33', '#2a4a78'],
  notes: [
    ['Time dilation', 'A clock moving at speed v ticks slower by γ = 1/√(1 − v²/c²) as seen from the ground. At 99.5% of light speed, γ ≈ 10.'],
    ['From the muon’s view', 'In the muon’s frame its clock is normal, but the atmosphere is length-contracted by γ: 15 km shrinks to about 1.5 km. Both views give the same count.'],
    ['Survival', 'The share surviving is e^(−h/(γβcτ)). Without relativity it would be e^(−h/(βcτ)) — about one in ten million for 15 km.'],
  ],
  fine: 'Muons lose some energy in the air on the way down; this model keeps the speed constant.',
  setup(ctx) {
    const T = ctx.THREE; rel = ctx.points(N, 0.12); cls = ctx.points(N, 0.12);
    const g = ctx.mesh(new T.PlaneGeometry(20, 6), '#2f5a3a'); g.rotation.x = -Math.PI / 2; g.position.z = 0;
    for (const [x, t] of [[-3.5, 'No relativity'], [3.5, 'Relativity']]) { const l = ctx.label(t, '#e9edf5', 0.5); l.position.set(x, 9.3, 0); const d = ctx.box(2.4, 0.3, 1.2, '#3a6bd1'); d.position.set(x, 0.15, 0); }
    lbl = ctx.label('', '#ffd166', 0.45); lbl.position.set(0, -0.6, 2);
    ctx.building(1.2, 2.2, 1.2, ctx.scene, 4).position.set(-8, 1.1, -1); ctx.building(1, 1.6, 1, ctx.scene, 7).position.set(8, 0.8, -1);
  },
  rebuild(ctx) { rand = ctx.rng(31); born = [...Array(N)].map(() => ({ x: rand() * 2.4 - 1.2, z: rand() * 1.2 - 0.6, u: -Math.log(rand() || 1e-9), d: rand() * 1.5 })); },
  update(ctx) {
    const P = ctx.P, b = P.beta, gam = 1 / Math.sqrt(1 - b * b), H = P.h * 1000, v = b * C, cycle = 3.5, t = (ctx.t % cycle) / cycle; // fraction of trip
    const sY = 9 / H; let hitR = 0, hitC = 0;
    born.forEach((m, i) => {
      const travel = Math.max(0, t * 1.15 - m.d * 0.1) * H; // metres travelled so far
      const lifeC = m.u * TAU * v, lifeR = lifeC * gam; // decay distance
      const yc = (H - Math.min(travel, lifeC, H)) * sY, yr = (H - Math.min(travel, lifeR, H)) * sY;
      const deadC = travel > lifeC, deadR = travel > lifeR;
      ctx.setPoint(cls, i, -3.5 + m.x, yc + 0.3, m.z, deadC ? '#3a4258' : '#7cf0c5'); ctx.setPoint(rel, i, 3.5 + m.x, yr + 0.3, m.z, deadR ? '#3a4258' : '#ffd166');
      if (lifeR >= H) hitR++; if (lifeC >= H) hitC++;
    });
    const pR = Math.exp(-H / (gam * v * TAU)), pC = Math.exp(-H / (v * TAU));
    ctx.setLabel(lbl, `ground counts · without: ${hitC} · with: ${hitR} of ${N}`);
    return { gamma: gam, dClass: v * TAU, dRel: gam * v * TAU / 1000, pC: pC * 100, pR: pR * 100, own: H / v / gam * 1e6 };
  },
};
