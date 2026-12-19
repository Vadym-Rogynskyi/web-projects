// Heavy symmetric top (fast-top approximation). Precession rate
// Ω = m·g·l / (I₃·ω). Nutation frequency ≈ I₃·ω / I₁. The top is stable
// while ω exceeds ω_c = 2√(m·g·l·I₁)/I₃ (the "sleeping top" condition for
// an upright top); friction slowly lowers ω until it wobbles and falls.
const G = 9.81;
let top, stem, tip, trail, lbl, st, path;

export default {
  id: 'gyro-top',
  intro: 'A spinning top leans over but does not fall: gravity’s torque turns its axis sideways instead, so it circles (precesses). Friction slowly drains the spin, precession speeds up, and eventually it topples. Then a new top is launched.',
  params: [
    { key: 'rpm', label: 'Launch spin (rpm)', min: 600, max: 4000, step: 10, value: 2400, dp: 0 },
    { key: 'tilt', label: 'Starting tilt', min: 5, max: 50, step: 1, value: 20, unit: '°', dp: 0 },
    { key: 'l', label: 'Centre of mass height (cm)', min: 1, max: 5, step: 0.1, value: 2.5, dp: 1 },
    { key: 'fr', label: 'Friction (spin lost per second)', min: 0, max: 12, step: 0.1, value: 5, unit: '%', dp: 1 },
  ],
  scenarios: [
    { name: 'Fast spin', values: { rpm: 3500, tilt: 15, l: 2.5, fr: 4 }, desc: 'High spin: slow, steady precession for a long time.' },
    { name: 'Slow spin', values: { rpm: 950, tilt: 25, l: 2.5, fr: 8 }, desc: 'Lower spin precesses faster and soon falls below the critical speed.' },
    { name: 'Tall top', values: { rpm: 1800, tilt: 20, l: 4.5, fr: 6 }, desc: 'A higher centre of mass means more torque and faster precession.' },
  ],
  metrics: [
    { key: 'rpm', label: 'Spin now', unit: 'rpm', dp: 0 },
    { key: 'prec', label: 'Precession period', unit: 's', dp: 2 },
    { key: 'nut', label: 'Nutation frequency', unit: 'Hz', dp: 1 },
    { key: 'crit', label: 'Critical spin', unit: 'rpm', dp: 0 },
    { key: 'tilt', label: 'Tilt', unit: '°', dp: 1 },
    { key: 'state', label: 'State' },
  ],
  chart: { key: 'tilt', label: 'Tilt of the axis' },
  camera: { pos: [5, 4, 6], target: [0, 1, 0] },
  notes: [
    ['Why it precesses', 'Gravity pulls down on the centre of mass, creating a torque. For a spinning top that torque changes the direction of the angular momentum, not its size, so the axis sweeps round.'],
    ['Formulas', 'Ω = mgl/(I₃ω). Top: 100 g, radius 3 cm disc (I₃ = ½mR²), I₁ = I₃/2 + ml². Nutation (the nodding) is fast, roughly I₃ω/I₁.'],
    ['Falling', 'Below the critical spin, the axis cannot hold up. Here the tilt grows as spin drops past that point until the top lies down.'],
  ],
  fine: 'Uses the fast-top approximation with a simple fall-over rule below the critical spin.',
  setup(ctx) {
    const { THREE } = ctx;
    const g = ctx.mesh(new THREE.CircleGeometry(6, 48), '#1d2436'); g.rotation.x = -Math.PI / 2;
    top = ctx.group(); stem = ctx.mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10), '#d9dde6', {}, top); stem.position.y = 1.1;
    const disc = ctx.mesh(new THREE.CylinderGeometry(1.1, 0.25, 0.5, 32), ctx.acc, {}, top); disc.position.y = 1.0;
    const stripe = ctx.mesh(new THREE.BoxGeometry(2.1, 0.52, 0.12), '#ffffff', {}, disc);
    tip = ctx.mesh(new THREE.ConeGeometry(0.2, 0.75, 16), '#d9dde6', {}, top); tip.position.y = 0.38; tip.rotation.x = Math.PI;
    trail = ctx.line([], '#ffd166'); lbl = ctx.label('', '#ffffff', 0.45); lbl.position.set(0, 3.6, 0);
    this.reset(ctx);
  },
  reset(ctx) { const P = ctx.P; this._key = P.rpm + '|' + P.tilt; st = { w: P.rpm * 2 * Math.PI / 60, th: P.tilt * Math.PI / 180, phi: 0, spin: 0, fallen: 0, t: 0 }; path = []; },
  rebuild(ctx) { if (!st || this._key !== ctx.P.rpm + '|' + ctx.P.tilt) this.reset(ctx); },
  update(ctx, dt) {
    const P = ctx.P, m = 0.1, R = 0.03, l = P.l / 100, I3 = 0.5 * m * R * R, I1 = I3 / 2 + m * l * l;
    const wc = 2 * Math.sqrt(m * G * l * I1) / I3;
    st.t += dt;
    st.w *= Math.exp(-P.fr / 100 * dt);
    const Om = m * G * l / (I3 * Math.max(st.w, 1)), nut = I3 * st.w / I1;
    let state = 'Precessing';
    if (st.w < wc) { st.th = Math.min(Math.PI / 2 - 0.12, st.th + dt * (wc - st.w) / wc * 2.5); state = 'Wobbling'; }
    if (st.th >= Math.PI / 2 - 0.13) { state = 'Fallen'; st.fallen += dt; if (st.fallen > 2.5) this.reset(ctx); }
    const thView = st.th + 0.03 * Math.sin(nut * st.t * 0.02) * Math.max(0, 1 - st.t / 6);
    if (state !== 'Fallen') st.phi += Om * dt * Math.min(1, 6 / Math.max(Om, 1e-6));
    st.spin += Math.min(st.w, 60) * dt;
    top.rotation.set(0, 0, 0); top.rotateY(st.phi); top.rotateZ(thView); top.children[1].rotation.y = st.spin;
    const head = new ctx.THREE.Vector3(0, 2.2, 0).applyEuler(top.rotation); path.push(head.toArray()); if (path.length > 240) path.shift(); ctx.setLine(trail, path);
    ctx.setLabel(lbl, state + ' · ' + Math.round(st.w * 60 / (2 * Math.PI)) + ' rpm');
    return { rpm: st.w * 60 / (2 * Math.PI), prec: 2 * Math.PI / Om, nut: nut / (2 * Math.PI), crit: wc * 60 / (2 * Math.PI), tilt: thView * 180 / Math.PI, state };
  },
};
