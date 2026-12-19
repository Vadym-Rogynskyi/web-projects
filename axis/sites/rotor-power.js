// Wind turbine power: P = ½ρ·A·Cp·v³ between cut-in and rated speed,
// held at rated power up to cut-out, zero above. The Betz limit caps Cp at
// 16/27 ≈ 0.593. Wind is a mean speed plus gusts (an Ornstein–Uhlenbeck process).
const RHO = 1.225, NP = 260;
let hub, blades, curve, dot, flow, lbl, rand, wind, energy = 0, time = 0, rot = 0, pts;

function power(P, v) {
  if (v < P.cutin || v > 25) return 0;
  const A = Math.PI * (P.D / 2) ** 2, p = 0.5 * RHO * A * P.cp * v ** 3 / 1e6;
  return Math.min(p, P.rated);
}

export default {
  id: 'rotor-power',
  intro: 'A turbine turns in gusty wind. On the right is its power curve: nothing below cut-in, a steep cube-law climb, a flat top at rated power and a shutdown in storms. The dot rides the curve as the wind changes.',
  params: [
    { key: 'D', label: 'Rotor diameter (m)', min: 60, max: 240, step: 1, value: 150, dp: 0 },
    { key: 'rated', label: 'Rated power (MW)', min: 1, max: 15, step: 0.1, value: 6, dp: 1 },
    { key: 'cp', label: 'Power coefficient Cp', min: 0.3, max: 0.593, step: 0.005, value: 0.45, dp: 3 },
    { key: 'cutin', label: 'Cut-in speed (m/s)', min: 2, max: 5, step: 0.1, value: 3, dp: 1 },
    { key: 'mean', label: 'Mean wind speed (m/s)', min: 3, max: 16, step: 0.1, value: 8, dp: 1 },
    { key: 'gust', label: 'Gustiness', min: 0, max: 4, step: 0.05, value: 1.5, dp: 2 },
  ],
  scenarios: [
    { name: 'Average site', values: { mean: 7.5, gust: 1.5 }, desc: 'A typical onshore site: the turbine spends most time on the steep part of the curve.' },
    { name: 'Offshore', values: { mean: 10.5, gust: 1.2 }, desc: 'Stronger, steadier wind: rated power much of the time.' },
    { name: 'Storm', values: { mean: 22, gust: 3.5 }, desc: 'Gusts above 25 m/s trigger shutdown to protect the machine.' },
  ],
  metrics: [
    { key: 'v', label: 'Wind speed now', unit: 'm/s', dp: 1 },
    { key: 'p', label: 'Power now', unit: 'MW', dp: 2 },
    { key: 'cf', label: 'Capacity factor (running)', unit: '%', dp: 1 },
    { key: 'betz', label: 'Betz limit power at this wind', unit: 'MW', dp: 2 },
    { key: 'vr', label: 'Rated wind speed', unit: 'm/s', dp: 1 },
    { key: 'rpm', label: 'Rotor speed (tip-speed ratio 7)', unit: 'rpm', dp: 1 },
  ],
  chart: { key: 'p', label: 'Power output' },
  camera: { pos: [-14, 9, 26], target: [6, 7, 0] },
  notes: [
    ['Cube law', 'The energy in wind grows with the cube of its speed: double the wind and there is eight times the power. Area grows with the square of the rotor diameter.'],
    ['Betz limit', 'No turbine can capture more than 16/27 (59.3%) of the wind’s kinetic energy, because the air must keep moving past the rotor. Modern turbines reach Cp around 0.45–0.5.'],
    ['Capacity factor', 'Average output ÷ rated power, tracked over the run. Rated wind speed is where the cube-law curve reaches rated power.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    ctx.mesh(new THREE.CylinderGeometry(0.18, 0.35, 10, 16), '#d9dde6').position.set(0, 5, 0);
    hub = ctx.group(); hub.position.set(0, 10, 0.5);
    ctx.mesh(new THREE.SphereGeometry(0.35, 16, 12), '#ffffff', {}, hub);
    blades = []; for (let i = 0; i < 3; i++) { const b = ctx.mesh(new THREE.BoxGeometry(0.25, 4.5, 0.06), '#ffffff', {}, hub); b.geometry.translate(0, 2.25, 0); b.rotation.z = i * Math.PI * 2 / 3; blades.push(b); }
    ctx.floor(40, 40);
    curve = ctx.line([], ctx.acc); dot = ctx.ball(0.25, '#ffffff');
    flow = ctx.points(NP, 0.12); lbl = ctx.label('', '#ffffff', 0.55);
    rand = ctx.rng(73); wind = 8; pts = Array.from({ length: NP }, () => [rand() * 30 - 15, 5 + rand() * 10, rand() * 8 - 4]);
    const ax = [ctx.label('wind speed →', '#8d97ab', 0.45), ctx.label('power ↑', '#8d97ab', 0.45)]; ax[0].position.set(14, -0.5, 0); ax[1].position.set(4.5, 9.5, 0);
  },
  rebuild(ctx) {
    const P = ctx.P, c = []; for (let v = 0; v <= 28; v += 0.25) c.push([6 + v * 0.5, power(P, v) / P.rated * 8, 0]);
    ctx.setLine(curve, c); energy = 0; time = 0;
  },
  update(ctx, dt) {
    const P = ctx.P;
    wind += (P.mean - wind) * dt * 0.3 + P.gust * Math.sqrt(dt) * rand.normal() * 0.8; wind = Math.max(0, wind);
    const p = power(P, wind); energy += p * dt; time += dt;
    const omega = p > 0 || (wind >= P.cutin && wind <= 25) ? 7 * Math.min(wind, 12) / (P.D / 2) : 0;
    rot += omega * dt * 3; hub.rotation.z = -rot;
    dot.position.set(6 + wind * 0.5, p / P.rated * 8, 0);
    pts.forEach((q, i) => { q[0] += wind * dt * 0.6; if (q[0] > 15) { q[0] = -15; q[1] = 5 + rand() * 10; } ctx.setPoint(flow, i, q[0], q[1], q[2] - 6, ctx.ramp(wind / 20)); });
    ctx.setLabel(lbl, wind > 25 ? 'Storm shutdown' : p >= P.rated ? 'Rated power' : wind < P.cutin ? 'Too little wind' : p.toFixed(2) + ' MW'); lbl.position.set(0, 15.5, 0);
    const A = Math.PI * (P.D / 2) ** 2, vr = Math.cbrt(P.rated * 1e6 / (0.5 * RHO * A * P.cp));
    return { v: wind, p, cf: energy / Math.max(time, 1e-6) / P.rated * 100, betz: 0.5 * RHO * A * 16 / 27 * wind ** 3 / 1e6, vr, rpm: omega * 60 / (2 * Math.PI) };
  },
};
