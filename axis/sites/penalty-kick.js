// Penalty kick with drag and Magnus force (football: m = 0.43 kg,
// r = 0.11 m, Cd ≈ 0.25). The keeper reacts after a delay and dives toward
// the ball's predicted crossing point with limited speed and reach.
const DIST = 11, GW = 7.32, GH = 2.44, M = 0.43, R = 0.11, A = Math.PI * R * R, RHO = 1.2;
let ball, path, keeper, lbl, rand, kick, tally, gl;

function fly(P, aimX, aimY) {
  const v0 = P.v / 3.6, s = P.spin, pos = [0, R, 0];
  const dx = aimX, dy = aimY - R, dz = DIST, d = Math.hypot(dx, dy, dz);
  let vel = [dx / d * v0, dy / d * v0 + 9.81 * (d / v0) / 2, dz / d * v0];
  const pts = [[...pos]]; let t = 0;
  while (pos[2] < DIST && t < 3) {
    const sp = Math.hypot(...vel), cd = 0.5 * RHO * A * 0.25 * sp / M;
    const cl = 0.5 * RHO * A * Math.min(0.35, 0.4 * R * Math.abs(s) * 2 * Math.PI / Math.max(sp, 1)) * sp / M * Math.sign(s);
    const acc = [-cd * vel[0] + cl * -vel[2], -9.81 - cd * vel[1], -cd * vel[2] + cl * vel[0]];
    for (let i = 0; i < 3; i++) { vel[i] += acc[i] * 0.004; pos[i] += vel[i] * 0.004; }
    if (pos[1] < R) { pos[1] = R; vel[1] = Math.abs(vel[1]) * 0.5; }
    t += 0.004; pts.push([...pos]);
  }
  return { pts, t, x: pos[0], y: pos[1] };
}

