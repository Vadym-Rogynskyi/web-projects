// Ballistic pendulum. Momentum is conserved in the (inelastic) catch:
// V = m v/(m + M). Energy is then conserved in the swing: h = V²/(2g), so
// v = (m+M)/m · √(2 g h). Most of the projectile's kinetic energy turns to heat.
const G = 9.81;
let block, rope, shot, lbl, arc, st;

export default {
  id: 'ballistic-pendulum',
  intro: 'A projectile flies into a wooden block hanging on cords and sticks. The block swings up; from how high it rises you can work out how fast the projectile was going, the way physicists did it before electronic timers.',
  params: [
    { key: 'm', label: 'Projectile mass (g)', min: 1, max: 100, step: 0.5, value: 8, dp: 1 },
    { key: 'v', label: 'Projectile speed (m/s)', min: 5, max: 900, step: 1, value: 350, dp: 0 },
    { key: 'M', label: 'Block mass (kg)', min: 0.5, max: 10, step: 0.1, value: 4, dp: 1 },
    { key: 'L', label: 'Cord length (m)', min: 0.5, max: 3, step: 0.05, value: 1.5, dp: 2 },
  ],
  scenarios: [
    { name: 'Classic lab', values: { m: 8, v: 350, M: 4, L: 1.5 }, desc: 'An 8 g pellet at 350 m/s lifts a 4 kg block by about 2.5 cm.' },
    { name: 'Classroom dart', values: { m: 60, v: 9, M: 0.6, L: 1 }, desc: 'A spring-gun ball at 9 m/s into a light catcher swings it high.' },
    { name: 'Heavy block', values: { m: 8, v: 350, M: 10, L: 1.5 }, desc: 'Heavier block, smaller swing: the measurement gets harder.' },
  ],
  metrics: [
    { key: 'V', label: 'Block speed after catch', unit: 'm/s', dp: 3 },
    { key: 'h', label: 'Rise height', unit: 'cm', dp: 2 },
    { key: 'ang', label: 'Swing angle', unit: '°', dp: 1 },
    { key: 'vback', label: 'Speed worked back from the rise', unit: 'm/s', dp: 1 },
    { key: 'kept', label: 'Kinetic energy kept', unit: '%', dp: 2 },
    { key: 'heat', label: 'Energy turned to heat', unit: 'J', dp: 1 },
  ],
  chart: { key: 'ang', label: 'Swing angle' },
  camera: { pos: [1.6, -0.5, 2.6], target: [-0.2, -0.9, 0] },
  sky: ['#1b2944', '#0b1220'],
  notes: [
    ['Two steps', 'The catch is an inelastic collision: momentum is conserved but energy is not. The swing that follows conserves energy (ignoring air), so the rise h gives the speed after the catch.'],
    ['Working back', 'v = (m + M)/m · √(2gh). Benjamin Robins invented the method in 1742 to measure musket ball speeds.'],
    ['Energy lost', 'Only m/(m + M) of the projectile’s energy survives the catch; with a light pellet and a heavy block that is a fraction of a per cent. The rest heats and deforms the block.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; const beam = ctx.box(1.2, 0.06, 0.06, '#8a93a6'); beam.position.y = 0.05;
    block = ctx.group(); ctx.box(0.4, 0.25, 0.25, '#b07a45', block); rope = ctx.line([], '#e9edf5', ctx.scene, { segments: true });
    shot = ctx.ball(0.02, '#c9ced9', ctx.scene, { metalness: 0.8 }); arc = ctx.line([], '#ffd166', ctx.scene, { opacity: 0.5 });
    lbl = ctx.label('', '#ffffff', 0.12); this._gun = ctx.box(0.5, 0.06, 0.06, '#2a3142');
  },
  rebuild(ctx) {
    const P = ctx.P, m = P.m / 1000, V = m * P.v / (m + P.M), h = V * V / (2 * G), cosA = 1 - h / P.L, ang = cosA < -1 ? Math.PI : Math.acos(Math.max(-1, cosA));
    st = { V, h, ang, m }; this._gun.position.set(-2.2, -P.L, 0);
    ctx.setLine(arc, [...Array(41)].map((_, i) => { const a = ang * i / 40; return [Math.sin(a) * P.L, -Math.cos(a) * P.L, 0]; }));
  },
  update(ctx) {
    const P = ctx.P, T = 2 * Math.PI * Math.sqrt(P.L / G), cyc = 1 + T * 2.5, t = ctx.t % cyc;
    let a = 0; if (t < 1) { shot.visible = true; shot.position.set(-1.9 + 1.7 * t, -P.L, 0); } else { shot.visible = false; a = st.ang * Math.sin(2 * Math.PI * (t - 1) / T) * Math.exp(-(t - 1) * 0.05); }
    block.position.set(Math.sin(a) * P.L, -Math.cos(a) * P.L, 0); block.rotation.z = a;
    ctx.setLine(rope, [[-0.15, 0.05, 0], [block.position.x - 0.15 * Math.cos(a), block.position.y + 0.125 - 0.15 * Math.sin(a), 0], [0.15, 0.05, 0], [block.position.x + 0.15 * Math.cos(a), block.position.y + 0.125 + 0.15 * Math.sin(a), 0]]);
    ctx.setLabel(lbl, `rise ${(st.h * 100).toFixed(2)} cm`); lbl.position.set(0.4, -P.L + 0.5, 0);
    const vback = (st.m + P.M) / st.m * Math.sqrt(2 * G * st.h), E0 = 0.5 * st.m * P.v ** 2, E1 = 0.5 * (st.m + P.M) * st.V ** 2;
    return { V: st.V, h: st.h * 100, ang: st.ang * 180 / Math.PI, vback, kept: E1 / E0 * 100, heat: E0 - E1 };
  },
};
