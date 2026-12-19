// Two-stage rocket on a flat-Earth gravity turn (no drag). Each stage burns
// at constant thrust; mass flow = thrust / (Isp·g0). Ideal Δv per stage is
// Isp·g0·ln(m_start/m_end) (Tsiolkovsky); gravity loss is what falls short.
const G0 = 9.80665, KM = 0.02;
let rocket, path, stageMark, lbl, sim, run;

function plan(P) {
  const pay = P.pay, s2p = P.p2, s2d = P.p2 * P.dry / 100, s1p = P.p1, s1d = P.p1 * P.dry / 100;
  const m0 = pay + s2p + s2d + s1p + s1d, m1 = m0 - s1p, m2 = pay + s2p + s2d, m3 = pay + s2d;
  return { m0, m1, m2, m3, dv1: P.isp1 * G0 * Math.log(m0 / m1), dv2: P.isp2 * G0 * Math.log(m2 / m3), T1: 1.45 * m0 * G0, T2: 0.95 * m2 * G0 };
}
function simulate(P) {
  const p = plan(P), pts = []; let x = 0, y = 0, vx = 0, vy = 0, m = p.m0, t = 0, stage = 1, sepT = 0, sepPt = null;
  while (t < 1200) {
    const T = stage === 1 ? p.T1 : stage === 2 ? p.T2 : 0, isp = stage === 1 ? P.isp1 : P.isp2;
    const tilt = Math.min(Math.PI / 2 * 0.98, t < 10 ? 0 : (t - 10) / P.turn * Math.PI / 2);
    const ax = T / m * Math.sin(tilt), ay = T / m * Math.cos(tilt) - G0;
    vx += ax; vy += ay; x += vx; y += vy; if (T) m -= T / (isp * G0); t += 1;
    if (stage === 1 && m <= p.m1) { stage = 2; m = p.m2; sepT = t; sepPt = [x, y]; }
    if (stage === 2 && m <= p.m3) { stage = 3; pts.push([x, y, t, Math.hypot(vx, vy)]); break; }
    if (y < 0 && t > 20) break;
    pts.push([x, y, t, Math.hypot(vx, vy)]);
  }
  const last = pts.at(-1);
  return { pts, p, sepT, sepPt, bo: last, v: last[3], alt: last[1] };
}

export default {
  id: 'stage-two',
  intro: 'A two-stage rocket lifts off, pitches over and drops its first stage. The trail is its path (heights in kilometres). The readout compares the ideal rocket-equation speed with what it really reaches after fighting gravity.',
  params: [
    { key: 'pay', label: 'Payload (t)', min: 1, max: 25, step: 0.5, value: 8, dp: 1 },
    { key: 'p1', label: 'Stage 1 propellant (t)', min: 100, max: 500, step: 5, value: 400, dp: 0 },
    { key: 'p2', label: 'Stage 2 propellant (t)', min: 20, max: 120, step: 1, value: 90, dp: 0 },
    { key: 'dry', label: 'Structure as % of propellant', min: 4, max: 15, step: 0.5, value: 7, unit: '%', dp: 1 },
    { key: 'isp1', label: 'Stage 1 specific impulse (s)', min: 250, max: 340, step: 1, value: 300, dp: 0 },
    { key: 'isp2', label: 'Stage 2 specific impulse (s)', min: 300, max: 460, step: 1, value: 345, dp: 0 },
    { key: 'turn', label: 'Pitch-over duration (s)', min: 80, max: 400, step: 5, value: 220, dp: 0 },
  ],
  scenarios: [
    { name: 'Kerosene', values: { isp1: 300, isp2: 345, dry: 7, pay: 8 }, desc: 'A typical kerosene-fuelled two-stage launcher.' },
    { name: 'Hydrogen upper', values: { isp1: 300, isp2: 450, dry: 9, pay: 8 }, desc: 'A hydrogen upper stage adds a lot of Δv despite heavier tanks.' },
    { name: 'Heavy payload', values: { isp1: 300, isp2: 345, dry: 7, pay: 22 }, desc: 'Tripling the payload cuts the final speed sharply.' },
  ],
  metrics: [
    { key: 'dv', label: 'Ideal Δv (both stages)', unit: 'm/s', dp: 0 },
    { key: 'v', label: 'Speed reached at burnout', unit: 'm/s', dp: 0 },
    { key: 'loss', label: 'Gravity loss', unit: 'm/s', dp: 0 },
    { key: 'alt', label: 'Burnout altitude', unit: 'km', dp: 0 },
    { key: 'sep', label: 'Stage separation time', unit: 's', dp: 0 },
    { key: 'orb', label: 'Share of orbital speed (7.8 km/s)', unit: '%', dp: 0 },
  ],
  chart: { key: 'alt', label: 'Burnout altitude' },
  camera: { pos: [14, 5, 30], target: [14, 3.5, 0] },
  fog: false,
  notes: [
    ['Rocket equation', 'Δv = Isp × g₀ × ln(start mass ÷ end mass). Staging throws away the empty first-stage tanks, so the second stage starts much lighter.'],
    ['The flight', 'The rocket climbs straight up for 10 seconds, then tilts steadily toward horizontal over the pitch-over time. Thrust-to-weight is 1.45 at lift-off and 0.95 for the upper stage.'],
    ['Losses', 'Gravity loss = ideal Δv − speed reached. It is the price of climbing while thrusting. This model ignores air drag and Earth’s curvature.'],
  ],
  fine: 'A teaching model on a flat Earth with no air; it does not reach a real orbit.',
  setup(ctx) {
    ctx.line([[-5, 0, 0], [60, 0, 0]], '#3a4864'); ctx.floor(70, 35, -0.02);
    rocket = ctx.mesh(new ctx.THREE.ConeGeometry(0.25, 1.1, 12), '#ffffff'); path = ctx.line([], ctx.acc);
    stageMark = ctx.ball(0.25, '#ff8c5a'); lbl = ctx.label('', '#ffffff', 0.7);
    for (let k = 100; k <= 400; k += 100) { const l = ctx.label(k + ' km', '#8d97ab', 0.5); l.position.set(-2, k * KM, 0); }
  },
  rebuild(ctx) { run = simulate(ctx.P); },
  update(ctx) {
    const pts = run.pts, dur = 10, k = ctx.clamp((ctx.t % (dur + 3)) / dur, 0, 1), i = Math.floor(k * (pts.length - 1)), p = pts[i];
    const X = q => q[0] / 1000 * KM, Y = q => q[1] / 1000 * KM;
    rocket.position.set(X(p), Y(p) + 0.5, 0);
    const q = pts[Math.min(i + 1, pts.length - 1)]; rocket.rotation.z = -Math.atan2(q[0] - p[0], q[1] - p[1] + 1e-6);
    ctx.setLine(path, pts.slice(0, i + 1).map(q2 => [X(q2), Y(q2), 0]));
    stageMark.visible = !!run.sepPt && p[2] >= run.sepT; if (run.sepPt) stageMark.position.set(X(run.sepPt), Y(run.sepPt), 0);
    ctx.setLabel(lbl, `t+${p[2]}s · ${(p[1] / 1000).toFixed(0)} km · ${(p[3] / 1000).toFixed(2)} km/s`); lbl.position.set(X(p), Y(p) + 2, 0);
    const dv = run.p.dv1 + run.p.dv2;
    return { dv, v: run.v, loss: dv - run.v, alt: run.alt / 1000, sep: run.sepT, orb: run.v / 7800 * 100 };
  },
};
