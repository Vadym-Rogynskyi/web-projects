// Static pressure at a tap = ρ g (z_water − z_tap) minus friction loss on the
// way (Hazen–Williams: h_f = 10.67 L Q^1.852 / (C^1.852 d^4.87)). Houses sit
// on a hilly street; each tap's pressure is shown as a coloured column.
const G = 9.81, RHO = 1000, NH = 14;
let tower, tank, waterM, houses = [], bars, lbl, terrain, st, pipe;

const hill = x => 4 * Math.sin(x / 18) + 2 * Math.sin(x / 7 + 1);

export default {
  id: 'water-tower',
  intro: 'Why towns put water tanks on tall legs: every metre of height adds about 0.1 bar of pressure at the taps below. Houses up the hill get less pressure, and when everyone runs water at once, friction in the pipes takes a bite too.',
  params: [
    { key: 'H', label: 'Tower water level above the base (m)', min: 10, max: 60, step: 0.5, value: 40, dp: 1 },
    { key: 'demand', label: 'Water use (L/s per house)', min: 0, max: 0.5, step: 0.01, value: 0.15, dp: 2 },
    { key: 'd', label: 'Main pipe diameter (mm)', min: 50, max: 300, step: 5, value: 150, dp: 0 },
    { key: 'min', label: 'Minimum good pressure (bar)', min: 1, max: 3, step: 0.1, value: 2, dp: 1 },
  ],
  scenarios: [
    { name: 'Quiet night', values: { H: 40, demand: 0.02 }, desc: 'Little flow, little friction: pressure is set by height alone.' },
    { name: 'Morning rush', values: { H: 40, demand: 0.3, d: 150 }, desc: 'Showers everywhere: friction drops pressure at the far houses.' },
    { name: 'Short tower', values: { H: 20, demand: 0.15 }, desc: 'Houses up the hill get weak showers.' },
  ],
  metrics: [
    { key: 'pmax', label: 'Best tap pressure', unit: 'bar', dp: 2 },
    { key: 'pmin', label: 'Worst tap pressure', unit: 'bar', dp: 2 },
    { key: 'low', label: 'Houses below the minimum', dp: 0 },
    { key: 'loss', label: 'Friction loss to the far end', unit: 'm of head', dp: 2 },
    { key: 'psi', label: 'Worst pressure in psi', unit: 'psi', dp: 0 },
    { key: 'Q', label: 'Total flow', unit: 'L/s', dp: 1 },
  ],
  chart: { key: 'pmin', label: 'Worst tap pressure' },
  camera: { pos: [-14, 34, 78], target: [28, 14, 0] },
  sky: ['#6fa3d6', '#d5e6f3'],
  fog: false,
  notes: [
    ['Head', 'Pressure from a column of water is ρgh: each 10.2 m of height gives 1 bar (14.5 psi). Towers are usually built so taps get 3–5 bar.'],
    ['Friction', 'Flowing water loses head to pipe friction. Hazen–Williams estimates it from flow, length, diameter and a roughness factor (C = 130 here).'],
    ['Why towers', 'A tower lets pumps run steadily and stores water for peaks and fires; the tower, not the pump, holds the pressure.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; terrain = ctx.surface(60, 10, 120, 30); terrain.position.x = 40;
    ctx.setSurface(terrain, (u) => [hill(u * 120 - 20), new T.Color('#5c8f4e')]);
    tower = ctx.group(); for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const l = ctx.mesh(new T.CylinderGeometry(0.25, 0.25, 1, 8), '#8d97ab', {}, tower); l.position.set(x, 0, z); }
    tank = ctx.mesh(new T.SphereGeometry(4, 24, 16), '#c9ced9', { metalness: 0.5 }); waterM = ctx.label('', '#1b2433', 1.4);
    bars = ctx.inst(new T.BoxGeometry(1, 1, 1), NH, '#7cf0c5');
    for (let i = 0; i < NH; i++) { const x = 8 + i * 6, h = ctx.building(3, 3 + (i % 3), 3, ctx.scene, i + 2); h.position.set(x, hill(x) + (3 + (i % 3)) / 2, -5); houses.push(h); }
    pipe = ctx.line([], '#5ab0ff'); lbl = ctx.label('', '#1b2433', 1.6);
  },
  rebuild(ctx) {
    const P = ctx.P, base = hill(0); tower.children.forEach(l => { l.scale.y = P.H - 4; l.position.y = base + (P.H - 4) / 2; }); tank.position.set(0, base + P.H, 0);
    const p = [[0, base, 0]]; for (let i = 0; i < NH; i++) p.push([8 + i * 6, hill(8 + i * 6) - 0.5, -2]); ctx.setLine(pipe, p);
  },
  update(ctx) {
    const P = ctx.P, base = hill(0), zw = base + P.H, d = P.d / 1000, C = 130, flick = 1 + 0.15 * Math.sin(ctx.t * 0.7);
    let loss = 0, out = [], low = 0, Qtot = 0;
    for (let i = 0; i < NH; i++) {
      const downstream = (NH - i) * P.demand / 1000 * flick, L = 6 + (i === 0 ? 8 : 0); // flow in this pipe section
      loss += 10.67 * L * Math.pow(downstream, 1.852) / (Math.pow(C, 1.852) * Math.pow(d, 4.87));
      const x = 8 + i * 6, ptap = RHO * G * (zw - hill(x) - 1 - loss) / 1e5; out.push(ptap); if (ptap < P.min) low++;
      const bh = Math.max(0.05, ptap * 3); ctx.setInst(bars, i, x, hill(x) + 6 + bh / 2, -5, 1, bh, 1, ptap < P.min ? new ctx.THREE.Color('#ff5a6e') : ctx.ramp(Math.min(1, ptap / 6)));
    }
    Qtot = NH * P.demand * flick; bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    ctx.setLabel(waterM, `water level ${P.H.toFixed(0)} m`); waterM.position.set(0, base + P.H + 6, 0);
    ctx.setLabel(lbl, `worst tap ${Math.min(...out).toFixed(2)} bar`); lbl.position.set(50, 26, -5);
    return { pmax: Math.max(...out), pmin: Math.min(...out), low, loss, psi: Math.min(...out) * 14.5038, Q: Qtot };
  },
};
