// Geometric optics in a spherical raindrop (Descartes). A ray with impact
// parameter b enters at i = asin(b), refracts to r = asin(b/n), reflects k
// times inside and leaves. Deviation D = 2(i − r) + k(π − 2r). Rays bunch
// near the minimum deviation, giving the rainbow at 180° − D_min.
const NR = 26, COLS = [['Red', 1.3311, '#ff4d4d'], ['Orange', 1.3330, '#ff9a3c'], ['Yellow', 1.3345, '#ffe14d'], ['Green', 1.3360, '#5ae07a'], ['Blue', 1.3390, '#4d9bff'], ['Violet', 1.3435, '#b06bff']];
let drop, rays = [], fan, lbls = [], R = 4;

function trace(b, n, k) {
  const i = Math.asin(b), r = Math.asin(b / n), pts = [];
  let a = Math.PI - i; pts.push([-9, b * R], [R * Math.cos(Math.PI - i) , R * Math.sin(Math.PI - i)]);
  let ang = Math.PI - i;
  for (let s = 0; s <= k; s++) { ang -= Math.PI - 2 * r; ang = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); pts.push([R * Math.cos(ang), R * Math.sin(ang)]); }
  const D = 2 * (i - r) + k * (Math.PI - 2 * r), dir = -D; // rotated clockwise from the +x incoming direction
  const last = pts.at(-1); pts.push([last[0] + 6 * Math.cos(dir), last[1] + 6 * Math.sin(dir)]);
  return { pts, D };
}
function minDev(n, k) { let m = 1e9, bm = 0; for (let b = 0.001; b < 1; b += 0.0005) { const i = Math.asin(b), r = Math.asin(b / n), D = 2 * (i - r) + k * (Math.PI - 2 * r); if (D < m) { m = D; bm = b; } } return [m, bm]; }
const bowAngle = (n, k) => { const d = minDev(n, k)[0] * 180 / Math.PI; return k === 1 ? 180 - d : d - 180; };

export default {
  id: 'rainbow-angle',
  intro: 'Sunlight enters a raindrop from the left, bends, bounces off the back and comes out. Rays of each colour bend by slightly different amounts. Near one exit angle the rays pile up: that concentration is the rainbow.',
  params: [
    { key: 'k', label: 'Internal reflections (1 primary, 2 secondary)', min: 1, max: 2, step: 1, value: 1, dp: 0 },
    { key: 'disp', label: 'Dispersion (colour spread)', min: 0, max: 3, step: 0.05, value: 1, unit: '×', dp: 2 },
    { key: 'n0', label: 'Refractive index shift', min: -0.03, max: 0.05, step: 0.001, value: 0, dp: 3 },
    { key: 'sweep', label: 'Ray sweep speed', min: 0, max: 1, step: 0.01, value: 0.3, dp: 2 },
  ],
  scenarios: [
    { name: 'Primary bow', values: { k: 1, disp: 1, n0: 0 }, desc: 'One reflection: red outside at about 42°, violet inside at about 40.6°.' },
    { name: 'Secondary bow', values: { k: 2, disp: 1, n0: 0 }, desc: 'Two reflections: a fainter bow near 51° with the colours reversed.' },
    { name: 'Exaggerated', values: { k: 1, disp: 3, n0: 0 }, desc: 'Triple the dispersion to see the colours separate clearly.' },
  ],
  metrics: [
    { key: 'red', label: 'Rainbow angle, red', unit: '°', dp: 2 },
    { key: 'vio', label: 'Rainbow angle, violet', unit: '°', dp: 2 },
    { key: 'w', label: 'Width of the bow', unit: '°', dp: 2 },
    { key: 'bmin', label: 'Rainbow ray impact parameter', dp: 3 },
    { key: 'order', label: 'Colour on the outside' },
    { key: 'dark', label: 'Alexander’s dark band', unit: '°', dp: 1 },
  ],
  chart: { key: 'red', label: 'Rainbow angle for red light' },
  camera: { pos: [0, 2, 16], target: [0, 0, 0] },
  fog: false,
  notes: [
    ['Descartes’ ray', 'For a ray entering at height b (drop radius 1), the angle of incidence is i = asin(b) and inside the drop r = asin(b/n). Each internal reflection turns it by π − 2r.'],
    ['Minimum deviation', 'Total deviation has a minimum at one value of b. Many rays leave close to that angle, so light is concentrated there; the bow sits at 180° minus that deviation.'],
    ['Colours', 'Water’s refractive index is slightly higher for violet (≈1.343) than red (≈1.331), so the angles differ by about 1.5°. The sky between the primary and secondary bows is darker.'],
  ],
  setup(ctx) {
    drop = ctx.mesh(new ctx.THREE.SphereGeometry(R, 48, 32), '#8fd3ff', { transparent: true, opacity: 0.12, depthWrite: false });
    for (const c of COLS) { const g = []; for (let i = 0; i < NR; i++) g.push(ctx.line([], c[2], ctx.scene, { opacity: 0.55 })); rays.push(g); }
    fan = ctx.line([], '#ffffff', ctx.scene, { segments: true, opacity: 0.5 });
    lbls = [ctx.label('Sunlight →', '#ffd166', 0.5), ctx.label('', '#ffffff', 0.5)]; lbls[0].position.set(-8, 5, 0);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, k = Math.round(P.k), sw = (Math.sin(ctx.t * P.sweep) + 1) / 2;
    const ns = COLS.map(c => 1.3360 + (c[1] - 1.3360) * P.disp + P.n0);
    COLS.forEach((c, ci) => rays[ci].forEach((l, j) => {
      const b = Math.min(0.995, ((j + 0.5) / NR) * 0.6 + sw * 0.4 * (j / NR) + 0.02);
      const t = trace(b, ns[ci], k); ctx.setLine(l, t.pts.map(([x, y]) => [x, y, (ci - 2.5) * 0.06]));
    }));
    const red = bowAngle(ns[0], k), vio = bowAngle(ns[5], k);
    const a = red * Math.PI / 180, dir = k === 1 ? Math.PI + a : Math.PI - a;
    ctx.setLine(fan, [[0, 0, 0], [9 * Math.cos(Math.PI - a), 9 * Math.sin(Math.PI - a) * (k === 1 ? -1 : 1), 0]]);
    ctx.setLabel(lbls[1], (k === 1 ? 'Primary ' : 'Secondary ') + red.toFixed(1) + '°'); lbls[1].position.set(-7, k === 1 ? -6 : 6, 0);
    const bm = minDev(ns[0], k)[1], p1 = bowAngle(ns[0], 1), p2 = bowAngle(ns[0], 2);
    return { red, vio, w: Math.abs(red - vio), bmin: bm, order: red > vio ? 'Red' : 'Violet', dark: Math.abs(p2 - p1) };
  },
};
