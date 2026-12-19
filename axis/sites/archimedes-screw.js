// Archimedes screw: a helix of pitch S, radius R, inclined at angle θ.
// Each turn traps one "bucket" of water; buckets advance one pitch per
// revolution. Flow ≈ n · V_bucket. Bucket volume is computed by sampling the
// cross-section: water fills below the level where it would spill over the
// next flight. Too steep (θ above the helix angle) and nothing is held.
let screw, shaft, trough, water, lbl, st, buckets;

function bucketVolume(P) {
  // fraction of one pitch-length annulus that holds water, sampled on a grid
  const th = P.tilt * Math.PI / 180, R = P.R, S = P.S, r0 = R * 0.4, n = 40; let held = 0, tot = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const r = r0 + (R - r0) * (i + 0.5) / n, a = 2 * Math.PI * (j + 0.5) / n; tot += r;
    // height of this point vs the spill point of the bucket it is in: along the axis the flight is at s = S·a/2π
    const s = S * a / (2 * Math.PI), z = s * Math.sin(th) - r * Math.cos(a) * Math.cos(th), spill = S * Math.sin(th) - R * Math.cos(th) * 1; if (z < Math.min(spill, R * Math.cos(th) * 0.9)) held += r; }
  return Math.max(0, held / tot) * Math.PI * (R * R - r0 * r0) * S;
}