export default {
  id: 'penalty-kick',
  intro: 'A penalty every few seconds at a random target. The ball curls with spin and slows with drag; the keeper reacts late and dives. Placement and pace decide it.',
  params: [
    { key: 'v', label: 'Shot speed (km/h)', min: 50, max: 130, step: 1, value: 95, dp: 0 },
    { key: 'spin', label: 'Sidespin (rev/s, + curls right)', min: -10, max: 10, step: 0.5, value: 4, dp: 1 },
    { key: 'react', label: 'Keeper reaction (s)', min: 0.1, max: 0.5, step: 0.01, value: 0.25, dp: 2 },
    { key: 'kspeed', label: 'Keeper dive speed (m/s)', min: 2, max: 6, step: 0.1, value: 4.2, dp: 1 },
    { key: 'place', label: 'Shooter accuracy (spread, m)', min: 0.1, max: 1.5, step: 0.05, value: 0.6, dp: 2 },
  ],
  scenarios: [
    { name: 'Placed', values: { v: 85, spin: 3, place: 0.4 }, desc: 'Moderate pace into the corners.' },
    { name: 'Power', values: { v: 120, spin: 0, place: 1.0 }, desc: 'Very fast but less accurate: the keeper has little time, but misses go wide.' },
    { name: 'Curler', values: { v: 80, spin: -9, place: 0.5 }, desc: 'Heavy spin bends the ball away from where the keeper reads it.' },
  ],
  metrics: [
    { key: 'goals', label: 'Goals', unit: '%', dp: 1 },
    { key: 'saves', label: 'Saves', unit: '%', dp: 1 },
    { key: 'miss', label: 'Off target', unit: '%', dp: 1 },
    { key: 'T', label: 'Flight time', unit: 's', dp: 3 },
    { key: 'curve', label: 'Sideways curl', unit: 'm', dp: 2 },
    { key: 'last', label: 'Last kick' },
  ],
  chart: { key: 'goals', label: 'Conversion rate' },
  camera: { pos: [-6, 3.5, -5], target: [0, 1.2, 9] },
  sky: ['#0b1a33', '#1d3b5c'],
  notes: [
    ['Forces', 'Drag = ½ρ C_d A v² against the motion. Magnus force from sidespin pushes the ball sideways. The model steps the flight every 4 ms.'],
    ['The keeper', 'After the reaction time the keeper moves toward where the ball will cross the line at the dive speed, reaching 1 m beyond the body. A ball outside that reach scores.'],
    ['Why corners', 'A ball at 100 km/h takes about 0.4 s to reach the goal. Take off reaction time and even an elite keeper covers only part of the 7.32 m goal.'],
  ],
  fine: 'A simplified physics model. Real keepers also read the run-up.',
  setup(ctx) {
    const { THREE } = ctx;
    const pitch = ctx.mesh(new THREE.PlaneGeometry(30, 30), '#2b6a43'); pitch.rotation.x = -Math.PI / 2; pitch.position.z = 6;
    gl = ctx.line([[-GW / 2, 0, DIST], [-GW / 2, GH, DIST], [GW / 2, GH, DIST], [GW / 2, 0, DIST]], '#ffffff');
    ctx.line([[-GW / 2, 0.01, DIST - 5.5], [GW / 2, 0.01, DIST - 5.5]], '#ffffff', ctx.scene, { opacity: 0.6 });
    ball = ctx.ball(R * 1.3, '#ffffff'); path = ctx.line([], '#e6ff5c');
    keeper = ctx.group(); const kp = ctx.person('#ff8c5a', keeper, '#1b2433'); kp.scale.setScalar(1.08); kp.position.y = -1; kp.rotation.y = Math.PI;
    const kicker = ctx.person('#3a7bff', ctx.scene, '#ffffff'); kicker.position.set(-0.6, 0, -1.4);
    const net = []; for (let i = 0; i <= 16; i++) { const x = -GW / 2 + i * GW / 16; net.push([x, GH, DIST], [x, GH * 0.6, DIST + 1.6], [x, GH * 0.6, DIST + 1.6], [x, 0, DIST + 1.8]); }
    for (let j = 0; j <= 6; j++) { const y = j / 6 * GH; net.push([-GW / 2, y, DIST + 1.8 * (1 - y / GH * 0.4)], [GW / 2, y, DIST + 1.8 * (1 - y / GH * 0.4)]); }
    ctx.line(net, '#d9dde6', ctx.scene, { segments: true, opacity: 0.35 });
    lbl = ctx.label('', '#ffffff', 0.6); lbl.position.set(0, 3.5, DIST);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(53); tally = { g: 0, s: 0, m: 0, n: 0, last: '—' }; kick = null; },
  rebuild() {},
  update(ctx) {
    const P = ctx.P;
    if (!kick || ctx.t - kick.t0 > kick.f.t + 1.6) {
      const side = rand() < 0.5 ? -1 : 1, ax = side * (2.6 + rand.normal() * P.place * 0.6) - P.spin * 0.06, ay = 0.4 + rand() * 1.5 + rand.normal() * P.place * 0.3;
      const f = fly(P, ax, ay), on = Math.abs(f.x) < GW / 2 - R && f.y < GH - R;
      const avail = Math.max(0, f.t - P.react), keeperReach = P.kspeed * avail + 1.0, guessSide = rand() < 0.55 ? Math.sign(f.x) : -Math.sign(f.x);
      const saved = on && Math.sign(f.x) === guessSide && Math.abs(f.x) <= keeperReach && f.y < 2.2 || on && Math.abs(f.x) < 0.9;
      const res = !on ? 'Off target' : saved ? 'Saved' : 'Goal';
      tally.n++; if (res === 'Goal') tally.g++; else if (res === 'Saved') tally.s++; else tally.m++; tally.last = res;
      kick = { t0: ctx.t, f, res, guessSide, keeperReach, ax };
    }
    const k = ctx.clamp((ctx.t - kick.t0) / kick.f.t, 0, 1), i = Math.floor(k * (kick.f.pts.length - 1));
    ball.position.set(...kick.f.pts[i]); ctx.setLine(path, kick.f.pts.slice(0, i + 1));
    const dk = ctx.clamp((ctx.t - kick.t0 - P.react) / Math.max(0.05, kick.f.t - P.react), 0, 1);
    const kx = kick.guessSide * Math.min(Math.abs(kick.f.x), kick.keeperReach - 0.6) * dk;
    keeper.position.set(kx, 1 - 0.4 * dk, DIST - 0.3); keeper.rotation.z = -kick.guessSide * dk * 1.1;
    ctx.setLabel(lbl, k >= 1 ? kick.res : '…'); lbl.visible = k >= 1;
    return { goals: tally.g / tally.n * 100, saves: tally.s / tally.n * 100, miss: tally.m / tally.n * 100, T: kick.f.t, curve: Math.abs(kick.f.x - kick.ax), last: tally.last };
  },
};
