// A 3-sphere (glome) of radius R passing through our 3D space, the way a
// ball passing through a flat world appears as a growing then shrinking
// circle. At offset w the slice is a sphere of radius √(R² − w²).
// Behind it, a row of slices shows the whole object like an MRI series.
const NG = 15;
let slice, ghosts, wline, lbls = [];

export default {
  id: 'glome-slices',
  intro: 'A four-dimensional ball drifting through our space. We only ever see one slice: a sphere that appears from a point, grows, shrinks and vanishes. The row behind shows evenly spaced slices of the whole 4D ball.',
  params: [
    { key: 'R', label: 'Glome radius R', min: 1, max: 4, step: 0.05, value: 2.5, dp: 2 },
    { key: 'v', label: 'Speed along w', min: 0.05, max: 1.5, step: 0.01, value: 0.4, dp: 2 },
    { key: 'tilt', label: 'Slice tilt (0 = straight through)', min: 0, max: 0.8, step: 0.01, value: 0, dp: 2 },
  ],
  scenarios: [
    { name: 'Pass through', values: { R: 2.5, v: 0.4, tilt: 0 }, desc: 'The glome crosses our space at a steady speed.' },
    { name: 'Big & slow', values: { R: 3.8, v: 0.2, tilt: 0 }, desc: 'A larger glome lingers, its slice staying near full size for longer.' },
    { name: 'Glancing', values: { R: 2.5, v: 0.4, tilt: 0.6 }, desc: 'Offset from the centre: the slice never reaches the full radius.' },
  ],
  metrics: [
    { key: 'w', label: 'Position along w', dp: 2 },
    { key: 'r', label: 'Slice radius', dp: 3 },
    { key: 'vol', label: 'Slice volume', dp: 2 },
    { key: 'hv', label: 'Glome hypervolume ½π²R⁴', dp: 2 },
    { key: 'sa', label: 'Glome surface 2π²R³', dp: 2 },
    { key: 'share', label: 'Slice volume vs largest', unit: '%', dp: 1 },
  ],
  chart: { key: 'vol', label: 'Volume of the slice we see' },
  camera: { pos: [9, 6, 12], target: [-1, 1, -2] },
  fog: false,
  notes: [
    ['Flatland analogy', 'A sphere passing through a flat world looks like a circle that grows and shrinks. A 4D ball passing through 3D space looks like a sphere that does the same.'],
    ['Slice size', 'At distance w from the centre, the slice is a sphere of radius √(R² − w²). With an offset (tilt), the closest approach is at that offset, so the slice peaks below R.'],
    ['Measuring 4D', 'Stacking the slice volumes, ∫(4/3)π(R² − w²)^(3/2) dw, gives the hypervolume ½π²R⁴. The 3D boundary of the glome has volume 2π²R³.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    slice = ctx.mesh(new THREE.SphereGeometry(1, 48, 32), ctx.acc, { transparent: true, opacity: 0.8 });
    slice.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1.002, 16, 12)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.15 })));
    ghosts = ctx.inst(new THREE.SphereGeometry(1, 24, 16), NG, '#8fb4ff', ctx.scene, { transparent: true, opacity: 0.35 });
    wline = ctx.line([], '#ffd166'); lbls = [ctx.label('', '#ffffff', 0.55), ctx.label('w →', '#8d97ab', 0.45), ctx.label('our space', '#ffd166', 0.45)];
    ctx.floor(24, 24, -4);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, R = P.R, span = R + 1.5, w = ((ctx.t * P.v) % (2 * span)) - span, off = P.tilt * R;
    const d2 = w * w + off * off, r = d2 < R * R ? Math.sqrt(R * R - d2) : 0;
    slice.visible = r > 0.005; slice.scale.setScalar(Math.max(r, 1e-3)); slice.position.set(0, 1, 0);
    const rowZ = -6, kx = 3.2 / R;
    for (let i = 0; i < NG; i++) { const wi = -R + (i + 0.5) / NG * 2 * R, ri2 = R * R - wi * wi - off * off, ri = ri2 > 0 ? Math.sqrt(ri2) * 0.35 : 0; ctx.setInst(ghosts, i, wi * kx * 1.4, 1, rowZ, ri, ri, ri, Math.abs(wi - w) < R / NG ? '#ffd166' : ctx.ramp(0.3 + ri / R)); }
    ctx.setLine(wline, [[w * kx * 1.4, -1, rowZ], [w * kx * 1.4, 3, rowZ]]);
    lbls[0].position.set(0, 1 + Math.max(r, 0.3) + 0.6, 0); ctx.setLabel(lbls[0], 'slice radius ' + r.toFixed(2));
    lbls[1].position.set(R * kx * 1.4 + 1.2, 1, rowZ); lbls[2].position.set(w * kx * 1.4, 3.5, rowZ);
    const vol = 4 / 3 * Math.PI * r ** 3, vmax = 4 / 3 * Math.PI * Math.max(0, R * R - off * off) ** 1.5;
    return { w, r, vol, hv: 0.5 * Math.PI ** 2 * R ** 4, sa: 2 * Math.PI ** 2 * R ** 3, share: vmax ? vol / vmax * 100 : 0 };
  },
};
