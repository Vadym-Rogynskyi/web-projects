// Steinmetz solids: the region inside two (or three) perpendicular cylinders
// of radius r. Bicylinder volume 16r³/3, surface 16r²; tricylinder volume
// 8(2 − √2) r³, surface 24(2 − √2) r². A Monte Carlo cloud checks the volume
// as the autopilot samples points in the bounding cube.
let cyls = [], solid, cloud, lbl, rand, st;

export default {
  id: 'steinmetz',
  intro: 'Push two pipes of the same size through each other at right angles and keep only the part inside both: a curved solid with four faces that meet in two ellipses. Archimedes found its volume without calculus. Add a third pipe and you get a rounded cube. Random dots check the volume as they land.',
  params: [
    { key: 'n', label: 'Number of cylinders', min: 2, max: 3, step: 1, value: 2, dp: 0 },
    { key: 'r', label: 'Cylinder radius', min: 0.5, max: 1.5, step: 0.01, value: 1, dp: 2 },
    { key: 'show', label: 'Show the cylinders (1)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Bicylinder', values: { n: 2, show: 1 }, desc: 'Two cylinders: volume 16/3 r³, exactly 2/3 of the bounding cube.' },
    { name: 'Tricylinder', values: { n: 3, show: 1 }, desc: 'Three cylinders: volume 8(2 − √2) r³ ≈ 4.69 r³.' },
    { name: 'Solid only', values: { n: 3, show: 0 }, desc: 'The rounded cube by itself.' },
  ],
  metrics: [
    { key: 'Vex', label: 'Exact volume', dp: 4 },
    { key: 'Vmc', label: 'Random-dot estimate', dp: 4 },
    { key: 'err', label: 'Estimate error', unit: '%', dp: 2 },
    { key: 'S', label: 'Surface area', dp: 3 },
    { key: 'cube', label: 'Share of the bounding cube', unit: '%', dp: 2 },
    { key: 'pts', label: 'Dots thrown', dp: 0 },
  ],
  chart: { key: 'Vmc', label: 'Random-dot volume estimate' },
  camera: { pos: [3, 2.4, 3.6], target: [0, 0, 0] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Archimedes', 'In The Method, Archimedes showed the bicylinder is 2/3 of the cube around it by comparing slices. Every horizontal slice is a square inscribed in the cylinders’ circle.'],
    ['Slices', 'A slice at height z is a square of side 2√(r² − z²); adding them up gives ∫4(r² − z²)dz = 16r³/3.'],
    ['Monte Carlo', 'Throw random points into the cube and count the fraction inside all cylinders. The error shrinks like 1/√N.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; for (let i = 0; i < 3; i++) { const c = ctx.mesh(new T.CylinderGeometry(1, 1, 3.4, 48, 1, true), ['#5ab0ff', '#ff8a3d', '#7cf0c5'][i], { transparent: true, opacity: 0.16, side: T.DoubleSide }); cyls.push(c); }
    cyls[0].rotation.z = Math.PI / 2; cyls[1].rotation.x = Math.PI / 2;
    solid = ctx.param(96, 96, null, ctx.scene, { roughness: 0.35 }); cloud = ctx.points(1500, 0.03); lbl = ctx.label('', '#e9edf5', 0.2); lbl.position.set(0, 1.9, 0);
  },
  rebuild(ctx) {
    const P = ctx.P, r = P.r; cyls.forEach((c, i) => { c.scale.set(r, 1, r); c.visible = !!P.show && (i < 2 || P.n === 3); });
    // surface: radial function on the sphere of directions; inside all cylinders ⇔ max over pairs of sqrt(a²+b²) ≤ r
    ctx.setParam(solid, (u, v) => { const th = u * 2 * Math.PI, ph = v * Math.PI, d = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
      const lims = [Math.hypot(d[1], d[2]), Math.hypot(d[0], d[1])]; if (P.n === 3) lims.push(Math.hypot(d[0], d[2])); const m = Math.max(...lims), R = r / m; return [d[0] * R, d[1] * R, d[2] * R, 0.15 + 0.7 * Math.abs(d[1])]; });
    rand = ctx.rng(17); st = { inside: 0, total: 0, buf: [] };
  },
  update(ctx) {
    const P = ctx.P, r = P.r; for (let k = 0; k < 60; k++) { const p = [(rand() * 2 - 1) * r, (rand() * 2 - 1) * r, (rand() * 2 - 1) * r], inn = Math.hypot(p[1], p[2]) <= r && Math.hypot(p[0], p[1]) <= r && (P.n === 2 || Math.hypot(p[0], p[2]) <= r); st.total++; if (inn) st.inside++; st.buf.push([p, inn]); if (st.buf.length > 1500) st.buf.shift(); }
    st.buf.forEach(([p, inn], i) => ctx.setPoint(cloud, i, p[0] * 1.002, p[1] * 1.002, p[2] * 1.002, inn ? '#ffd166' : '#3a4258'));
    solid.rotation.y = cyls[0].rotation.y = ctx.t * 0; // keep aligned
    const Vex = P.n === 2 ? 16 / 3 * r ** 3 : 8 * (2 - Math.SQRT2) * r ** 3, S = P.n === 2 ? 16 * r * r : 24 * (2 - Math.SQRT2) * r * r, Vmc = st.inside / st.total * 8 * r ** 3;
    ctx.setLabel(lbl, `${st.inside} of ${st.total} dots inside`);
    return { Vex, Vmc, err: (Vmc / Vex - 1) * 100, S, cube: Vex / (8 * r ** 3) * 100, pts: st.total };
  },
};
