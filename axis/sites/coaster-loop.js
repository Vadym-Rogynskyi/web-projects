// A coaster car drops from height H into a vertical loop. Speed from energy
// with a friction loss: v² = 2 g (H − y) − loss. Rider load factor (g-force
// along the seat) n = v²/(g ρ) + cos(φ) where ρ is the local radius and φ the
// track angle from the bottom. A clothoid (teardrop) loop has a tighter top,
// which lets the bottom radius be gentle.
const G = 9.81;
let track, car, riders, lbl, gmark, pts, st;

function buildTrack(P) {
  const out = [], R = P.R; // drop: cosine ramp from (−40, H) to (0, 0)
  for (let i = 0; i <= 80; i++) { const x = -40 + 40 * i / 80; out.push([x, P.H * (0.5 + 0.5 * Math.cos(Math.PI * i / 80)), 0]); }
  // loop: radius varies with angle for a teardrop: ρ(φ) = R·(1 − k·(1 − cosφ)/2)
  let x = 0, y = 0, a = 0; const k = P.shape, ds = 0.25;
  const loop = [[x, y, 0, R]];
  while (a < 2 * Math.PI) { const rho = R * (1 - 0.6 * k * (1 - Math.cos(a)) / 2); a += ds / rho; x += Math.cos(a) * ds; y += Math.sin(a) * ds; loop.push([x, y, a / (2 * Math.PI) * 3, rho]); }
  const shift = loop.at(-1)[0] - 0; // close the loop sideways in z
  loop.forEach((p, i) => { out.push([p[0] - shift * i / loop.length, p[1], p[2]]); });
  const lx = out.at(-1)[0]; for (let i = 1; i <= 40; i++) out.push([lx + i, 0, 3]);
  return { out, loop };
}

