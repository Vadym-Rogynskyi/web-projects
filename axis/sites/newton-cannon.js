// Newton's cannonball: fired horizontally from a mountain top, integrated
// under inverse-square gravity (GM = 3.986e14). Below 7.9 km/s the ball falls
// back; near it, it orbits; at 11.2 km/s it escapes. Air drag optional above
// the surface layer.
const GM = 3.986e14, RE = 6.371e6;
let earth, path, ball, mtn, lbl, st;

export default {
  id: 'newton-cannon',
  intro: 'Newton’s thought experiment from the Principia: a cannon on a very tall mountain fires sideways. Faster shots land further away, until the ground curves away as fast as the ball falls. That is an orbit.',
  params: [
    { key: 'v', label: 'Launch speed (km/s)', min: 1, max: 12, step: 0.01, value: 6, dp: 2 },
    { key: 'h', label: 'Mountain height (km)', min: 50, max: 1000, step: 10, value: 200, dp: 0 },
    { key: 'ang', label: 'Launch angle above horizontal', min: -10, max: 30, step: 0.5, value: 0, unit: '°', dp: 1 },
  ],
  scenarios: [
    { name: 'Falls back', values: { v: 6, h: 200, ang: 0 }, desc: 'Fast, but not fast enough: the ball lands thousands of kilometres away.' },
    { name: 'Circular orbit', values: { v: 7.79, h: 200, ang: 0 }, desc: 'At 200 km, 7.79 km/s makes a nearly circular orbit, like the ISS’s.' },
    { name: 'Escape', values: { v: 11.2, h: 200, ang: 0 }, desc: 'Above about 11 km/s the ball never comes back.' },
  ],
  metrics: [
    { key: 'res', label: 'Outcome' },
    { key: 'vc', label: 'Circular orbit speed here', unit: 'km/s', dp: 2 },
    { key: 've', label: 'Escape speed here', unit: 'km/s', dp: 2 },
    { key: 'range', label: 'Ground distance to landing', unit: 'km', dp: 0 },
    { key: 'per', label: 'Orbital period', unit: 'min', dp: 0 },
    { key: 'apo', label: 'Highest altitude', unit: 'km', dp: 0 },
  ],
  chart: { key: 'alt', label: 'Altitude' },
  camera: { pos: [6, 4, 24], target: [0, 1, 0] },
  sky: ['#05070d', '#0b1430'],
  notes: [
    ['Orbit', 'An orbit is falling while moving sideways fast enough to keep missing the ground. Circular speed is √(GM/r): 7.9 km/s at the surface.'],
    ['Escape', 'At √2 times circular speed the ball has enough energy to leave forever: 11.2 km/s from the surface.'],
    ['Energy', 'Between those speeds the path is an ellipse with the Earth’s centre at one focus, as Kepler found for planets.'],
  ],
  fine: 'No air drag and no Earth rotation. Heights above the ground are drawn 4 times larger so the path is visible.',
  setup(ctx) {
    const T = ctx.THREE; earth = ctx.mesh(new T.SphereGeometry(6.371, 64, 32), '#2f6bc2', { roughness: 0.7 });
    mtn = ctx.mesh(new T.ConeGeometry(0.25, 1, 12), '#8a7a66'); path = ctx.line([], '#ffd166'); ball = ctx.ball(0.09, '#ff8a3d', ctx.scene, { emissive: '#ff5a1e' });
    lbl = ctx.label('', '#ffffff', 0.7); lbl.position.set(0, 9.5, 0);
  },
  rebuild(ctx) {
    const P = ctx.P, r0 = RE + P.h * 1000, a = P.ang * Math.PI / 180; let x = 0, y = r0, vx = P.v * 1000 * Math.cos(a), vy = P.v * 1000 * Math.sin(a), t = 0, apo = r0, res = 'Orbit', landed = null;
    const pts = [[0, (RE + 4 * (r0 - RE)) / 1e6, 0]], dt = 5; let ang = 0, prevAng = 0, turns = 0, per = null;
    const E = 0.5 * (vx * vx + vy * vy) - GM / r0;
    while (t < 60000) {
      let r = Math.hypot(x, y), ax = -GM * x / r ** 3, ay = -GM * y / r ** 3; vx += ax * dt / 2; vy += ay * dt / 2; x += vx * dt; y += vy * dt; r = Math.hypot(x, y); ax = -GM * x / r ** 3; ay = -GM * y / r ** 3; vx += ax * dt / 2; vy += ay * dt / 2; t += dt;
      apo = Math.max(apo, r); if (pts.length < 6000 && (t % 30 === 0)) { const k = (RE + 4 * (r - RE)) / r; pts.push([x * k / 1e6, y * k / 1e6, 0]); }
      if (r < RE) { res = 'Falls back'; landed = Math.atan2(x, y); break; }
      ang = Math.atan2(x, y); if (prevAng > 3 && ang < -3) { per = t; break; } prevAng = ang;
      if (r > 60 * RE) { res = 'Escapes'; break; }
    }
    if (E >= 0) res = 'Escapes';
    st = { pts, res, apo, landed, per: per ?? (E < 0 ? 2 * Math.PI * Math.sqrt(((-GM / (2 * E))) ** 3 / GM) : null), r0 };
    mtn.scale.set(1, Math.max(0.3, P.h * 4 / 1000), 1); mtn.position.set(0, 6.371 + mtn.scale.y / 2, 0);
  },
  update(ctx) {
    const P = ctx.P, n = st.pts.length, k = Math.min(n, Math.floor((ctx.t * 120) % (n + 60)));
    ctx.setLine(path, st.pts.slice(0, Math.max(1, k))); const p = st.pts[Math.min(n - 1, Math.max(0, k - 1))]; ball.position.set(...p);
    ctx.setLabel(lbl, st.res + ' · ' + P.v.toFixed(2) + ' km/s');
    const alt = (Math.hypot(p[0], p[1]) * 1e6 - RE) / 4000;
    return { res: st.res, vc: Math.sqrt(GM / st.r0) / 1000, ve: Math.sqrt(2 * GM / st.r0) / 1000, range: st.landed !== null ? Math.abs(st.landed) * RE / 1000 : '—', per: st.res === 'Orbit' && st.per ? st.per / 60 : '—', apo: (st.apo - RE) / 1000, alt };
  },
};
