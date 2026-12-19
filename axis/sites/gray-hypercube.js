// The n-cube graph: 2ⁿ vertices (binary strings), edges between strings that
// differ in one bit. Drawn by giving each of the n coordinate directions its
// own 3D vector. A reflected Gray code visits every vertex changing one bit at
// a time: a Hamiltonian cycle on the cube, walked by a glowing token.
let edges, nodes, path, token, lbl, st;

export default {
  id: 'gray-hypercube',
  intro: 'Cubes in 3, 4, 5 and 6 dimensions drawn as networks: each corner is a string of 0s and 1s, and corners are joined when their strings differ in one place. The glowing token walks a Gray code, the order that changes only one bit at each step, visiting every corner once and coming home.',
  params: [
    { key: 'n', label: 'Dimensions', min: 2, max: 7, step: 1, value: 4, dp: 0 },
    { key: 'speed', label: 'Steps per second', min: 0.5, max: 8, step: 0.5, value: 2, dp: 1 },
    { key: 'spread', label: 'Spread of the direction vectors', min: 0.3, max: 1.5, step: 0.05, value: 1, dp: 2 },
  ],
  scenarios: [
    { name: 'Tesseract', values: { n: 4 }, desc: 'The 4-cube: 16 corners, 32 edges.' },
    { name: 'Penteract', values: { n: 5 }, desc: '5 dimensions: 32 corners, 80 edges.' },
    { name: 'Plain cube', values: { n: 3 }, desc: 'The ordinary cube and its 8-step Gray code: 000, 001, 011, 010, 110, 111, 101, 100.' },
  ],
  metrics: [
    { key: 'V', label: 'Corners (vertices)', dp: 0 },
    { key: 'E', label: 'Edges', dp: 0 },
    { key: 'F', label: 'Square faces', dp: 0 },
    { key: 'code', label: 'Current Gray code' },
    { key: 'bit', label: 'Bit that just flipped', dp: 0 },
    { key: 'step', label: 'Step', dp: 0 },
  ],
  chart: { key: 'bit', label: 'Bit flipped' },
  camera: { pos: [0, 1.5, 7], target: [0, 0, 0] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Counting', 'An n-cube has 2ⁿ corners and n·2ⁿ⁻¹ edges; each corner touches n edges. The tesseract has 16 corners, 32 edges and 24 square faces.'],
    ['Gray code', 'Frank Gray patented the reflected binary code in 1953. List the code for n − 1 bits, then the same list reversed with a 1 in front: every step changes one bit.'],
    ['Uses', 'Rotary encoders use Gray codes so a sensor between two positions is never off by more than one step, and Karnaugh maps use them to simplify logic.'],
  ],
  setup(ctx) { edges = ctx.line([], '#5ab0ff', ctx.scene, { segments: true, opacity: 0.55 }); nodes = ctx.points(128, 0.12); path = ctx.line([], '#ffd166'); token = ctx.ball(0.1, '#ff5a6e', ctx.scene, { emissive: '#ff5a6e' }); lbl = ctx.label('', '#ffffff', 0.3); lbl.position.set(0, 2.6, 0); },
  rebuild(ctx) {
    const P = ctx.P, n = P.n, dirs = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, e = (k % 2 ? 0.6 : -0.6) * P.spread; dirs.push([Math.cos(a) * P.spread * (1 + 0.15 * k), e + 0.3 * Math.sin(2 * a), Math.sin(a) * P.spread * (1 + 0.15 * k)]); }
    const pos = i => { const p = [0, 0, 0]; for (let k = 0; k < n; k++) { const b = (i >> k) & 1 ? 0.5 : -0.5; p[0] += b * dirs[k][0]; p[1] += b * dirs[k][1]; p[2] += b * dirs[k][2]; } return p; };
    const V = 1 << n, seg = []; for (let i = 0; i < V; i++) for (let k = 0; k < n; k++) { const j = i ^ (1 << k); if (j > i) seg.push(pos(i), pos(j)); }
    ctx.setLine(edges, seg); for (let i = 0; i < 128; i++) { const p = i < V ? pos(i) : [0, -99, 0]; ctx.setPoint(nodes, i, ...p, '#e9edf5'); }
    const gray = [...Array(V).keys()].map(i => i ^ (i >> 1)); st = { pos, gray, V, n };
  },
  update(ctx) {
    const P = ctx.P, f = ctx.t * P.speed, k = Math.floor(f) % st.V, fr = f % 1, a = st.gray[k], b = st.gray[(k + 1) % st.V], pa = st.pos(a), pb = st.pos(b);
    token.position.set(pa[0] + (pb[0] - pa[0]) * fr, pa[1] + (pb[1] - pa[1]) * fr, pa[2] + (pb[2] - pa[2]) * fr);
    ctx.setLine(path, st.gray.slice(0, k + 1).map(st.pos).concat([token.position.toArray()]));
    const bin = a.toString(2).padStart(st.n, '0'), prev = st.gray[(k - 1 + st.V) % st.V], bit = Math.log2(a ^ prev) + 1; ctx.setLabel(lbl, bin);
    return { V: st.V, E: st.n * st.V / 2, F: st.n * (st.n - 1) / 2 * (st.V / 4), code: bin, bit, step: k };
  },
};
