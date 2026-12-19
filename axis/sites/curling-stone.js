// A curling stone (19.96 kg) slides with friction deceleration μg and curls
// sideways in the direction of its rotation. The curl acceleration grows as the
// stone slows, a ∝ μg·c/(v + 0.25), so most of the curl happens near the end.
// Sweeping lowers μ by the chosen percent over the swept part of the path.
const TEE = 28.35; // release (near hog line) to the tee, metres (approx.)
let stone, path, sweepers = [], lbl, shot;

function slide(P) {
  let x = 0, z = 0, vx = 0, vz = P.v0, t = 0; const pts = [[0, 0]];
  vx = vz * (-P.aim / 100) / TEE;
  while (vz > 0.005 && t < 40) {
    const mu = 0.0168 * (z < TEE * P.sweep / 100 ? 1 - P.sweepCut / 100 : 1), v = Math.hypot(vx, vz), a = mu * 9.81;
    vz -= a * vz / v * 0.02; vx -= a * vx / v * 0.02; vx += P.turn * a * 0.13 / (v + 0.25) * 0.02;
    x += vx * 0.02; z += vz * 0.02; t += 0.02; pts.push([x, z]);
  }
  return { pts, x, z, t };
}

export default {
  id: 'curling-stone',
  intro: 'A stone slides 28 m down the ice and curls into the house. Its spin decides which way it bends, and sweepers polish the ice in front of it to make it travel further and curl less.',
  params: [
    { key: 'v0', label: 'Release speed (m/s)', min: 2.4, max: 3.6, step: 0.01, value: 2.97, dp: 2 },
    { key: 'turn', label: 'Rotation (−1 counter-clockwise, +1 clockwise)', min: -1, max: 1, step: 2, value: 1, dp: 0 },
    { key: 'aim', label: 'Aim offset from centre line (cm)', min: -150, max: 150, step: 1, value: 95, dp: 0 },
    { key: 'sweep', label: 'Swept part of the path', min: 0, max: 100, step: 1, value: 30, unit: '%', dp: 0 },
    { key: 'sweepCut', label: 'Friction cut by sweeping', min: 0, max: 30, step: 1, value: 15, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Draw to the button', values: { v0: 2.97, aim: 95, sweep: 30 }, desc: 'Aimed a metre wide, the stone curls back toward the centre of the house.' },
    { name: 'Heavy sweep', values: { v0: 2.9, aim: 95, sweep: 90 }, desc: 'Sweeping the whole way carries the stone further and straighter.' },
    { name: 'Takeout weight', values: { v0: 3.6, aim: 20, sweep: 0 }, desc: 'Thrown hard, the stone reaches the house sooner, curls less there and runs straight through.' },
  ],
  metrics: [
    { key: 'dist', label: 'Distance travelled', unit: 'm', dp: 2 },
    { key: 'curl', label: 'Total curl', unit: 'cm', dp: 0 },
    { key: 'button', label: 'Distance from the button', unit: 'cm', dp: 0 },
    { key: 'house', label: 'In the house?' },
    { key: 't', label: 'Travel time', unit: 's', dp: 1 },
    { key: 'mu', label: 'Ice friction μ', dp: 4 },
  ],
  chart: { key: 'button', label: 'Distance from the button' },
  camera: { pos: [-3, 4, TEE - 9], target: [0, 0, TEE - 1] },
  sky: ['#1d2c44', '#0c1320'],
  notes: [
    ['Friction', 'Pebbled curling ice has a friction coefficient around 0.017. A stone released at 3 m/s slides about 28 m, the distance to the tee.'],
    ['Curl', 'Why stones curl is still debated by physicists. Measured curls are about 1–1.5 m. This model uses a curl acceleration that grows as the stone slows, which matches that shape.'],
    ['Sweeping', 'Sweeping warms and polishes the ice, cutting friction by a few percent. A swept stone travels further and curls less over the swept stretch.'],
  ],
  fine: 'An empirical curl model; real curl depends on the ice and the running band of the stone.',
  setup(ctx) {
    const T = ctx.THREE;
    const ice = ctx.mesh(new T.PlaneGeometry(4.75, 45), '#e8f1f8', { roughness: 0.2 }); ice.rotation.x = -Math.PI / 2; ice.position.z = 18;
    [[1.83, '#3a6bd1'], [1.22, '#ffffff'], [0.61, '#d84a4a'], [0.15, '#ffffff']].forEach(([r, c], i) => { const m = ctx.mesh(new T.CircleGeometry(r, 48), c); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.005 + i * 0.002, TEE); });
    ctx.line([[0, 0.02, -2], [0, 0.02, 40]], '#d84a4a', ctx.scene, { opacity: 0.4 });
    stone = ctx.group(); ctx.mesh(new T.CylinderGeometry(0.145, 0.145, 0.11, 32), '#6b7280', {}, stone).position.y = 0.055;
    const h = ctx.mesh(new T.BoxGeometry(0.2, 0.05, 0.05), '#d84a4a', {}, stone); h.position.y = 0.13;
    path = ctx.line([], '#3a6bd1');
    for (let i = 0; i < 2; i++) sweepers.push(ctx.person(['#3a6bd1', '#ffd166'][i]));
    lbl = ctx.label('', '#1b2433', 0.4);
  },
  rebuild(ctx) { shot = slide(ctx.P); },
  update(ctx) {
    const P = ctx.P, T = shot.t + 2, t = Math.min(ctx.t % T, shot.t), i = Math.min(shot.pts.length - 1, Math.round(t / 0.02)), [x, z] = shot.pts[i];
    stone.position.set(x, 0, z); stone.rotation.y = -P.turn * t * 0.25 * Math.PI;
    ctx.setLine(path, shot.pts.slice(0, i + 1).map(([a, b]) => [a, 0.02, b]));
    const sweeping = z < TEE * P.sweep / 100; sweepers.forEach((s, k) => { s.position.set(x + (k ? 0.5 : -0.5), 0, z + 0.8); s.rotation.y = Math.PI; s.visible = sweeping; });
    const btn = Math.hypot(shot.x, shot.z - TEE), inH = btn <= 1.83 + 0.145;
    ctx.setLabel(lbl, t >= shot.t ? (inH ? 'In the house · ' : 'Outside · ') + Math.round(btn * 100) + ' cm' : ''); lbl.position.set(shot.x, 0.8, shot.z);
    return { dist: shot.z, curl: Math.abs(shot.x + P.aim / 100 * shot.z / TEE) * 100, button: btn * 100, house: inH ? 'Yes' : 'No', t: shot.t, mu: 0.0168 };
  },
};
