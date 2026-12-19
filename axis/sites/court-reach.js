// How much of a singles court can a player cover? Time available =
// ball flight to the bounce + time after the bounce before the ball passes
// the player. Reach radius = speed × (time − reaction) + racquet reach.
const L = 23.77, Wd = 8.23;
let disk, player, ball, arc, marks, lbl, rand, shot, sacc = 0, tally;

function flightTime(P, tx, tz) {
  const d = Math.hypot(tx, tz - L / 2 - 0.5); const vx = P.shot / 3.6 * 0.72; return d / vx + P.after;
}
function reach(P, T) { return Math.max(0, P.speed * (T - P.react)) * (1 - 0.15 * (P.speed > 6 ? 1 : 0)) + 1.5; }

export default {
  id: 'court-reach',
  intro: 'A self-playing drill: the opponent fires shots at random targets. The glowing disc is how far the player can get in the time the ball takes to arrive. Gold marks a ball reached, red a winner.',
  params: [
    { key: 'speed', label: 'Player sprint speed (m/s)', min: 3, max: 8, step: 0.1, value: 6, dp: 1 },
    { key: 'react', label: 'Reaction time (s)', min: 0.1, max: 0.6, step: 0.01, value: 0.25, dp: 2 },
    { key: 'shot', label: 'Opponent shot speed (km/h)', min: 70, max: 190, step: 1, value: 115, dp: 0 },
    { key: 'after', label: 'Time after bounce to play it (s)', min: 0.2, max: 0.8, step: 0.01, value: 0.45, dp: 2 },
    { key: 'px', label: 'Recovery position: side (m)', min: -3, max: 3, step: 0.05, value: 0, dp: 2 },
    { key: 'pz', label: 'Recovery position: behind baseline (m)', min: -1, max: 4, step: 0.05, value: 1, dp: 2 },
  ],
  scenarios: [
    { name: 'Rally ball', values: { shot: 105, pz: 1, px: 0 }, desc: 'Medium pace from the baseline: most balls are reachable.' },
    { name: 'Big forehand', values: { shot: 165, pz: 1, px: 0 }, desc: 'Heavy pace shrinks the time window and opens the corners.' },
    { name: 'Out of position', values: { shot: 130, pz: 2.5, px: -2.4 }, desc: 'Recovering late to one side leaves the far corner wide open.' },
  ],
  metrics: [
    { key: 'cover', label: 'Court covered (2,000 targets)', unit: '%', dp: 1 },
    { key: 'T', label: 'Time to the far corner', unit: 's', dp: 2 },
    { key: 'R', label: 'Reach radius to centre ball', unit: 'm', dp: 2 },
    { key: 'last', label: 'Last shot' },
    { key: 'rate', label: 'Simulated balls reached', unit: '%', dp: 1 },
    { key: 'n', label: 'Shots played', dp: 0 },
  ],
  chart: { key: 'cover', label: 'Share of court covered' },
  camera: { pos: [10, 12, -22], target: [0, 0, -5] },
  sky: ['#16324f', '#0b1422'],
  notes: [
    ['Time window', 'Average horizontal ball speed is taken as 72% of the shot speed (drag and the bounce slow it). Time = distance ÷ that speed + the time the player has after the bounce.'],
    ['Reach', 'Reach = sprint speed × (time − reaction time) + 1.5 m of racquet and stretch. Very fast sprint speeds are discounted 15% for acceleration from a split step.'],
    ['Coverage', 'For every setting, 2,000 random targets in the singles court are checked against the reach at that target. Position matters as much as speed.'],
  ],
  fine: 'A simplified coaching model: real reach also depends on footwork, spin and anticipation.',
  setup(ctx) {
    const { THREE } = ctx;
    const court = ctx.mesh(new THREE.PlaneGeometry(10.97, L), '#2f6b4f'); court.rotation.x = -Math.PI / 2;
    const lines = []; const hw = Wd / 2, dw = 10.97 / 2;
    for (const x of [-dw, -hw, hw, dw]) lines.push([x, 0.01, -L / 2], [x, 0.01, L / 2]);
    for (const z of [-L / 2, L / 2]) lines.push([-dw, 0.01, z], [dw, 0.01, z]);
    for (const z of [-6.4, 6.4]) lines.push([-hw, 0.01, z], [hw, 0.01, z]);
    lines.push([0, 0.01, -6.4], [0, 0.01, 6.4]);
    ctx.line(lines, '#ffffff', ctx.scene, { segments: true });
    ctx.box(12.8, 0.914, 0.05, '#d9dde6').position.set(0, 0.457, 0);
    disk = ctx.mesh(new THREE.CircleGeometry(1, 48), ctx.acc, { transparent: true, opacity: 0.25, depthWrite: false }); disk.rotation.x = -Math.PI / 2;
    player = ctx.group(); ctx.person('#ffffff', player, '#1b2433').position.y = -0.85; const opp = ctx.person('#ff8c5a', ctx.scene); opp.position.set(0, 0, L / 2 + 1); opp.rotation.y = Math.PI;
    ball = ctx.ball(0.12, '#e6ff5c'); arc = ctx.line([], '#e6ff5c');
    marks = ctx.inst(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), 60, '#ffd166');
    lbl = ctx.label('', '#ffffff', 0.6); lbl.position.set(0, 5, 0);
    this.reset(ctx);
  },
  reset(ctx) { rand = ctx.rng(19); tally = { n: 0, ok: 0, hist: [], last: '—' }; shot = null; },
  rebuild(ctx) {
    const P = ctx.P, r = ctx.rng(5); let ok = 0;
    const px = P.px, pz = -L / 2 - P.pz;
    for (let i = 0; i < 2000; i++) { const tx = (r() - 0.5) * Wd, tz = -r() * (L / 2 - 0.3) - 0.3; const T = flightTime(P, tx, tz); if (Math.hypot(tx - px, tz - 1.2 - pz) <= reach(P, T) + 1.2) ok++; }
    this._cover = ok / 20; this._Tc = flightTime(P, Wd / 2, -L / 2);
  },
  update(ctx, dt) {
    const P = ctx.P, px = P.px, pz = -L / 2 - P.pz;
    if (!shot || ctx.t - shot.t0 > shot.T + 0.9) {
      const tx = (rand() - 0.5) * (Wd - 0.4), tz = -0.5 - rand() * (L / 2 - 1.2), T = flightTime(P, tx, tz), R = reach(P, T);
      const got = Math.hypot(tx - px, tz - 1.2 - pz) <= R + 1.2;
      shot = { t0: ctx.t, tx, tz, T, R, got, from: [(rand() - 0.5) * 6, 1, L / 2 + 0.5] };
      tally.n++; if (got) tally.ok++; tally.hist.push([tx, tz, got]); if (tally.hist.length > 60) tally.hist.shift(); tally.last = got ? 'Reached' : 'Winner';
    }
    const k = ctx.clamp((ctx.t - shot.t0) / (shot.T - P.after), 0, 1), f = shot.from;
    const x = ctx.lerp(f[0], shot.tx, k), z = ctx.lerp(f[2], shot.tz, k), y = f[1] + 2.2 * Math.sin(Math.PI * k) - 0.9 * k;
    ball.position.set(x, Math.max(0.12, y), z);
    const A = []; for (let i = 0; i <= 30; i++) { const kk = i / 30; A.push([ctx.lerp(f[0], shot.tx, kk), Math.max(0.05, f[1] + 2.2 * Math.sin(Math.PI * kk) - 0.9 * kk), ctx.lerp(f[2], shot.tz, kk)]); } ctx.setLine(arc, A);
    disk.scale.setScalar(shot.R + 1.2); disk.position.set(px, 0.03, pz + 1.2);
    const move = ctx.clamp((ctx.t - shot.t0 - P.react) / Math.max(0.1, shot.T - P.react), 0, 1);
    const dx = shot.tx - px, dz = shot.tz - pz - 1.2, d = Math.hypot(dx, dz), go = Math.min(d, shot.R) * move / Math.max(d, 1e-6);
    player.position.set(px + dx * go * 0.8, 0.85, pz + 1.2 + dz * go * 0.8);
    tally.hist.forEach((h, i) => ctx.setInst(marks, i, h[0], 0.03, h[1], 1, 1, 1, h[2] ? '#ffd166' : '#ff5a6e'));
    ctx.setLabel(lbl, shot.got ? 'Reached' : 'Winner'); lbl.visible = ctx.t - shot.t0 > shot.T - P.after;
    return { cover: this._cover, T: this._Tc, R: reach(P, flightTime(P, 0, -L / 4)), last: tally.last, rate: tally.ok / tally.n * 100, n: tally.n };
  },
};
