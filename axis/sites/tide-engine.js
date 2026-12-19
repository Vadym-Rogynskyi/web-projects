// Equilibrium tide: the Moon and the Sun each raise a bulge whose height
// varies as (3cos²θ − 1), where θ is the angle from the body's direction.
// The Sun's effect is about 46% of the Moon's. Earth turns once a day while
// the Moon moves 13.2° per day, so tides repeat every ~12 h 25 min.
let earth, ocean, moon, sunDir, gauge, lbls = [], base;
const R = 3;

export default {
  id: 'tide-engine',
  intro: 'Earth spins under two tidal bulges, stretched out by the Moon and, more weakly, the Sun (light comes from the right). When they line up, tides are large (spring); at right angles they are small (neap). The pin is a tide gauge on the coast.',
  params: [
    { key: 'ex', label: 'Height exaggeration', min: 0.2, max: 2, step: 0.05, value: 1, unit: '×', dp: 2 },
    { key: 'dist', label: 'Moon distance (1 = average)', min: 0.9, max: 1.1, step: 0.005, value: 1, dp: 3 },
    { key: 'speed', label: 'Hours per second', min: 1, max: 24, step: 0.5, value: 6, dp: 1 },
    { key: 'phase0', label: 'Moon phase offset', min: 0, max: 360, step: 1, value: 0, unit: '°', dp: 0 },
  ],
  scenarios: [
    { name: 'Spring tide', values: { phase0: 0, dist: 1 }, desc: 'New moon: Sun and Moon pull along the same line and bulges add.' },
    { name: 'Neap tide', values: { phase0: 90, dist: 1 }, desc: 'First quarter: the bulges are at right angles and partly cancel.' },
    { name: 'Perigee spring', values: { phase0: 0, dist: 0.91 }, desc: 'A close Moon at new moon: a king tide. Tidal force grows as 1/d³.' },
  ],
  metrics: [
    { key: 'h', label: 'Tide at the gauge (relative)', dp: 3 },
    { key: 'range', label: 'Today’s range vs average', unit: '×', dp: 2 },
    { key: 'phase', label: 'Moon–Sun angle', unit: '°', dp: 0 },
    { key: 'kind', label: 'Tide type' },
    { key: 'moonf', label: 'Moon’s tidal force vs average', unit: '×', dp: 3 },
    { key: 'day', label: 'Day', dp: 2 },
  ],
  chart: { key: 'h', label: 'Water level at the gauge' },
  clock: 'h',
  camera: { pos: [0, 9, 11], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['Two bulges', 'Gravity is slightly stronger on the side facing the Moon and weaker on the far side, so the ocean stretches into two bulges. Height ∝ (3cos²θ − 1).'],
    ['Sun and Moon', 'The Sun is far heavier but much farther away; tidal force falls as 1/distance³, leaving the Sun at about 46% of the Moon’s effect.'],
    ['Timing', 'The Moon advances about 13.2° a day in its orbit, so a place meets the bulges every 12 h 25 min, not 12 h. Spring and neap tides alternate every ~7.4 days.'],
  ],
  fine: 'An equilibrium-tide sketch. Real tides are shaped by coastlines, ocean depth and resonance.',
  setup(ctx) {
    const { THREE } = ctx;
    earth = ctx.mesh(new THREE.SphereGeometry(R * 0.985, 48, 32), '#3f6b3a');
    const g = new THREE.SphereGeometry(R, 72, 48); base = g.attributes.position.array.slice();
    ocean = ctx.mesh(g, '#2f7fd6', { transparent: true, opacity: 0.8 });
    moon = ctx.ball(0.55, '#d9dde6');
    const sun = new THREE.DirectionalLight('#fff5e0', 1.5); sun.position.set(30, 0, 0); ctx.scene.add(sun);
    gauge = ctx.mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), '#ff5a6e');
    lbls = [ctx.label('Moon', '#d9dde6', 0.5), ctx.label('Sun →', '#ffd166', 0.55), ctx.label('', '#ff8fb1', 0.45)];
    lbls[1].position.set(9, 0.5, 0);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, hours = ctx.t * P.speed;
    const mAng = (P.phase0 + hours / 24 * 360 / 29.53) * Math.PI / 180, eAng = hours / 24 * Math.PI * 2;
    const md = [Math.cos(mAng), 0, -Math.sin(mAng)], sd = [1, 0, 0], kM = 1 / P.dist ** 3, kS = 0.46, amp = 0.22 * P.ex;
    moon.position.set(md[0] * 9, 0, md[2] * 9); lbls[0].position.set(md[0] * 9, 1, md[2] * 9);
    const pos = ocean.geometry.attributes.position, a = pos.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] / R, y = base[i + 1] / R, z = base[i + 2] / R;
      const cm = x * md[0] + z * md[2], cs = x * sd[0];
      const h = amp * (kM * (3 * cm * cm - 1) + kS * (3 * cs * cs - 1)) / 3, r = R * (1 + h * 0.6);
      a[i] = x * r; a[i + 1] = y * r; a[i + 2] = z * r;
    }
    pos.needsUpdate = true; ocean.geometry.computeVertexNormals();
    earth.rotation.y = eAng;
    const g = [Math.cos(eAng), 0, -Math.sin(eAng)], cm = g[0] * md[0] + g[2] * md[2], cs = g[0];
    const h = (kM * (3 * cm * cm - 1) + kS * (3 * cs * cs - 1)) / 3;
    const gr = R * (1 + amp * h * 0.6) + 0.4; gauge.position.set(g[0] * gr, 0, g[2] * gr); gauge.rotation.set(0, -eAng, Math.PI / 2);
    ctx.setLabel(lbls[2], 'Gauge ' + (h >= 0 ? 'high' : 'low')); lbls[2].position.set(g[0] * (gr + 0.8), 0.6, g[2] * (gr + 0.8));
    const phase = ((mAng * 180 / Math.PI) % 180 + 180) % 180, ang = Math.min(phase, 180 - phase);
    const range = (kM + kS * Math.cos(2 * ang * Math.PI / 180)) / 1;
    return { h, range, phase: ((mAng * 180 / Math.PI) % 360 + 360) % 360, kind: ang < 30 ? 'Spring' : ang > 60 ? 'Neap' : 'Between', moonf: kM, day: hours / 24 };
  },
};
