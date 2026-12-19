// A floating block: equilibrium draft d = (ρ_block/ρ_fluid)·H. Displaced from
// it, the block bobs: m ẍ = −ρ_f g A x − c ẋ, period T = 2π √(d/g) (added
// mass ignored). Too dense a block (ρ_block > ρ_fluid) sinks.
let tank, water, block, lbl, st, wl;

export default {
  id: 'buoyancy',
  intro: 'Drop a block into water. It sinks until the water it pushes aside weighs as much as the block, then bobs around that depth. Pine floats high, ice floats with about 90% under water, and steel sinks unless the water is denser.',
  params: [
    { key: 'rho', label: 'Block density (kg/m³)', min: 100, max: 8000, step: 10, value: 500, dp: 0 },
    { key: 'fluid', label: 'Fluid density (kg/m³)', min: 700, max: 13600, step: 10, value: 1000, dp: 0 },
    { key: 'H', label: 'Block height (m)', min: 0.2, max: 1.2, step: 0.01, value: 0.6, dp: 2 },
    { key: 'damp', label: 'Water damping', min: 0, max: 3, step: 0.05, value: 0.6, dp: 2 },
  ],
  scenarios: [
    { name: 'Pine in water', values: { rho: 500, fluid: 1000 }, desc: 'Pine is half as dense as water: half the block sits under the surface.' },
    { name: 'Ice in seawater', values: { rho: 917, fluid: 1025 }, desc: 'Ice floats with about 89% submerged: the tip of the iceberg.' },
    { name: 'Steel in mercury', values: { rho: 7850, fluid: 13600 }, desc: 'Steel sinks in water but floats in mercury, 58% under.' },
  ],
  metrics: [
    { key: 'sub', label: 'Share under the surface', unit: '%', dp: 1 },
    { key: 'draft', label: 'Equilibrium depth', unit: 'cm', dp: 1 },
    { key: 'T', label: 'Bobbing period', unit: 's', dp: 2 },
    { key: 'Fb', label: 'Buoyant force now (per m² top)', unit: 'kN/m²', dp: 2 },
    { key: 'W', label: 'Weight (per m² top)', unit: 'kN/m²', dp: 2 },
    { key: 'state', label: 'State' },
  ],
  chart: { key: 'y', label: 'Depth of the block bottom' },
  camera: { pos: [2.4, 1.4, 3.2], target: [0, 0, 0] },
  sky: ['#1a2c48', '#0c1424'],
  notes: [
    ['Archimedes', 'The upward force on a body in a fluid equals the weight of the fluid it displaces: F = ρ_fluid · g · V_under.'],
    ['Floating depth', 'For a block of uniform density, the share under the surface is ρ_block / ρ_fluid. Seawater (1,025 kg/m³) holds ice up slightly more than fresh water.'],
    ['Bobbing', 'Pushed down, the block gets extra buoyancy proportional to how far, so it oscillates like a mass on a spring with period 2π√(depth/g).'],
  ],
  fine: 'The water that moves with the block (added mass) is ignored, so real bobbing is a bit slower.',
  setup(ctx) {
    const T = ctx.THREE;
    tank = ctx.mesh(new T.BoxGeometry(2.4, 2.4, 2.4), '#9fd0ff', { transparent: true, opacity: 0.08, side: T.BackSide }); tank.position.y = -0.2;
    water = ctx.mesh(new T.BoxGeometry(2.38, 1, 2.38), '#2f7fd0', { transparent: true, opacity: 0.45, roughness: 0.1 });
    block = ctx.mesh(new T.BoxGeometry(0.8, 1, 0.8), '#c98a4b'); wl = ctx.line([], '#ffffff', ctx.scene, { opacity: 0.8 });
    lbl = ctx.label('', '#ffffff', 0.18);
  },
  rebuild(ctx) {
    const P = ctx.P; block.scale.y = P.H; block.material.color.set(P.rho > 5000 ? '#9aa3b2' : P.rho > 900 ? '#d9f1ff' : '#c98a4b');
    if (P.rho > 900 && P.rho < 1000) block.material.opacity = 0.85, block.material.transparent = true; else block.material.transparent = false;
    st = { y: 0, v: 0, cyc: 0 };
  },
  update(ctx, dt) {
    const P = ctx.P, g = 9.81, d = Math.min(P.H, P.rho / P.fluid * P.H), floats = P.rho < P.fluid, depth0 = 1.3;
    st.cyc += dt; if (st.cyc > 9) { st.cyc = 0; st.y = -P.H * 0.6; st.v = 0; } // drop again
    for (let k = 0; k < 10; k++) {
      const h = dt / 10, under = Math.max(0, Math.min(P.H, st.y)); // depth of block bottom below surface
      const a = g * (1 - P.fluid * under / (P.rho * P.H)) - P.damp * st.v * (under > 0 ? 1 : 0.1);
      st.v += a * h; st.y += st.v * h; if (!floats && st.y > depth0 + 0.6) { st.y = depth0 + 0.6; st.v = 0; }
    }
    // st.y: depth of the block's bottom below the surface (positive = below)
    const top = 0.5; water.scale.y = top + 1.4; water.position.y = top - (top + 1.4) / 2;
    block.position.y = top - st.y + P.H / 2; ctx.setLine(wl, [[-1.2, top + 0.002, 0.41], [1.2, top + 0.002, 0.41]]);
    const under = Math.max(0, Math.min(P.H, st.y));
    ctx.setLabel(lbl, floats ? `${(d / P.H * 100).toFixed(0)}% under` : 'Sinks'); lbl.position.set(0, top + P.H + 0.35, 0);
    return { sub: floats ? d / P.H * 100 : 100, draft: floats ? d * 100 : P.H * 100, T: floats ? 2 * Math.PI * Math.sqrt(d / g) : '—', Fb: P.fluid * g * under / 1000, W: P.rho * g * P.H / 1000, state: floats ? 'Floats' : 'Sinks', y: st.y * 100 };
  },
};
