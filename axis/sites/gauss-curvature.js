// Gaussian curvature K = κ1 κ2 for three surfaces, coloured on the surface:
// sphere K = 1/R², torus K = cos v / (r (R + r cos v)), and the saddle
// z = (x² − y²)/(2a) with K = −1/(a² (1 + (x² + y²)/a²)²). A geodesic triangle
// on each shows angle sums: Σ = π + ∫K dA (Gauss–Bonnet).
let surfs = [], lbls = [], tri = [], st;

export default {
  id: 'gauss-curvature',
  intro: 'Three surfaces coloured by curvature: a sphere curves the same way in every direction (positive, warm), a saddle curves opposite ways (negative, cool), and a torus has both — positive on the outside, negative in the hole. Triangles drawn on them have angles that add to more or less than 180°.',
  params: [
    { key: 'R', label: 'Sphere radius', min: 0.6, max: 1.5, step: 0.01, value: 1, dp: 2 },
    { key: 'a', label: 'Saddle flatness a', min: 0.4, max: 2, step: 0.01, value: 0.9, dp: 2 },
    { key: 'ratio', label: 'Torus tube / ring radius', min: 0.15, max: 0.9, step: 0.01, value: 0.4, dp: 2 },
    { key: 'tri', label: 'Triangle size on the sphere (rad)', min: 0.1, max: 1.57, step: 0.01, value: 1.2, dp: 2 },
  ],
  scenarios: [
    { name: 'Compare', values: { R: 1, a: 0.9, ratio: 0.4, tri: 1.2 }, desc: 'Positive, negative and mixed curvature side by side.' },
    { name: 'Octant triangle', values: { tri: 1.5708 }, desc: 'A triangle covering an eighth of a sphere has three right angles: 270°.' },
    { name: 'Fat torus', values: { ratio: 0.85 }, desc: 'The inner rim of a fat torus is very negatively curved.' },
  ],
  metrics: [
    { key: 'Ks', label: 'Sphere K', unit: '1/m²', dp: 3 },
    { key: 'Kmin', label: 'Most negative K on the torus', unit: '1/m²', dp: 3 },
    { key: 'Kmax', label: 'Most positive K on the torus', unit: '1/m²', dp: 3 },
    { key: 'sum', label: 'Sphere triangle angle sum', unit: '°', dp: 1 },
    { key: 'excess', label: 'Angle excess = area × K', unit: '°', dp: 1 },
    { key: 'totK', label: 'Total curvature of the torus', dp: 3 },
  ],
  chart: { key: 'sum', label: 'Triangle angle sum' },
  camera: { pos: [0, 3.2, 7.5], target: [0, 0, 0] },
  sky: ['#141b2e', '#06080f'],
  notes: [
    ['Curvature', 'At each point a surface has a most-curved and a least-curved direction. K is the product of the two curvatures: positive if they bend the same way, negative if opposite.'],
    ['Theorema Egregium', 'Gauss proved K can be measured from inside the surface, by distances alone. That is why a flat map of the round Earth must distort.'],
    ['Gauss–Bonnet', 'For a triangle of geodesics, angle sum − 180° = ∫K over its area. Over a whole torus the curvatures cancel exactly: total 0.'],
  ],
  setup(ctx) {
    for (let i = 0; i < 3; i++) surfs.push(ctx.param(72, 48, null, ctx.scene, { roughness: 0.4 }));
    surfs[0].position.x = -3; surfs[2].position.x = 3; ['Sphere: K > 0', 'Saddle: K < 0', 'Torus: both'].forEach((t, i) => { const l = ctx.label(t, '#e9edf5', 0.24); l.position.set((i - 1) * 3, 1.9, 0); lbls.push(l); });
    for (let i = 0; i < 2; i++) tri.push(ctx.line([], '#ffffff'));
  },
  rebuild(ctx) {
    const P = ctx.P, col = K => ctx.ramp(Math.max(0, Math.min(1, 0.5 + K * 0.45)));
    ctx.setParam(surfs[0], (u, v) => { const th = u * 2 * Math.PI, ph = v * Math.PI; return [P.R * Math.sin(ph) * Math.cos(th), P.R * Math.cos(ph), P.R * Math.sin(ph) * Math.sin(th), col(1 / P.R ** 2)]; });
    ctx.setParam(surfs[1], (u, v) => { const x = (u - 0.5) * 2.4, y = (v - 0.5) * 2.4, K = -1 / (P.a ** 2 * (1 + (x * x + y * y) / P.a ** 2) ** 2); return [x, (x * x - y * y) / (2 * P.a), y, col(K * 1.5)]; });
    const Rt = 1, rt = P.ratio; ctx.setParam(surfs[2], (u, v) => { const a = u * 2 * Math.PI, b = v * 2 * Math.PI, K = Math.cos(b) / (rt * (Rt + rt * Math.cos(b))); return [(Rt + rt * Math.cos(b)) * Math.cos(a), rt * Math.sin(b), (Rt + rt * Math.cos(b)) * Math.sin(a), col(K * 0.6)]; });
    // geodesic triangle on the sphere: north pole and two equator points 'tri' apart (lune piece)
    const s = P.tri, arc = (p, q) => { const out = []; const om = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))); for (let i = 0; i <= 30; i++) { const t = i / 30, A = Math.sin((1 - t) * om) / Math.sin(om), B = Math.sin(t * om) / Math.sin(om); out.push([(A * p[0] + B * q[0]) * P.R * 1.01 - 3, (A * p[1] + B * q[1]) * P.R * 1.01, (A * p[2] + B * q[2]) * P.R * 1.01]); } return out; };
    const N = [0, 1, 0], E1 = [Math.cos(0.3), 0, Math.sin(0.3)], E2 = [Math.cos(0.3 + s), 0, Math.sin(0.3 + s)];
    ctx.setLine(tri[0], [...arc(N, E1), ...arc(E1, E2), ...arc(E2, N)]);
    st = { sum: 180 + s * 180 / Math.PI, Kmin: -1 / (rt * (Rt - rt)), Kmax: 1 / (rt * (Rt + rt)) };
  },
  update(ctx) {
    const P = ctx.P; surfs[1].rotation.y = surfs[2].rotation.y = ctx.t * 0.25;
    return { Ks: 1 / P.R ** 2, Kmin: st.Kmin, Kmax: st.Kmax, sum: st.sum, excess: st.sum - 180, totK: 0 };
  },
};
