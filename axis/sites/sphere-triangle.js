// A spherical triangle with vertices on a unit globe (scaled to Earth). Angles
// from the tangent vectors at each vertex; area by Girard's theorem:
// A = R² (α + β + γ − π). The autopilot grows the triangle from tiny (flat,
// ~180°) to an octant (270°).
const RE = 6371;
let globe, tri, fill, verts = [], lbl, st;

function sph(lat, lon) { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)]; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
function angleAt(A, B, C) { const t1 = nrm(cross(cross(A, B), A)), t2 = nrm(cross(cross(A, C), A)); return Math.acos(Math.max(-1, Math.min(1, dot(t1, t2)))); }
function slerp(p, q, t) { const om = Math.acos(Math.max(-1, Math.min(1, dot(p, q)))); if (om < 1e-6) return p; const a = Math.sin((1 - t) * om) / Math.sin(om), b = Math.sin(t * om) / Math.sin(om); return [a * p[0] + b * q[0], a * p[1] + b * q[1], a * p[2] + b * q[2]]; }

export default {
  id: 'sphere-triangle',
  intro: 'Draw a triangle on a globe using the shortest paths between three cities and its angles add up to more than 180°. The bigger the triangle, the bigger the excess — and the excess, measured in radians, is exactly its area divided by the radius squared.',
  params: [
    { key: 'size', label: 'Triangle size', min: 0.02, max: 1, step: 0.005, value: 0.5, dp: 3 },
    { key: 'auto', label: 'Autopilot grows the triangle (1)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
    { key: 'skew', label: 'Skew', min: -0.5, max: 0.5, step: 0.01, value: 0.1, dp: 2 },
  ],
  scenarios: [
    { name: 'Growing', values: { auto: 1 }, desc: 'From a tiny, nearly flat triangle to one covering an eighth of the Earth.' },
    { name: 'City block', values: { auto: 0, size: 0.02 }, desc: 'At small sizes the angles add to 180° to many decimal places.' },
    { name: 'Octant', values: { auto: 0, size: 1, skew: 0 }, desc: 'North Pole, 0° and 90° east on the equator: three right angles, 270°.' },
  ],
  metrics: [
    { key: 'sum', label: 'Angle sum', unit: '°', dp: 3 },
    { key: 'ex', label: 'Excess over 180°', unit: '°', dp: 3 },
    { key: 'area', label: 'Area (Girard)', unit: 'million km²', dp: 3 },
    { key: 'frac', label: 'Share of Earth’s surface', unit: '%', dp: 2 },
    { key: 'side', label: 'Longest side', unit: 'km', dp: 0 },
    { key: 'a1', label: 'Angle at the top vertex', unit: '°', dp: 2 },
  ],
  chart: { key: 'sum', label: 'Angle sum' },
  camera: { pos: [2.2, 2.6, 2.6], target: [0, 0.2, 0] },
  sky: ['#05070d', '#0b1430'],
  notes: [
    ['Great circles', 'The sides are arcs of great circles, the shortest routes on a sphere — the paths long-haul flights roughly follow.'],
    ['Girard’s theorem', 'Area = R² × (α + β + γ − π). Albert Girard published it in 1629; it is the simplest case of the Gauss–Bonnet theorem.'],
    ['Flat at small scale', 'A triangle the size of a football pitch has an excess of a billionth of a degree, which is why the ground looks flat.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; globe = ctx.mesh(new T.SphereGeometry(0.995, 64, 32), '#2f6bc2', { roughness: 0.6 });
    const grat = []; for (let lat = -60; lat <= 60; lat += 30) for (let lo = 0; lo < 360; lo += 5) grat.push(sph(lat, lo), sph(lat, lo + 5)); for (let lo = 0; lo < 360; lo += 30) for (let la = -90; la < 90; la += 5) grat.push(sph(la, lo), sph(la + 5, lo));
    ctx.line(grat, '#9fc4ef', ctx.scene, { segments: true, opacity: 0.25 }); tri = ctx.line([], '#ffd166'); fill = ctx.param(24, 24, null, ctx.scene, { opacity: 0.55 });
    for (let i = 0; i < 3; i++) verts.push(ctx.ball(0.025, '#ff5a6e')); lbl = ctx.label('', '#ffffff', 0.15); lbl.position.set(0, 1.35, 0);
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P, s = P.auto ? 0.03 + 0.97 * (0.5 - 0.5 * Math.cos(ctx.t * 0.35)) : P.size;
    const top = 90 - 90 * s, B = sph(top, 20), C = sph(top, 20 + 90 * s);
    const A2 = sph(Math.min(90, top + 90 * s), 20 + 45 * s + 40 * P.skew * s); const V = [A2, B, C];
    const edge = (p, q) => [...Array(41)].map((_, i) => slerp(p, q, i / 40).map(x => x * 1.003)); ctx.setLine(tri, [...edge(V[0], V[1]), ...edge(V[1], V[2]), ...edge(V[2], V[0])]);
    ctx.setParam(fill, (u, v) => { const p = slerp(slerp(V[0], V[1], u), slerp(V[0], V[2], u), v), q = nrm(p).map(x => x * 1.002); return [...q, 0.75]; });
    V.forEach((p, i) => verts[i].position.set(...p));
    const al = angleAt(V[0], V[1], V[2]), be = angleAt(V[1], V[2], V[0]), ga = angleAt(V[2], V[0], V[1]), E = al + be + ga - Math.PI, sum = (al + be + ga) * 180 / Math.PI;
    ctx.setLabel(lbl, `angles add to ${sum.toFixed(1)}°`);
    const side = Math.max(Math.acos(dot(V[0], V[1])), Math.acos(dot(V[1], V[2])), Math.acos(dot(V[2], V[0]))) * RE;
    return { sum, ex: sum - 180, area: E * RE * RE / 1e6, frac: E / (4 * Math.PI) * 100, side, a1: al * 180 / Math.PI };
  },
};
