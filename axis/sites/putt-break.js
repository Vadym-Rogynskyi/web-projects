// A golf putt on a uniformly sloped green. Rolling deceleration from the
// Stimpmeter: a ball leaving the ramp at 1.83 m/s rolls "stimp" feet on the
// flat, so rolling resistance = 1.83²/(2 × stimp). Gravity adds g·sin(slope)
// down the slope. The autopilot golfer solves for the line and speed that
// finish 40 cm past the hole, then putts; a ball over the hole drops if slower
// than about 1.3 m/s.
const R = 0.054; // hole radius (108 mm cup)
let ballM, pathM, aimL, lbl, putter, sol;

function roll(P, ang, v0, free) {
  const a = 1.83 ** 2 / (2 * P.stimp * 0.3048), gs = 9.81 * Math.sin(P.slope * Math.PI / 180) * 5 / 7, dir = P.dir * Math.PI / 180;
  const gx = Math.sin(dir) * gs, gz = -Math.cos(dir) * gs * 0; // slope falls toward +x rotated by dir
  let cd = 9, cv = 0, x = 0, z = 0, vx = Math.sin(ang) * v0, vz = Math.cos(ang) * v0, t = 0, holed = false; const pts = [[0, 0]];
  while (t < 15) {
    const v = Math.hypot(vx, vz); if (v < 0.01) break;
    vx += (-a * vx / v + Math.cos(dir) * gs) * 0.01; vz += (-a * vz / v + Math.sin(dir) * gs * 0) * 0.01;
    x += vx * 0.01; z += vz * 0.01; t += 0.01; pts.push([x, z]);
    { const d = Math.hypot(x, z - P.D); if (d < cd) { cd = d; cv = Math.hypot(vx, vz); } }
    if (!free && Math.hypot(x, z - P.D) < R && Math.hypot(vx, vz) < 1.3) { holed = true; break; }
  }
  return { pts, x, z, t, holed, cd, cv };
}
function solve(P) {
  let best = null;
  for (let ang = -0.25; ang <= 0.25; ang += 0.004) for (let v = 0.6; v <= 4.5; v += 0.05) {
    const f = roll(P, ang, v, true), miss = f.cd + 0.3 * Math.abs(f.cv - 0.6);
    if (!best || miss < best.miss) best = { ang, v, miss };
  }
  best.r = roll(P, best.ang, best.v); return best;
}

