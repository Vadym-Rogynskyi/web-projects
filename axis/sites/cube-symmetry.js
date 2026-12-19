// The rotation group of the cube (isomorphic to S4, order 24): the identity,
// 9 face rotations (90°, 180°, 270° about 3 axes), 8 vertex rotations (120°,
// 240° about 4 body diagonals) and 6 edge rotations (180° about 6 axes).
// The autopilot plays each rotation from the start pose; coloured faces and
// a marked corner show where things go. The four body diagonals are
// numbered: each rotation permutes them, which is the link to S4.
let cube, axisLine, lbl, LIST, diag, st;

function q(ax, ang) { const l = Math.hypot(...ax); return [ax[0] / l, ax[1] / l, ax[2] / l, ang]; }

export default {
  id: 'cube-symmetry',
  intro: 'A cube can be turned 24 different ways and still look the same. The autopilot performs each one in turn, from a gentle quarter turn about a face to a twist about a corner. The four long diagonals swap places in every possible way — the cube’s rotations are the 24 shuffles of four objects.',
  params: [
    { key: 'speed', label: 'Seconds per rotation', min: 1, max: 6, step: 0.25, value: 2.5, dp: 2 },
    { key: 'pick', label: 'Show only one rotation (−1 = all, 0–23)', min: -1, max: 23, step: 1, value: -1, dp: 0 },
  ],
  scenarios: [
    { name: 'All 24', values: { pick: -1, speed: 2.5 }, desc: 'Every rotation in order: identity, face, corner and edge turns.' },
    { name: 'Corner twist', values: { pick: 10 }, desc: 'A 120° turn about a body diagonal cycles three faces.' },
    { name: 'Edge flip', values: { pick: 18 }, desc: 'A 180° turn about the line joining two opposite edge midpoints.' },
  ],
  metrics: [
    { key: 'k', label: 'Rotation number', dp: 0 },
    { key: 'kind', label: 'Kind' },
    { key: 'deg', label: 'Angle', unit: '°', dp: 0 },
    { key: 'perm', label: 'Diagonals go to' },
    { key: 'order', label: 'Order of this rotation', dp: 0 },
    { key: 'G', label: 'Size of the group', dp: 0 },
  ],
  chart: { key: 'deg', label: 'Rotation angle' },
  camera: { pos: [3, 2.4, 3.6], target: [0, 0, 0] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Counting', 'Any face can be put on top (6 ways) and then turned 4 ways: 6 × 4 = 24 rotations. Mirror images would double it to 48.'],
    ['Classes', '1 identity, 6 quarter turns and 3 half turns about face axes, 8 third turns about corners, 6 half turns about edges: 1 + 9 + 8 + 6 = 24.'],
    ['S4', 'Each rotation shuffles the 4 long diagonals, and every one of the 4! = 24 shuffles happens exactly once. So the rotation group of the cube is the symmetric group S4.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; cube = ctx.group(); const cols = ['#d84a4a', '#ff8a3d', '#ffffff', '#ffd166', '#3a6bd1', '#2ac08a'];
    const geo = new T.BoxGeometry(1.6, 1.6, 1.6); cube.add(new T.Mesh(geo, cols.map(c => ctx.mat(c, { roughness: 0.4 }))));
    const mark = ctx.ball(0.12, '#111827', cube); mark.position.set(0.8, 0.8, 0.8);
    diag = [[1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]]; diag.forEach((d, i) => { ctx.line([[-d[0] * 1.1, -d[1] * 1.1, -d[2] * 1.1], [d[0] * 1.1, d[1] * 1.1, d[2] * 1.1]], ['#ff5a6e', '#5ab0ff', '#7cf0c5', '#ffd166'][i], cube); const l = ctx.label(String(i + 1), '#ffffff', 0.25, cube); l.position.set(d[0] * 1.2, d[1] * 1.2, d[2] * 1.2); });
    axisLine = ctx.line([], '#e9edf5'); lbl = ctx.label('', '#ffffff', 0.25); lbl.position.set(0, 2.1, 0);
    LIST = [['Identity', q([0, 0, 1], 0)]];
    for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const k of [1, 2, 3]) LIST.push([k === 2 ? 'Face half turn' : 'Face quarter turn', q(ax, k * Math.PI / 2)]);
    for (const ax of diag) for (const k of [1, 2]) LIST.push(['Corner third turn', q(ax, k * 2 * Math.PI / 3)]);
    for (const ax of [[1, 1, 0], [1, -1, 0], [1, 0, 1], [1, 0, -1], [0, 1, 1], [0, 1, -1]]) LIST.push(['Edge half turn', q(ax, Math.PI)]);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, T = ctx.THREE, f = ctx.t / P.speed, k = P.pick >= 0 ? P.pick : Math.floor(f) % 24, ph = P.pick >= 0 ? (f % 1) : f % 1, e = Math.min(1, ph * 1.4), s = e * e * (3 - 2 * e);
    const [kind, [x, y, z, ang]] = LIST[k]; cube.quaternion.setFromAxisAngle(new T.Vector3(x, y, z), ang * s); ctx.setLine(axisLine, ang ? [[-x * 1.8, -y * 1.8, -z * 1.8], [x * 1.8, y * 1.8, z * 1.8]] : []);
    const Q = new T.Quaternion().setFromAxisAngle(new T.Vector3(x, y, z), ang), perm = diag.map(d => { const v = new T.Vector3(...d).applyQuaternion(Q); return 1 + diag.findIndex(w => Math.abs(Math.abs(v.x * w[0] + v.y * w[1] + v.z * w[2]) - 3) < 1e-6); });
    const deg = Math.round(ang * 180 / Math.PI), order = ang ? Math.round(360 / (deg % 360 === 0 ? 360 : Math.min(deg, 360 - deg)) ) : 1;
    ctx.setLabel(lbl, `${k + 1}/24 · ${kind} ${deg}°`);
    return { k: k + 1, kind, deg, perm: perm.join(' '), order: deg === 180 ? 2 : deg === 120 || deg === 240 ? 3 : deg === 90 || deg === 270 ? 4 : order, G: 24 };
  },
};
