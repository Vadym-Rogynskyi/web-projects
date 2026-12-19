// A Pratt truss bridge (N panels, simply supported) solved exactly by the
// stiffness method for pin-jointed bars (all bars the same EA). A truck's
// axle loads move across the bottom joints; each bar is coloured by force:
// blue = compression (push), red = tension (pull).
let bars, joints, truck, lbl, geo, st;

function buildTruss(N, Lp, H) {
  const J = [], B = [];
  for (let i = 0; i <= N; i++) J.push([i * Lp, 0]); // bottom 0..N
  for (let i = 1; i < N; i++) J.push([i * Lp, H]); // top N+1 .. 2N-1
  const top = i => N + i; // top joint above bottom i (1..N-1)
  for (let i = 0; i < N; i++) B.push([i, i + 1]); // bottom chord
  for (let i = 1; i < N - 1; i++) B.push([top(i), top(i + 1)]); // top chord
  B.push([0, top(1)], [N, top(N - 1)]); // end posts
  for (let i = 1; i < N; i++) B.push([i, top(i)]); // verticals
  const h = N / 2; for (let i = 1; i < N - 1; i++) { if (i < h) B.push([top(i), i + 1]); else B.push([top(i + 1), i]); } // Pratt diagonals slope toward the middle
  return { J, B };
}
function solve(J, B, loads) {
  const n = J.length * 2, K = Array.from({ length: n }, () => new Float64Array(n)), F = new Float64Array(n);
  for (const [a, b] of B) { const dx = J[b][0] - J[a][0], dy = J[b][1] - J[a][1], L = Math.hypot(dx, dy), c = dx / L, s = dy / L, k = 1 / L, m = [[c * c, c * s], [c * s, s * s]];
    for (const [p, q, sg] of [[a, a, 1], [b, b, 1], [a, b, -1], [b, a, -1]]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) K[2 * p + i][2 * q + j] += sg * k * m[i][j]; }
  for (const [j, fy] of loads) F[2 * j + 1] -= fy;
  const N = (J.filter(p => p[1] === 0).length) - 1, fixed = new Set([0, 1, 2 * N + 1]);
  const free = [...Array(n).keys()].filter(i => !fixed.has(i)), m = free.length, A = free.map(i => free.map(j => K[i][j])), bb = free.map(i => F[i]);
  for (let i = 0; i < m; i++) { let p = i; for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [bb[i], bb[p]] = [bb[p], bb[i]];
    for (let r = i + 1; r < m; r++) { const f = A[r][i] / A[i][i]; if (!f) continue; for (let c = i; c < m; c++) A[r][c] -= f * A[i][c]; bb[r] -= f * bb[i]; } }
  const x = new Float64Array(m); for (let i = m - 1; i >= 0; i--) { let s = bb[i]; for (let c = i + 1; c < m; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
  const U = new Float64Array(n); free.forEach((i, k) => U[i] = x[k]);
  return B.map(([a, b]) => { const dx = J[b][0] - J[a][0], dy = J[b][1] - J[a][1], L = Math.hypot(dx, dy); return ((U[2 * b] - U[2 * a]) * dx + (U[2 * b + 1] - U[2 * a + 1]) * dy) / L / L; }); // + tension
}

export default {
  id: 'truss-forces',
  intro: 'A Pratt truss bridge, solved joint by joint as a truck drives across. Red bars are being pulled (tension), blue bars are being squeezed (compression). The top chord always pushes, the bottom chord always pulls, and the diagonals change as the truck passes.',
  params: [
    { key: 'N', label: 'Panels', min: 4, max: 12, step: 2, value: 8, dp: 0 },
    { key: 'span', label: 'Span (m)', min: 20, max: 80, step: 1, value: 40, dp: 0 },
    { key: 'H', label: 'Truss depth (m)', min: 3, max: 12, step: 0.25, value: 6, dp: 2 },
    { key: 'W', label: 'Truck weight (tonnes)', min: 5, max: 60, step: 1, value: 36, dp: 0 },
  ],
  scenarios: [
    { name: 'Highway truss', values: { N: 8, span: 40, H: 6, W: 36 }, desc: 'A 36-tonne truck on a 40 m Pratt truss.' },
    { name: 'Shallow truss', values: { N: 8, span: 40, H: 3, W: 36 }, desc: 'Half the depth roughly doubles the chord forces.' },
    { name: 'Long span', values: { N: 12, span: 72, H: 9, W: 36 }, desc: 'More panels and a deeper truss for a longer crossing.' },
  ],
  metrics: [
    { key: 'Tmax', label: 'Largest tension now', unit: 'kN', dp: 0 },
    { key: 'Cmax', label: 'Largest compression now', unit: 'kN', dp: 0 },
    { key: 'mid', label: 'Bottom chord at mid-span', unit: 'kN', dp: 0 },
    { key: 'Rl', label: 'Left support reaction', unit: 'kN', dp: 0 },
    { key: 'x', label: 'Truck position', unit: 'm', dp: 1 },
    { key: 'nb', label: 'Bars', dp: 0 },
  ],
  chart: { key: 'mid', label: 'Mid-span bottom chord force' },
  camera: { pos: [20, 10, 42], target: [20, 3, 0] },
  sky: ['#6fa3d6', '#d5e6f3'],
  fog: false,
  notes: [
    ['Pin-jointed', 'Each bar carries only a pull or a push along its length. The forces come from requiring every joint to be in balance.'],
    ['Chords', 'Like a beam, the truss bends: the top chord is squeezed and the bottom chord stretched. Chord force ≈ bending moment ÷ depth, so deeper trusses have smaller chord forces.'],
    ['Pratt pattern', 'Thomas and Caleb Pratt’s 1844 design slopes the diagonals so they carry tension under typical loads, leaving the shorter verticals in compression.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; bars = ctx.group(); joints = ctx.points(40, 0.35); truck = ctx.car('#d84a4a'); truck.scale.set(2.6, 2.6, 2.4); lbl = ctx.label('', '#1b2433', 1);
    const w = ctx.mesh(new T.PlaneGeometry(200, 60), '#2f6bc2'); w.rotation.x = -Math.PI / 2; w.position.y = -8;
    for (const x of [-4, 0]) { const a = ctx.box(4, 10, 8, '#8a8f99'); a.position.set(x - 2, -5, 0); this['ab' + x] = a; }
  },
  rebuild(ctx) {
    const P = ctx.P, Lp = P.span / P.N; geo = buildTruss(P.N, Lp, P.H); ctx.clear(bars);
    st = { meshes: geo.B.map(() => { const m = ctx.mesh(new ctx.THREE.CylinderGeometry(0.18, 0.18, 1, 8), '#8d97ab', {}, bars); return m; }) };
    geo.B.forEach(([a, b], k) => { const A = geo.J[a], Bp = geo.J[b], m = st.meshes[k], dx = Bp[0] - A[0], dy = Bp[1] - A[1]; m.scale.y = Math.hypot(dx, dy); m.position.set((A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, 0); m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; });
    this['ab0'].position.x = P.span + 2;
  },
  update(ctx) {
    const P = ctx.P, Lp = P.span / P.N, x = ((ctx.t * 3) % (P.span + 8)) - 3, W = P.W * 9.81; // kN
    const axles = [[x - 2, W * 0.25], [x + 3, W * 0.75]], loads = [];
    for (const [ax, w] of axles) { if (ax < 0 || ax > P.span) continue; const i = Math.min(P.N - 1, Math.floor(ax / Lp)), f = (ax - i * Lp) / Lp; loads.push([i, w * (1 - f)], [i + 1, w * f]); }
    const Fb = solve(geo.J, geo.B, loads), mx = Math.max(1, ...Fb.map(Math.abs));
    Fb.forEach((f, k) => { const m = st.meshes[k], t = Math.min(1, Math.abs(f) / (W * 1.2)); m.material.color.setRGB(f > 0 ? 0.55 + 0.45 * t : 0.55 - 0.4 * t, 0.58 - 0.35 * t, f > 0 ? 0.6 - 0.45 * t : 0.6 + 0.4 * t); m.scale.x = m.scale.z = 1 + 1.2 * t; });
    geo.J.forEach((p, i) => ctx.setPoint(joints, i, p[0], p[1], 0, '#e9edf5')); for (let i = geo.J.length; i < 40; i++) ctx.setPoint(joints, i, 0, -99, 0, '#000');
    truck.position.set(x, 0.1, 0); truck.rotation.y = 0; ctx.setLabel(lbl, `${P.W} t truck`); lbl.position.set(x, 4.5, 0);
    const midBar = Math.floor(P.N / 2) - 1, Rl = axles.reduce((s, [ax, w]) => s + (ax >= 0 && ax <= P.span ? w * (1 - ax / P.span) : 0), 0);
    return { Tmax: Math.max(0, ...Fb), Cmax: -Math.min(0, ...Fb), mid: Fb[midBar], Rl, x: Math.max(0, Math.min(P.span, x)), nb: geo.B.length };
  },
};