export default {
  id: 'putt-break',
  intro: 'A putt across a sloping green. Gravity pulls the rolling ball downhill, more and more as it slows, so the golfer aims well above the hole. The dashed line is the aim; the curve is the ball. Faster greens break more.',
  params: [
    { key: 'D', label: 'Putt length (m)', min: 1, max: 12, step: 0.1, value: 6, dp: 1 },
    { key: 'slope', label: 'Side slope', min: 0, max: 4, step: 0.1, value: 1.2, unit: '°', dp: 1 },
    { key: 'stimp', label: 'Green speed (Stimpmeter, feet)', min: 7, max: 14, step: 0.1, value: 11, dp: 1 },
    { key: 'dir', label: 'Slope falls to the right (0°) or left (180°)', min: 0, max: 180, step: 180, value: 0, dp: 0 },
  ],
  scenarios: [
    { name: 'Tournament green', values: { D: 6, slope: 1.2, stimp: 12 }, desc: 'A fast green with a 2% (1.2°) tilt: aim about 80 cm above the hole.' },
    { name: 'Slow green', values: { D: 6, slope: 1.2, stimp: 8 }, desc: 'A slow green needs a firmer stroke, which leaves less time to break.' },
    { name: 'Long lag', values: { D: 11, slope: 2.5, stimp: 11 }, desc: 'Over 11 m on a steeper slope the aim point moves almost 3 m uphill.' },
  ],
  metrics: [
    { key: 'brk', label: 'Aim above the hole', unit: 'cm', dp: 0 },
    { key: 'v', label: 'Ball speed off the putter', unit: 'm/s', dp: 2 },
    { key: 'ang', label: 'Aim angle', unit: '°', dp: 2 },
    { key: 'res', label: 'Result' },
    { key: 't', label: 'Roll time', unit: 's', dp: 1 },
    { key: 'dec', label: 'Rolling deceleration', unit: 'm/s²', dp: 3 },
  ],
  chart: { key: 'brk', label: 'Break: how far above the hole to aim' },
  camera: { pos: [-3, 3.5, -3], target: [0.3, 0, 4] },
  sky: ['#7fb4e6', '#dbeaf6'],
  fog: false,
  notes: [
    ['Green speed', 'A Stimpmeter rolls a ball onto the green at 1.83 m/s; the distance in feet it travels on flat ground is the green speed. That fixes the rolling deceleration.'],
    ['Break', 'On a side slope a rolling ball is pulled downhill at (5/7)·g·sin(slope); the 5/7 accounts for rolling. Slow balls spend more time on the slope, so the break is biggest near the hole.'],
    ['The solution', 'The golfer tries hundreds of aim angles and speeds and picks the one whose line runs over the centre of the cup at about 0.6 m/s, enough to finish roughly 40 cm past if it missed. Balls faster than about 1.3 m/s lip out.'],
  ],
  fine: 'A uniform planar slope; real greens have changing slopes and grain.',
  setup(ctx) {
    const T = ctx.THREE; const g = ctx.mesh(new T.PlaneGeometry(14, 18), '#3f8f4a', { roughness: 0.9 }); g.rotation.x = -Math.PI / 2; g.position.z = 6;
    ballM = ctx.ball(0.045, '#ffffff'); pathM = ctx.line([], '#ffffff'); aimL = ctx.line([], '#ffd166', ctx.scene, { opacity: 0.6 });
    this._hole = ctx.mesh(new T.CircleGeometry(R, 24), '#0b0e14'); this._hole.rotation.x = -Math.PI / 2;
    this._flag = ctx.group(); ctx.mesh(new T.CylinderGeometry(0.008, 0.008, 2.2, 6), '#e9edf5', {}, this._flag).position.y = 1.1; const fl = ctx.mesh(new T.PlaneGeometry(0.4, 0.25), '#d84a4a', { side: T.DoubleSide }, this._flag); fl.position.set(0.2, 2.05, 0);
    putter = ctx.person('#ffffff', ctx.scene, '#2a3142'); lbl = ctx.label('', '#1b2433', 0.3);
  },
  rebuild(ctx) { sol = solve(ctx.P); this._hole.position.set(0, 0.003, ctx.P.D); this._flag.position.set(0, 0, ctx.P.D); },
  update(ctx) {
    const P = ctx.P, r = sol.r, T = r.t + 2, t = Math.min(ctx.t % T, r.t), i = Math.min(r.pts.length - 1, Math.round(t / 0.01)), [x, z] = r.pts[i];
    ballM.position.set(x, 0.045, z); ctx.setLine(pathM, r.pts.slice(0, i + 1).map(([a, b]) => [a, 0.01, b]));
    ctx.setLine(aimL, [[0, 0.01, 0], [Math.sin(sol.ang) * (P.D + 1), 0.01, Math.cos(sol.ang) * (P.D + 1)]]);
    putter.position.set(-0.45, 0, -0.1); putter.rotation.y = Math.PI / 2;
    const res = r.holed ? 'Holed' : 'Missed';
    ctx.setLabel(lbl, t >= r.t ? res : ''); lbl.position.set(0, 0.5, P.D);
    return { brk: Math.abs(Math.tan(sol.ang) * P.D) * 100, v: sol.v, ang: Math.abs(sol.ang * 180 / Math.PI), res, t: r.t, dec: 1.83 ** 2 / (2 * P.stimp * 0.3048) };
  },
};
