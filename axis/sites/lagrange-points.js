// Circular restricted three-body problem in the rotating frame (units where
// the separation, total mass and angular speed are 1). Effective potential
// Ω = −(1−μ)/r₁ − μ/r₂ − ½(x² + y²). A probe released near a chosen point
// is integrated with the Coriolis term to show which points are stable.
const S = 5;
let surf, bodies = [], marks, lbls = [], probe, trail, L, st, path;

function omega(mu, x, y) { const r1 = Math.hypot(x + mu, y), r2 = Math.hypot(x - 1 + mu, y); return -(1 - mu) / r1 - mu / r2 - 0.5 * (x * x + y * y); }
function points(mu) {
  const f = x => { const r1 = x + mu, r2 = x - 1 + mu; return x - (1 - mu) * r1 / Math.abs(r1) ** 3 - mu * r2 / Math.abs(r2) ** 3; };
  const bis = (a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; } return (a + b) / 2; };
  return [[bis(-mu + 1e-3, 1 - mu - 1e-3), 0], [bis(1 - mu + 1e-3, 2), 0], [bis(-2, -mu - 1e-3), 0], [0.5 - mu, Math.sqrt(3) / 2], [0.5 - mu, -Math.sqrt(3) / 2]];
}
function accel(mu, x, y, vx, vy) {
  const r1 = Math.hypot(x + mu, y) ** 3, r2 = Math.hypot(x - 1 + mu, y) ** 3;
  return [x - (1 - mu) * (x + mu) / r1 - mu * (x - 1 + mu) / r2 + 2 * vy, y - (1 - mu) * y / r1 - mu * y / r2 - 2 * vx];
}

export default {
  id: 'lagrange-points',
  intro: 'A planet and its moon seen from a frame that turns with them. The landscape is the effective potential; the five markers are the Lagrange points where gravity and rotation balance. A probe is dropped near one of them.',
  params: [
    { key: 'mu', label: 'Smaller body’s share of mass', min: 0.001, max: 0.3, step: 0.001, value: 0.0123, dp: 4 },
    { key: 'which', label: 'Release probe near L (1–5)', min: 1, max: 5, step: 1, value: 4, dp: 0 },
    { key: 'kick', label: 'Starting nudge', min: 0, max: 0.05, step: 0.001, value: 0.01, dp: 3 },
  ],
  scenarios: [
    { name: 'Earth–Moon L4', values: { mu: 0.0123, which: 4, kick: 0.01 }, desc: 'L4 is stable for μ below 0.0385: the probe loops around it.' },
    { name: 'Earth–Moon L1', values: { mu: 0.0123, which: 1, kick: 0.003 }, desc: 'L1 is a saddle: the smallest nudge sends the probe away.' },
    { name: 'Heavy moon L4', values: { mu: 0.12, which: 4, kick: 0.01 }, desc: 'With a heavy secondary, even L4 becomes unstable.' },
  ],
  metrics: [
    { key: 'l1', label: 'L1 distance from smaller body', dp: 4 },
    { key: 'l2', label: 'L2 distance from smaller body', dp: 4 },
    { key: 'stab', label: 'L4/L5 stable (μ < 0.0385)' },
    { key: 'drift', label: 'Probe drift from start', dp: 3 },
    { key: 'cj', label: 'Jacobi constant', dp: 4 },
    { key: 'orbits', label: 'Orbits simulated', dp: 1 },
  ],
  chart: { key: 'drift', label: 'Probe drift from its release point' },
  camera: { pos: [0, 9, 9], target: [0, -1.5, 0] },
  fog: false,
  notes: [
    ['Rotating frame', 'In a frame that rotates with the two bodies, a test mass feels both gravities plus centrifugal force (and Coriolis force when moving). The effective potential combines the first three.'],
    ['Five points', 'L1, L2 and L3 lie on the line through the bodies and are saddles: unstable. L4 and L5 form equilateral triangles with the bodies.'],
    ['Stability', 'L4 and L5 are stable only when μ < 0.0385 (Routh’s criterion). Jupiter’s Trojan asteroids sit there; the Earth–Moon value is 0.0123.'],
  ],
  setup(ctx) {
    surf = ctx.surface(70, 70, S * 2.8, S * 2.8, ctx.scene, { opacity: 0.85 });
    bodies = [ctx.ball(0.4, '#8fb4ff'), ctx.ball(0.2, '#d9dde6')];
    marks = ctx.inst(new ctx.THREE.OctahedronGeometry(0.16), 5, '#ffd166');
    for (let i = 0; i < 5; i++) lbls.push(ctx.label('L' + (i + 1), '#ffd166', 0.45));
    probe = ctx.ball(0.1, '#ff5a6e'); trail = ctx.line([], '#ff5a6e');
  },
  rebuild(ctx) {
    const mu = ctx.P.mu; L = points(mu);
    const Y = v => Math.max(-4, (v + 1.5) * 2.2);
    ctx.setSurface(surf, (u, v) => { const x = (u - 0.5) * 2.8, y = (v - 0.5) * 2.8, o = omega(mu, x, y); return [Y(o), (o + 2.2) / 0.9]; });
    surf.position.y = -2;
    bodies[0].position.set(-mu * S, Y(omega(mu, -mu + 0.1, 0)) - 2, 0); bodies[1].position.set((1 - mu) * S, Y(omega(mu, 1 - mu + 0.06, 0)) - 2, 0);
    L.forEach(([x, y], i) => { const h = Y(omega(mu, x, y)) - 2 + 0.25; ctx.setInst(marks, i, x * S, h, y * S); lbls[i].position.set(x * S, h + 0.5, y * S); });
    const [x, y] = L[Math.round(ctx.P.which) - 1];
    st = { x: x + ctx.P.kick, y, vx: 0, vy: 0, x0: x, y0: y, t: 0 }; path = []; this._Y = Y;
  },
  update(ctx, dt) {
    const mu = ctx.P.mu, steps = Math.round(dt * 400);
    for (let i = 0; i < steps; i++) {
      const h = 0.0025, a = accel(mu, st.x, st.y, st.vx, st.vy);
      st.vx += a[0] * h; st.vy += a[1] * h; st.x += st.vx * h; st.y += st.vy * h; st.t += h;
      if (Math.hypot(st.x, st.y) > 2.5 || st.t > 120) { this.rebuild(ctx); return this._m; }
    }
    const Y = this._Y, py = Y(omega(mu, st.x, st.y)) - 2 + 0.15;
    probe.position.set(st.x * S, py, st.y * S); path.push([st.x * S, py, st.y * S]); if (path.length > 600) path.shift(); ctx.setLine(trail, path);
    const cj = -2 * omega(mu, st.x, st.y) - (st.vx ** 2 + st.vy ** 2);
    this._m = { l1: 1 - mu - L[0][0], l2: L[1][0] - (1 - mu), stab: mu < 0.0385 ? 'Yes' : 'No', drift: Math.hypot(st.x - st.x0, st.y - st.y0), cj, orbits: st.t / (2 * Math.PI) };
    return this._m;
  },
};