export default {
  id: 'archimedes-screw',
  intro: 'A turning spiral inside a tilted trough lifts water uphill, one trapped pocket per turn. It is over 2,000 years old and still pumps water and drains polders. Tilt it too steeply and the pockets spill back over each flight.',
  params: [
    { key: 'R', label: 'Screw radius (m)', min: 0.2, max: 2, step: 0.05, value: 1, dp: 2 },
    { key: 'S', label: 'Pitch (m per turn)', min: 0.5, max: 4, step: 0.05, value: 2, dp: 2 },
    { key: 'tilt', label: 'Tilt angle', min: 10, max: 50, step: 0.5, value: 30, unit: '°', dp: 1 },
    { key: 'rpm', label: 'Turning speed (rpm)', min: 5, max: 80, step: 1, value: 30, dp: 0 },
    { key: 'L', label: 'Screw length (m)', min: 3, max: 20, step: 0.5, value: 10, dp: 1 },
  ],
  scenarios: [
    { name: 'Polder pump', values: { R: 1, S: 2, tilt: 30, rpm: 30 }, desc: 'A Dutch-style 2 m screw at 30° lifting water out of low fields.' },
    { name: 'Too steep', values: { tilt: 45 }, desc: 'At 45° much of each pocket spills back.' },
    { name: 'Small garden', values: { R: 0.25, S: 0.5, tilt: 25, rpm: 60, L: 3 }, desc: 'A hand-sized screw lifts a few litres per minute.' },
  ],
  metrics: [
    { key: 'Q', label: 'Flow', unit: 'L/s', dp: 1 },
    { key: 'lift', label: 'Height lifted', unit: 'm', dp: 2 },
    { key: 'P', label: 'Water power', unit: 'kW', dp: 2 },
    { key: 'fill', label: 'Bucket fill', unit: '%', dp: 0 },
    { key: 'buck', label: 'Buckets on the screw', dp: 0 },
    { key: 'tip', label: 'Rim speed', unit: 'm/s', dp: 2 },
  ],
  chart: { key: 'Q', label: 'Flow' },
  camera: { pos: [6, 9, 16], target: [0, 3, 0] },
  sky: ['#7fb2df', '#d9e8f3'],
  fog: false,
  notes: [
    ['Buckets', 'Between two flights of the helix, gravity traps a pocket of water at the low side of the trough. Turning the screw moves each pocket up by one pitch per revolution.'],
    ['Angle', 'Practical screws run at 22–40°. Steeper screws lift water higher for their length but hold less per turn.'],
    ['Fish-friendly', 'Because pockets move slowly with open tops, modern versions are used as hydro turbines that fish can pass through.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; screw = ctx.group(); const g = ctx.mesh(new T.PlaneGeometry(60, 40), '#5c8f4e'); g.rotation.x = -Math.PI / 2;
    const low = ctx.mesh(new T.PlaneGeometry(14, 14), '#2f6bc2'); low.rotation.x = -Math.PI / 2; low.position.set(-8, 0.02, 0); this._hi = ctx.mesh(new T.PlaneGeometry(14, 10), '#2f6bc2'); this._hi.rotation.x = -Math.PI / 2;
    buckets = ctx.points(400, 0.25); lbl = ctx.label('', '#1b2433', 0.8);
  },
  rebuild(ctx) {
    const P = ctx.P, T = ctx.THREE, th = P.tilt * Math.PI / 180; ctx.clear(screw);
    const turns = P.L / P.S, n = Math.ceil(turns * 64), pos = [], idx = []; // helicoid strip
    for (let i = 0; i <= n; i++) { const a = i / 64 * 2 * Math.PI, s = i / n * P.L; for (const r of [P.R * 0.4, P.R]) pos.push(s, r * Math.cos(a), r * Math.sin(a)); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const blade = new T.Mesh(geo, ctx.mat('#c9773d', { side: T.DoubleSide, metalness: 0.5 })); screw.add(blade);
    const sh = ctx.mesh(new T.CylinderGeometry(P.R * 0.4, P.R * 0.4, P.L, 24), '#6b7280', { metalness: 0.5 }, screw); sh.rotation.z = Math.PI / 2; sh.position.x = P.L / 2;
    const tr = ctx.mesh(new T.CylinderGeometry(P.R * 1.05, P.R * 1.05, P.L, 32, 1, true, Math.PI / 2, Math.PI), '#8d97ab', { side: T.DoubleSide, transparent: true, opacity: 0.35 }); tr.rotation.z = Math.PI / 2; tr.position.set(P.L / 2, 0, 0); this._tr = tr;
    screw.position.set(-6, P.R * Math.cos(th) * 0.2, 0); screw.rotation.z = th; screw.add(tr);
    this._hi.position.set(-6 + P.L * Math.cos(th) + 7, P.L * Math.sin(th), 0);
    const Vb = bucketVolume(P), Vmax = Math.PI * (P.R ** 2 - (0.4 * P.R) ** 2) * P.S; st = { Vb, fill: Vb / Vmax, blade };
  },
  update(ctx) {
    const P = ctx.P, th = P.tilt * Math.PI / 180, w = P.rpm / 60 * 2 * Math.PI, ang = ctx.t * w * 0.25;
    st.blade.rotation.x = -ang; screw.children[1].rotation.x = 0;
    let k = 0; const nb = Math.floor(P.L / P.S);
    for (let b = 0; b < nb && k < 400; b++) { const s0 = ((ang / (2 * Math.PI)) % 1 + b) * P.S; for (let j = 0; j < 30 && k < 400; j++, k++) { const s = s0 + (j / 30 - 0.5) * P.S * 0.5 * st.fill, r = P.R * (0.5 + 0.45 * ((j * 7) % 10) / 10), a = Math.PI + (j % 5 - 2) * 0.25 * st.fill; const lx = s, ly = r * Math.cos(a) * 0.9, lz = r * Math.sin(a); ctx.setPoint(buckets, k, -6 + lx * Math.cos(th) - ly * Math.sin(th), P.R * Math.cos(th) * 0.2 + lx * Math.sin(th) + ly * Math.cos(th), lz, st.fill > 0.02 && s < P.L ? '#5ab0ff' : '#000'); } }
    for (; k < 400; k++) ctx.setPoint(buckets, k, 0, -50, 0, '#000');
    const Q = st.Vb * P.rpm / 60, lift = P.L * Math.sin(th);
    ctx.setLabel(lbl, `${(Q * 1000).toFixed(0)} L/s up ${lift.toFixed(1)} m`); lbl.position.set(0, lift + 3, 0);
    return { Q: Q * 1000, lift, P: 1000 * 9.81 * Q * lift / 1000, fill: st.fill * 100, buck: nb, tip: w * P.R };
  },
};
