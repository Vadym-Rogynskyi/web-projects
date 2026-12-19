// Skydiver fall with quadratic drag: m dv/dt = m g − ½ ρ(h) Cd A v².
// Air density falls with height, ρ = 1.225 e^(−h/8500), so terminal speed is
// higher up. The parachute opens at a chosen height and grows over ~3 s.
const G = 9.81;
let diver, chute, lbl, trail, ground, st, plan;

function fly(P) {
  let h = P.h0, v = 0, t = 0, top = 0, ff = 0, to = null; const tr = [];
  while (h > 0 && t < 900) {
    const rho = 1.225 * Math.exp(-h / 8500), open = h < P.open; if (open && to === null) to = t; const oa = open ? Math.min(1, (t - to) / 3) : 0;
    const CdA = P.cda * (1 - oa) + 28 * 1.3 * oa, a = G - 0.5 * rho * CdA * v * Math.abs(v) / P.m;
    v += a * 0.02; h -= v * 0.02; t += 0.02; top = Math.max(top, v); if (!open) ff = t;
    if (tr.length === 0 || t - tr.at(-1).t > 0.1) tr.push({ t, h, v, open });
  }
  return { tr, top, ff, t, land: v, to };
}
function st_t(tr, P) { const i = tr.findIndex(p => p.h < P.open); return i < 0 ? null : tr[i].t; }

export default {
  id: 'skydive-drag',
  intro: 'A skydiver leaves the plane, speeds up until air drag balances gravity, then opens the canopy. Belly-down, a diver tops out near 200 km/h; head-down, near 300. Thin air at altitude lets them fall faster at first.',
  params: [
    { key: 'h0', label: 'Exit altitude (m)', min: 1500, max: 6000, step: 50, value: 4000, dp: 0 },
    { key: 'open', label: 'Parachute opening height (m)', min: 700, max: 2000, step: 25, value: 1200, dp: 0 },
    { key: 'cda', label: 'Body drag area Cd·A (m²)', min: 0.15, max: 0.9, step: 0.01, value: 0.55, dp: 2 },
    { key: 'm', label: 'Diver + gear mass (kg)', min: 55, max: 120, step: 1, value: 90, dp: 0 },
  ],
  scenarios: [
    { name: 'Belly-to-earth', values: { cda: 0.55, h0: 4000, open: 1200 }, desc: 'Stable arch position: about 195 km/h at terminal speed.' },
    { name: 'Head-down', values: { cda: 0.24, h0: 4000, open: 1200 }, desc: 'Less frontal area: near 300 km/h.' },
    { name: 'Hop and pop', values: { cda: 0.55, h0: 1500, open: 1300 }, desc: 'Canopy opened seconds after exit, long before terminal speed.' },
  ],
  metrics: [
    { key: 'top', label: 'Top speed', unit: 'km/h', dp: 0 },
    { key: 'term', label: 'Terminal speed at 1,500 m', unit: 'km/h', dp: 0 },
    { key: 'ff', label: 'Freefall time', unit: 's', dp: 1 },
    { key: 'tot', label: 'Exit to landing', unit: 's', dp: 0 },
    { key: 'land', label: 'Landing speed under canopy', unit: 'm/s', dp: 1 },
    { key: 'now', label: 'Speed now', unit: 'km/h', dp: 0 },
  ],
  chart: { key: 'now', label: 'Speed' },
  camera: { pos: [9, 2, 13], target: [0, 2, 0] },
  sky: ['#4a86c8', '#cfe3f3'],
  fog: false,
  notes: [
    ['Terminal speed', 'Drag grows with v², so speed levels off at v_t = √(2mg / (ρ·Cd·A)). It takes about 10–12 s and 450 m to get close.'],
    ['Thin air', 'Air density at 4,000 m is about 64% of sea level, so terminal speed there is about 25% higher. As the diver drops, they slow down slightly.'],
    ['Canopy', 'A modern ram-air canopy of ~24 m² slows the diver to about 5 m/s of descent. Most skydivers open around 900–1,200 m.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; diver = ctx.group(); const p = ctx.person('#ff8a3d', diver, '#2a3142'); p.rotation.x = Math.PI / 2; p.scale.setScalar(1.6);
    chute = ctx.mesh(new T.SphereGeometry(4, 24, 8, 0, Math.PI * 2, 0, Math.PI / 3), '#d84a4a', { side: T.DoubleSide }, diver); chute.position.y = 6;
    this._lines = ctx.line([[0, 1.5, 0], [-3.4, 4, 0], [0, 1.5, 0], [3.4, 4, 0], [0, 1.5, 0], [0, 4, 3.4], [0, 1.5, 0], [0, 4, -3.4]], '#ffffff', diver, { segments: true, opacity: 0.6 });
    trail = ctx.line([], '#ffffff', ctx.scene, { opacity: 0.4 }); lbl = ctx.label('', '#1b2433', 1.2);
    ground = ctx.group(); const g = ctx.mesh(new T.PlaneGeometry(400, 400), '#5c8f4e', {}, ground); g.rotation.x = -Math.PI / 2; for (let i = 0; i < 30; i++) { const t = ctx.tree(ground); t.scale.setScalar(3); t.position.set((i * 37 % 200) - 100, 0, (i * 53 % 200) - 100); }
    this._cl = [0, 1, 2, 3, 4].map(i => { const c = ctx.mesh(new T.SphereGeometry(6, 10, 8), '#ffffff', { transparent: true, opacity: 0.7 }); c.scale.set(2, 0.5, 1.2); return c; });
  },
  rebuild(ctx) { plan = fly(ctx.P); st = { t: 0 }; },
  update(ctx, dt) {
    const P = ctx.P; st.t += dt * 4; if (st.t > plan.t + 4) st.t = 0;
    const i = Math.min(plan.tr.length - 1, Math.floor(st.t / 0.1)), s = plan.tr[i] ?? plan.tr.at(-1), scale = 0.04;
    diver.position.set(0, 0, 0); ground.position.y = -s.h * scale - 4;
    this._cl.forEach((c, k) => { c.position.set((k - 2) * 25, (1800 + k * 600) * scale - s.h * scale, -30 - k * 8); });
    const oa = s.open ? Math.min(1, (st.t - (plan.to ?? st.t)) / 3) : 0; chute.visible = this._lines.visible = s.open; chute.scale.setScalar(0.2 + 0.8 * oa); diver.children[0].rotation.x = s.open ? 0 : Math.PI / 2;
    ctx.setLabel(lbl, `${Math.round(s.h)} m · ${Math.round(s.v * 3.6)} km/h`); lbl.position.set(0, 7, 0);
    const term = Math.sqrt(2 * P.m * G / (1.225 * Math.exp(-1500 / 8500) * P.cda));
    return { top: plan.top * 3.6, term: term * 3.6, ff: plan.ff, tot: plan.t, land: plan.land, now: s.v * 3.6 };
  },
};
