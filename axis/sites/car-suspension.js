// Quarter-car model: sprung mass ms (a quarter of the body) on spring k and
// damper c, above unsprung mass mu (wheel) on tyre stiffness kt. The road is
// a series of bumps. Comfort = RMS body acceleration; grip = RMS variation in
// tyre load. Integrated with semi-implicit Euler at 1 ms steps.
let body, wheel, spring, damper, road, carM, lbl, st;

const roadAt = (x, P) => P.bump * (Math.max(0, Math.sin(x * 2 * Math.PI / P.wave)) ** 6) + 0.004 * Math.sin(x * 7.1) + 0.003 * Math.sin(x * 13.7);

export default {
  id: 'car-suspension',
  intro: 'One corner of a car driving over a bumpy road. The body sits on a spring and a shock absorber; the wheel sits on the springy tyre. Soft settings make a smooth ride but let the wheel bounce off the road; stiff ones grip better but shake the passengers.',
  params: [
    { key: 'k', label: 'Spring stiffness (kN/m)', min: 10, max: 120, step: 1, value: 30, dp: 0 },
    { key: 'zeta', label: 'Damping ratio', min: 0.05, max: 1.2, step: 0.01, value: 0.3, dp: 2 },
    { key: 'v', label: 'Speed (km/h)', min: 10, max: 140, step: 1, value: 60, dp: 0 },
    { key: 'bump', label: 'Bump height (cm)', min: 0, max: 12, step: 0.5, value: 3, dp: 1 },
    { key: 'wave', label: 'Bump spacing (m)', min: 2, max: 30, step: 0.5, value: 12, dp: 1 },
  ],
  scenarios: [
    { name: 'Family car', values: { k: 30, zeta: 0.3 }, desc: 'Comfort tuning: the body moves about 1.2 times a second.' },
    { name: 'Sports car', values: { k: 80, zeta: 0.55 }, desc: 'Stiffer and more damped: firmer ride, steadier tyre contact.' },
    { name: 'Worn shocks', values: { k: 30, zeta: 0.07 }, desc: 'Almost no damping: the car keeps bouncing after each bump.' },
  ],
  metrics: [
    { key: 'fn', label: 'Body bounce frequency', unit: 'Hz', dp: 2 },
    { key: 'comfort', label: 'Body vibration (RMS)', unit: 'm/s²', dp: 2 },
    { key: 'grip', label: 'Tyre load variation (RMS)', unit: '%', dp: 1 },
    { key: 'air', label: 'Time with the wheel in the air', unit: '%', dp: 1 },
    { key: 'travel', label: 'Max suspension travel', unit: 'cm', dp: 1 },
    { key: 'zb', label: 'Body height change', unit: 'cm', dp: 2 },
  ],
  chart: { key: 'zb', label: 'Body movement' },
  camera: { pos: [1.5, 1.2, 3.4], target: [0, 0.6, 0] },
  sky: ['#78acdc', '#d6e7f4'],
  fog: false,
  notes: [
    ['Two masses', 'The body (about 350 kg per corner) bounces slowly on the spring; the wheel (about 40 kg) bounces quickly on the tyre at around 10–12 Hz.'],
    ['Damping', 'The shock absorber turns motion into heat. A damping ratio of 0.2–0.4 is typical for comfort; sports cars use more.'],
    ['Trade-off', 'Softer springs isolate the body from bumps but let the wheel lose contact. Engineers tune for both comfort and road holding.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; road = ctx.surface(160, 4, 16, 2.4); body = ctx.group(); ctx.box(1.6, 0.35, 1.1, '#d84a4a', body);
    wheel = ctx.mesh(new T.CylinderGeometry(0.32, 0.32, 0.22, 24), '#1b2433'); wheel.rotation.x = Math.PI / 2; const hub = ctx.mesh(new T.CylinderGeometry(0.18, 0.18, 0.23, 16), '#c9ced9', { metalness: 0.7 }, wheel);
    spring = ctx.line([], '#ffd166'); damper = ctx.line([], '#8d97ab'); lbl = ctx.label('', '#1b2433', 0.15); lbl.position.set(0, 1.6, 0);
  },
  rebuild(ctx) { const P = ctx.P, ms = 350, mu = 40, k = P.k * 1000, c = 2 * P.zeta * Math.sqrt(k * ms); st = { ms, mu, k, c, kt: 220000, zs: 0, vs: 0, zu: 0, vu: 0, x: 0, acc: [], load: [], air: 0, n: 0, travel: 0 }; },
  update(ctx, dt) {
    const P = ctx.P, Pm = { ...P, bump: P.bump / 100 }, v = P.v / 3.6, s = st;
    for (let i = 0; i < Math.round(dt / 0.001); i++) {
      s.x += v * 0.001; const zr = roadAt(s.x, Pm), W0 = (s.ms + s.mu) * 9.81, tyre = Math.max(0, W0 + s.kt * (zr - s.zu)), Fs = s.k * (s.zu - s.zs) + s.c * (s.vu - s.vs);
      const as = Fs / s.ms, au = (tyre - W0 - Fs) / s.mu; s.vs += as * 0.001; s.vu += au * 0.001; s.zs += s.vs * 0.001; s.zu += s.vu * 0.001;
      s.acc.push(as); s.load.push(tyre); if (tyre <= 0) s.air++; s.n++; s.travel = Math.max(s.travel, Math.abs(s.zu - s.zs));
      if (s.acc.length > 6000) { s.acc.shift(); s.load.shift(); }
    }
    ctx.setSurface(road, (u) => [roadAt(s.x + (u - 0.5) * 16, Pm), new ctx.THREE.Color('#3a3f4a')]);
    const wy = 0.32 + s.zu + 0, by = 0.85 + s.zs; wheel.position.set(0, wy, 0.55); wheel.rotation.y = 0; wheel.rotation.z = -s.x / 0.32; body.position.set(0, by, 0);
    const coil = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * 14 * Math.PI; coil.push([Math.cos(a) * 0.08, wy + (by - 0.17 - wy) * t, 0.3 + Math.sin(a) * 0.08]); } ctx.setLine(spring, coil); ctx.setLine(damper, [[0.2, wy, 0.3], [0.2, by - 0.17, 0.3]]);
    const rms = a => Math.sqrt(a.reduce((p, x) => p + x * x, 0) / Math.max(1, a.length)), W = (s.ms + s.mu) * 9.81, lm = s.load.reduce((p, x) => p + x, 0) / Math.max(1, s.load.length);
    const fn = Math.sqrt(s.k * s.kt / (s.k + s.kt) / s.ms) / (2 * Math.PI);
    ctx.setLabel(lbl, `${P.v} km/h`);
    return { fn, comfort: rms(s.acc), grip: Math.sqrt(s.load.reduce((p, x) => p + (x - W) ** 2, 0) / Math.max(1, s.load.length)) / W * 100, air: s.air / Math.max(1, s.n) * 100, travel: s.travel * 100, zb: s.zs * 100 };
  },
};
