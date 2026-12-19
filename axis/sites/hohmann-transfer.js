// Hohmann transfer between circular orbits around Earth (μ = 398,600 km³/s²).
// Burn 1 raises the far point to r2; half an ellipse later, burn 2 circularises.
const MU = 398600.4418, RE = 6371, SC = 1 / 4000;
let earth, o1, o2, ell, craft, trail, burn, lbls = [];

function calc(P) {
  const r1 = RE + P.a1, r2 = RE + P.a2, a = (r1 + r2) / 2;
  const v1 = Math.sqrt(MU / r1), v2 = Math.sqrt(MU / r2);
  const dv1 = v1 * (Math.sqrt(2 * r2 / (r1 + r2)) - 1), dv2 = v2 * (1 - Math.sqrt(2 * r1 / (r1 + r2)));
  const tt = Math.PI * Math.sqrt(a ** 3 / MU), e = Math.abs(r2 - r1) / (r1 + r2);
  const phase = 180 * (1 - ((r1 + r2) / (2 * r2)) ** 1.5);
  return { r1, r2, a, e, dv1, dv2, tt, phase, T1: 2 * Math.PI * Math.sqrt(r1 ** 3 / MU), T2: 2 * Math.PI * Math.sqrt(r2 ** 3 / MU) };
}
const circle = r => { const p = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; p.push([r * Math.cos(a), 0, r * Math.sin(a)]); } return p; };

export default {
  id: 'hohmann-transfer',
  intro: 'A spacecraft circles in a low orbit, fires its engine, coasts half an ellipse out to the higher orbit and fires again. The model plays the whole manoeuvre on loop with the real timings scaled down.',
  params: [
    { key: 'a1', label: 'Start orbit altitude (km)', min: 200, max: 2000, step: 10, value: 400, dp: 0 },
    { key: 'a2', label: 'Target orbit altitude (km)', min: 2000, max: 40000, step: 100, value: 35786, dp: 0 },
  ],
  scenarios: [
    { name: 'LEO → GEO', values: { a1: 400, a2: 35786 }, desc: 'From a space-station orbit to geostationary orbit.' },
    { name: 'LEO → GPS', values: { a1: 400, a2: 20200 }, desc: 'Up to the medium orbit used by GPS satellites.' },
    { name: 'Small hop', values: { a1: 500, a2: 2200 }, desc: 'A modest raise within low Earth orbit.' },
  ],
  metrics: [
    { key: 'dv1', label: 'Burn 1 (departure)', unit: 'km/s', dp: 3 },
    { key: 'dv2', label: 'Burn 2 (arrival)', unit: 'km/s', dp: 3 },
    { key: 'dv', label: 'Total Δv', unit: 'km/s', dp: 3 },
    { key: 'tt', label: 'Transfer time', unit: 'h', dp: 2 },
    { key: 'e', label: 'Transfer ellipse eccentricity', dp: 3 },
    { key: 'phase', label: 'Target lead angle at burn 1', unit: '°', dp: 1 },
  ],
  chart: { key: 'dv', label: 'Total Δv' },
  camera: { pos: [0, 20, 15], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['Two burns', 'Δv₁ = √(μ/r₁)(√(2r₂/(r₁ + r₂)) − 1) raises the far side of the orbit. Δv₂ = √(μ/r₂)(1 − √(2r₁/(r₁ + r₂))) circularises at the top.'],
    ['Timing', 'The transfer takes half the ellipse’s period, π√(a³/μ). To meet a target in the high orbit, it must lead by the phase angle when burn 1 fires.'],
    ['Why it is efficient', 'For moderate orbit ratios the Hohmann transfer uses the least Δv of any two-impulse transfer between circular orbits.'],
  ],
  setup(ctx) {
    earth = ctx.mesh(new ctx.THREE.SphereGeometry(RE * SC, 48, 32), '#2f6fbf'); earth.material.emissive = new ctx.THREE.Color('#0a1d33');
    o1 = ctx.line([], '#8fb4ff'); o2 = ctx.line([], '#7cf0c5'); ell = ctx.line([], '#ffd166', ctx.scene, { opacity: 0.6 });
    craft = ctx.ball(0.18, '#ffffff'); trail = ctx.line([], '#ffffff'); burn = ctx.mesh(new ctx.THREE.ConeGeometry(0.18, 0.8, 10), '#ff8c5a');
    lbls = [ctx.label('Burn 1', '#ff8c5a', 0.5), ctx.label('Burn 2', '#ff8c5a', 0.5), ctx.label('', '#ffffff', 0.5)];
  },
  rebuild(ctx) {
    const c = calc(ctx.P); this._c = c;
    ctx.setLine(o1, circle(c.r1 * SC)); ctx.setLine(o2, circle(c.r2 * SC));
    const pts = []; for (let i = 0; i <= 128; i++) { const nu = i / 128 * Math.PI * 2, r = c.a * (1 - c.e * c.e) / (1 + c.e * Math.cos(nu)); pts.push([r * SC * Math.cos(nu), 0, r * SC * Math.sin(nu)]); }
    ctx.setLine(ell, pts);
    lbls[0].position.set(c.r1 * SC + 0.8, 0.6, 0); lbls[1].position.set(-c.r2 * SC - 0.8, 0.6, 0);
  },
  update(ctx) {
    const c = this._c, cyc = 12, t = ctx.t % cyc, tr = [];
    let pos, ph;
    if (t < 3) { const a = t / 3 * Math.PI * 2; pos = [c.r1 * Math.cos(a), c.r1 * Math.sin(a)]; ph = 'Low orbit'; }
    else if (t < 8) {
      const M = (t - 3) / 5 * Math.PI; let E = M; for (let i = 0; i < 20; i++) E = E - (E - c.e * Math.sin(E) - M) / (1 - c.e * Math.cos(E));
      const nu = 2 * Math.atan2(Math.sqrt(1 + c.e) * Math.sin(E / 2), Math.sqrt(1 - c.e) * Math.cos(E / 2)), r = c.a * (1 - c.e * Math.cos(E));
      pos = [r * Math.cos(nu), r * Math.sin(nu)]; ph = 'Coasting · ' + ((t - 3) / 5 * c.tt / 3600).toFixed(1) + ' h';
    } else { const a = Math.PI + (t - 8) / 4 * Math.PI * 2 * Math.min(1, c.T1 / c.T2 * 3); pos = [c.r2 * Math.cos(a), c.r2 * Math.sin(a)]; ph = 'High orbit'; }
    craft.position.set(pos[0] * SC, 0, pos[1] * SC);
    const firing = (t > 2.85 && t < 3.25) || (t > 7.85 && t < 8.25); burn.visible = firing;
    burn.position.copy(craft.position); burn.rotation.set(0, 0, Math.PI / 2);
    ctx.setLabel(lbls[2], ph); lbls[2].position.copy(craft.position).add(new ctx.THREE.Vector3(0, 1, 0));
    earth.rotation.y += 0.002;
    return { dv1: c.dv1, dv2: c.dv2, dv: c.dv1 + c.dv2, tt: c.tt / 3600, e: c.e, phase: c.phase };
  },
};