export default {
  id: 'coaster-loop',
  intro: 'A coaster car drops from the lift hill into a vertical loop. Its speed comes straight from energy: height turned into motion, minus a little friction. The glow on the track shows the g-force riders feel — heavy at the bottom, light at the top.',
  params: [
    { key: 'H', label: 'Drop height (m)', min: 15, max: 60, step: 0.5, value: 34, dp: 1 },
    { key: 'R', label: 'Loop radius at the bottom (m)', min: 6, max: 22, step: 0.25, value: 17, dp: 2 },
    { key: 'shape', label: 'Circle (0) to teardrop (1)', min: 0, max: 1, step: 0.01, value: 0.95, dp: 2 },
    { key: 'mu', label: 'Friction and drag loss', min: 0, max: 0.08, step: 0.002, value: 0.02, dp: 3 },
  ],
  scenarios: [
    { name: 'Teardrop loop', values: { H: 34, R: 17, shape: 0.95 }, desc: 'Modern clothoid loop: under 5 g at the bottom, about 1 g at the top.' },
    { name: 'Circular loop', values: { H: 34, R: 10, shape: 0 }, desc: 'Early loops were circles: to clear the top, the bottom pulls nearly 8 g.' },
    { name: 'Too low', values: { H: 22, R: 10, shape: 0 }, desc: 'Not enough height: the car would stall near the top.' },
  ],
  metrics: [
    { key: 'vb', label: 'Speed at the bottom', unit: 'km/h', dp: 0 },
    { key: 'vt', label: 'Speed at the top', unit: 'km/h', dp: 0 },
    { key: 'gb', label: 'Rider load at the bottom', unit: 'g', dp: 2 },
    { key: 'gt', label: 'Rider load at the top', unit: 'g', dp: 2 },
    { key: 'ok', label: 'Clears the top?' },
    { key: 'gnow', label: 'g-force now', unit: 'g', dp: 2 },
  ],
  chart: { key: 'gnow', label: 'Rider g-force' },
  camera: { pos: [-14, 20, 62], target: [-6, 14, 0] },
  sky: ['#6aa6dc', '#d3e5f3'],
  fog: false,
  notes: [
    ['Energy', 'Ignoring friction, v² = 2g·(drop). A 34 m drop gives about 26 m/s (93 km/h) at the bottom.'],
    ['g-force', 'Riders feel their weight plus the push needed to turn: n = v²/(gρ) ± 1. At the bottom it adds; at the top it subtracts, so the top needs v² ≥ gρ just to stay pressed in.'],
    ['Teardrop', 'Werner Stengel’s clothoid loops (1976 onward) tighten the curve at the top where the car is slow and open it at the bottom where it is fast, keeping g-forces near 4–5 g.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; const g = ctx.mesh(new T.PlaneGeometry(200, 80), '#5c8f4e'); g.rotation.x = -Math.PI / 2; g.position.y = -0.6;
    track = ctx.line([], '#ff5a6e'); car = ctx.group(); ctx.box(2.2, 0.9, 1.4, '#ffd166', car); riders = [0, 1].map(i => { const p = ctx.person(['#3a6bd1', '#d84a4a'][i], car); p.scale.setScalar(0.6); p.position.set(i ? 0.5 : -0.5, 0.3, 0); return p; });
    gmark = ctx.points(400, 0.45); lbl = ctx.label('', '#1b2433', 1.4);
    for (let i = 0; i < 10; i++) { const t = ctx.tree(); t.scale.setScalar(2.2); t.position.set(-60 + i * 14, -0.6, -14 - (i % 3) * 4); }
    this._sup = ctx.line([], '#8d97ab', ctx.scene, { segments: true, opacity: 0.6 });
  },
  rebuild(ctx) {
    const P = ctx.P, { out, loop } = buildTrack(P); pts = out; ctx.setLine(track, out);
    const sup = []; for (let i = 0; i < out.length; i += 6) if (out[i][1] > 1) sup.push([out[i][0], -0.6, out[i][2]], [out[i][0], out[i][1], out[i][2]]); ctx.setLine(this._sup, sup);
    // energy along the path with friction proportional to path length
    let s = 0; const info = out.map((p, i) => { if (i) s += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1], p[2] - out[i - 1][2]); const v2 = 2 * G * (P.H - p[1]) - P.mu * G * s * 2; return { v2, s }; });
    const i0 = 81, li = loop.map((q, j) => Object.assign([...q], { v2: info[i0 + j]?.v2 ?? 0 }));
    // g at each loop point: angle φ along the loop from the bottom
    let phi = 0; const gl = li.map((q, j) => { if (j) phi += 0.25 / q[3]; const v2 = Math.max(0, q.v2); return v2 / (G * q[3]) + Math.cos(phi); });
    const top = li.reduce((a, q, j) => (q[1] > a.y ? { y: q[1], j } : a), { y: -1, j: 0 });
    st = { info, gl, i0, n: out.length, vb: Math.sqrt(Math.max(0, info[i0].v2)), vt: Math.sqrt(Math.max(0, li[top.j].v2)), gb: gl[0], gt: gl[top.j] };
    for (let i = 0; i < 400; i++) { const j = Math.floor(i / 400 * (li.length - 1)), q = loop[j], gv = gl[j]; ctx.setPoint(gmark, i, q[0] - (loop.at(-1)[0]) * j / loop.length, q[1], q[2], ctx.ramp(Math.min(1, Math.max(0, gv / 6)))); }
  },
  update(ctx, dt) {
    const P = ctx.P; st.pos = (st.pos ?? 0); const k = Math.min(st.n - 2, Math.floor(st.pos)), v = Math.sqrt(Math.max(0.5, st.info[k].v2));
    st.pos += v * dt * 0.8 * 4; if (st.pos >= st.n - 2 || st.info[k].v2 < 0) st.pos = 0;
    const p = pts[k], q = pts[k + 1]; car.position.set(p[0], p[1] + 0.6, p[2]); car.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const inLoop = k >= st.i0 && k - st.i0 < st.gl.length, gnow = inLoop ? st.gl[k - st.i0] : 1;
    ctx.setLabel(lbl, `${Math.round(v * 3.6)} km/h · ${gnow.toFixed(1)} g`); lbl.position.set(p[0], p[1] + 4, p[2]);
    return { vb: st.vb * 3.6, vt: st.vt * 3.6, gb: st.gb, gt: st.gt, ok: st.gt > 0 ? 'Yes' : 'No — stalls', gnow };
  },
};
