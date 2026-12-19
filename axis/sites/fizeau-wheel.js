// Fizeau (1849): light passes a gap of a spinning 720-tooth wheel, travels
// 8,633 m to a mirror and back. At the speed where the return trip takes the
// time for the wheel to turn half a tooth spacing, a tooth blocks the light:
// first eclipse at f = c / (4 N d) rev/s. Fizeau saw it near 12.6 rev/s,
// giving c ≈ 3.13×10^8 m/s.
const C = 2.998e8;
let wheel, beamOut, beamBack, mirror, lbl, eye, st;

export default {
  id: 'fizeau-wheel',
  intro: 'The 1849 experiment that first measured light speed on Earth. A beam passes through a gap in a spinning toothed wheel, bounces off a mirror over 8 km away and comes back. Spin the wheel just fast enough and a tooth moves into the way: the light vanishes.',
  params: [
    { key: 'rps', label: 'Wheel speed (revolutions per second)', min: 0, max: 40, step: 0.05, value: 12.6, dp: 2 },
    { key: 'teeth', label: 'Number of teeth', min: 100, max: 1000, step: 10, value: 720, dp: 0 },
    { key: 'd', label: 'Distance to the mirror (m)', min: 1000, max: 20000, step: 1, value: 8633, dp: 0 },
  ],
  scenarios: [
    { name: 'First eclipse', values: { rps: 12.6, teeth: 720, d: 8633 }, desc: 'Fizeau’s own setup: the light first disappears near 12.6 turns per second.' },
    { name: 'Bright again', values: { rps: 25.2, teeth: 720, d: 8633 }, desc: 'Twice as fast, the next gap lines up and the light returns.' },
    { name: 'Slow wheel', values: { rps: 3, teeth: 720, d: 8633 }, desc: 'Too slow: the same gap is still open when the light comes back.' },
  ],
  metrics: [
    { key: 'bright', label: 'Returning light seen', unit: '%', dp: 0 },
    { key: 'f1', label: 'First eclipse at', unit: 'rev/s', dp: 2 },
    { key: 'c', label: 'Light speed from this eclipse', unit: '×10⁸ m/s', dp: 3 },
    { key: 'trip', label: 'Round trip time', unit: 'µs', dp: 2 },
    { key: 'shift', label: 'Wheel turn during the trip', unit: 'tooth spacings', dp: 2 },
    { key: 'err', label: 'Fizeau’s 1849 error vs today', unit: '%', dp: 1 },
  ],
  chart: { key: 'bright', label: 'Returning light' },
  camera: { pos: [-3, 2.5, 6], target: [0, 0.5, 0] },
  sky: ['#0d1220', '#05070d'],
  notes: [
    ['The trick', 'Light makes a 17 km round trip in about 58 µs. A wheel with 720 teeth turning 12.6 times a second moves half a tooth spacing in that time, so the returning light hits a tooth.'],
    ['The formula', 'c = 4 · N · d · f, where N is the number of teeth, d the distance and f the eclipse speed in turns per second.'],
    ['How close?', 'Fizeau got about 313,000 km/s, about 4.5% high. Foucault’s rotating mirror soon did better, and today the metre is defined from c = 299,792,458 m/s.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; wheel = ctx.group(); wheel.position.set(0, 0.6, 0);
    ctx.mesh(new T.CylinderGeometry(1, 1, 0.04, 64), '#8d97ab', { metalness: 0.6 }, wheel).rotation.x = Math.PI / 2;
    this._teeth = ctx.inst(new T.BoxGeometry(0.05, 0.16, 0.04), 120, '#c9ced9', wheel);
    for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2, q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -a); ctx.setInst(this._teeth, i, Math.sin(a) * 1.08, Math.cos(a) * 1.08, 0, 1, 1, 1, null, q); }
    beamOut = ctx.line([], '#ffd166'); beamBack = ctx.line([], '#ffd166', ctx.scene, { opacity: 0.8 });
    mirror = ctx.box(0.05, 0.6, 0.6, '#9fd0ff'); mirror.position.set(0, 1.68, -12);
    const lamp = ctx.ball(0.12, '#ffd166', ctx.scene, { emissive: '#ffd166' }); lamp.position.set(-2, 1.68, 0.6);
    const split = ctx.box(0.02, 0.3, 0.3, '#9fd0ff'); split.position.set(0, 1.68, 0.6); split.rotation.y = Math.PI / 4; split.material.transparent = true; split.material.opacity = 0.5;
    eye = ctx.ball(0.14, '#ffffff'); eye.position.set(0, 1.68, 2); lbl = ctx.label('', '#ffffff', 0.3); lbl.position.set(0, 2.6, 0);
    const far = ctx.label('mirror 8.6 km away (not to scale)', '#8d97ab', 0.22); far.position.set(0, 2.3, -12);
    for (let i = 0; i < 6; i++) { const t = ctx.tree(); t.position.set((i % 2 ? 4.5 : -4.5), 0, -3 - i * 2); }
  },
  rebuild(ctx) {
    const P = ctx.P, trip = 2 * P.d / C, shift = P.rps * trip * P.teeth; // tooth spacings turned during the trip
    const phase = shift % 1; const bright = Math.max(0, Math.abs(Math.cos(Math.PI * phase))); // 1 at whole spacings, 0 at halves (gap = tooth width)
    st = { trip, shift, bright };
  },
  update(ctx) {
    const P = ctx.P; wheel.rotation.z = -ctx.t * Math.min(P.rps, 3) * 0.6;
    ctx.setLine(beamOut, [[-2, 1.68, 0.6], [0, 1.68, 0.6], [0, 1.68, -12]]);
    ctx.setLine(beamBack, st.bright > 0.05 ? [[0.03, 1.68, -12], [0.03, 1.68, 2]] : [[0.03, 1.68, -12], [0.03, 1.68, 0.1]]);
    beamBack.material.opacity = 0.15 + 0.85 * st.bright; eye.material.emissive?.set(st.bright > 0.5 ? '#ffd166' : '#000000');
    ctx.setLabel(lbl, st.bright < 0.1 ? 'Eclipse: the light is blocked' : st.bright > 0.9 ? 'Light returns through a gap' : 'Partly blocked');
    const f1 = C / (4 * P.teeth * P.d);
    return { bright: st.bright * 100, f1, c: 4 * P.teeth * P.d * P.rps / 1e8, trip: st.trip * 1e6, shift: st.shift, err: (3.13e8 / C - 1) * 100 };
  },
};
