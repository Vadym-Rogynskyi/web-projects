// Euler–Bernoulli beam with a point load that travels along it.
// Simply supported: δ(x) = P·b·x(L² − b² − x²)/(6LEI) for x ≤ a (b = L − a).
// Cantilever (fixed at x = 0): δ(x) = P·x²(3a − x)/(6EI) for x ≤ a, else P·a²(3x − a)/(6EI).
// Bending stress σ = M·c/I for a rectangular section b × h.
const NS = 60, MATS = [['Steel', 200, 250], ['Aluminium', 69, 270], ['Timber', 11, 40]];
let segs, load, arrow, mline, lbls = [], supports = [];

function solve(P, a) {
  const [name, Eg, fy] = MATS[Math.round(P.mat)], E = Eg * 1e9, L = P.L, b = P.b / 1000, h = P.h / 1000, I = b * h ** 3 / 12, F = P.F * 1000, c = h / 2;
  const cant = P.type > 0.5, d = [], M = [];
  for (let i = 0; i <= NS; i++) {
    const x = i / NS * L; let y, m;
    if (!cant) { const bb = L - a; y = x <= a ? F * bb * x * (L * L - bb * bb - x * x) / (6 * L * E * I) : F * a * (L - x) * (L * L - a * a - (L - x) ** 2) / (6 * L * E * I); m = x <= a ? F * bb * x / L : F * a * (L - x) / L; }
    else { y = x <= a ? F * x * x * (3 * a - x) / (6 * E * I) : F * a * a * (3 * x - a) / (6 * E * I); m = x <= a ? F * (a - x) : 0; }
    d.push(y); M.push(m);
  }
  const Mmax = Math.max(...M), dmax = Math.max(...d), sig = Mmax * c / I / 1e6;
  return { d, M, Mmax, dmax, sig, sf: fy / sig, name, L };
}

export default {
  id: 'beam-deflect',
  intro: 'A load rolls back and forth along a beam. The beam bends (exaggerated so you can see it) and its colour shows bending stress. The line above is the bending-moment diagram.',
  params: [
    { key: 'type', label: 'Simply supported (0) or cantilever (1)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
    { key: 'mat', label: 'Material (0 steel, 1 aluminium, 2 timber)', min: 0, max: 2, step: 1, value: 0, dp: 0 },
    { key: 'L', label: 'Span (m)', min: 1, max: 12, step: 0.1, value: 6, dp: 1 },
    { key: 'F', label: 'Point load (kN)', min: 1, max: 100, step: 1, value: 30, dp: 0 },
    { key: 'b', label: 'Section width (mm)', min: 50, max: 300, step: 5, value: 150, dp: 0 },
    { key: 'h', label: 'Section depth (mm)', min: 50, max: 500, step: 5, value: 300, dp: 0 },
  ],
  scenarios: [
    { name: 'Steel beam', values: { type: 0, mat: 0, L: 6, h: 300 }, desc: 'A solid steel section across 6 m: stiff, with a big safety margin.' },
    { name: 'Timber joist', values: { type: 0, mat: 2, L: 5, h: 250, b: 75, F: 8 }, desc: 'Wood is 18× less stiff than steel, so deflection often governs.' },
    { name: 'Cantilever', values: { type: 1, mat: 1, L: 3, h: 200, b: 100, F: 10 }, desc: 'Fixed at one end only: moment and deflection are largest at the fixed end and tip.' },
  ],
  metrics: [
    { key: 'dmax', label: 'Maximum deflection', unit: 'mm', dp: 2 },
    { key: 'ratio', label: 'Span ÷ deflection', dp: 0 },
    { key: 'Mmax', label: 'Maximum bending moment', unit: 'kN·m', dp: 1 },
    { key: 'sig', label: 'Peak bending stress', unit: 'MPa', dp: 1 },
    { key: 'sf', label: 'Safety factor vs yield', unit: '×', dp: 2 },
    { key: 'mat', label: 'Material' },
  ],
  chart: { key: 'dmax', label: 'Maximum deflection as the load moves' },
  camera: { pos: [0, 5, 13], target: [0, 0.5, 0] },
  notes: [
    ['Stiffness', 'Deflection is inversely proportional to E × I. For a rectangle I = bh³/12, so doubling the depth makes the beam eight times stiffer.'],
    ['Moment', 'For a simply supported beam the moment under a load at a is P·a·(L − a)/L, largest at mid-span. For a cantilever it is P·a at the fixed end.'],
    ['Checks', 'Peak stress σ = M·(h/2)/I is compared with yield (steel 250 MPa, aluminium 6061-T6 270 MPa, timber about 40 MPa). Floors are often limited to span/360 deflection.'],
  ],
  fine: 'Small-deflection Euler–Bernoulli theory with the beam’s own weight ignored. Not for design use.',
  setup(ctx) {
    const { THREE } = ctx;
    segs = ctx.inst(new THREE.BoxGeometry(1, 1, 1), NS, '#ffffff');
    load = ctx.box(0.5, 0.5, 0.5, '#ffd166'); arrow = ctx.mesh(new THREE.ConeGeometry(0.15, 0.4, 12), '#ffd166'); arrow.rotation.x = Math.PI;
    mline = ctx.line([], '#ff8fb1'); lbls = [ctx.label('', '#ffffff', 0.5), ctx.label('Moment', '#ff8fb1', 0.4)];
    supports = [ctx.mesh(new THREE.ConeGeometry(0.3, 0.5, 4), '#8d97ab'), ctx.mesh(new THREE.ConeGeometry(0.3, 0.5, 4), '#8d97ab'), ctx.box(0.3, 2.5, 1.6, '#5b6477')];
    ctx.floor(20, 20, -1.5);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, L = P.L, W = 10, cant = P.type > 0.5;
    const a = L * (cant ? 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(ctx.t * 0.6)) : 0.1 + 0.8 * (0.5 + 0.5 * Math.sin(ctx.t * 0.6)));
    const s = solve(P, a), ex = 0.8 / Math.max(s.dmax, L / 2000), hs = Math.max(0.12, P.h / 1000 * W / L), mmax = s.Mmax || 1;
    for (let i = 0; i < NS; i++) {
      const x0 = i / NS * W - W / 2, y = -(s.d[i] + s.d[i + 1]) / 2 * ex, slope = -(s.d[i + 1] - s.d[i]) * ex / (W / NS);
      ctx.setInst(segs, i, x0 + W / NS / 2, y, 0, W / NS * 1.02, hs, Math.max(0.2, P.b / 1000 * W / L), ctx.ramp((s.M[i] + s.M[i + 1]) / 2 / mmax * Math.min(1, 1 / Math.max(0.3, s.sf)) * 2),
        new ctx.THREE.Quaternion().setFromAxisAngle(new ctx.THREE.Vector3(0, 0, 1), Math.atan(slope)));
    }
    const xa = a / L * W - W / 2, ya = -s.d[Math.round(a / L * NS)] * ex;
    load.position.set(xa, ya + hs / 2 + 1.3, 0); arrow.position.set(xa, ya + hs / 2 + 0.6, 0);
    ctx.setLine(mline, s.M.map((m, i) => [i / NS * W - W / 2, 2.6 + m / mmax * 1.4, -0.6]));
    lbls[1].position.set(-W / 2 - 0.9, 3.2, -0.6);
    supports[0].visible = supports[1].visible = !cant; supports[2].visible = cant;
    supports[0].position.set(-W / 2, -hs / 2 - 0.25, 0); supports[1].position.set(W / 2, -hs / 2 - 0.25, 0); supports[2].position.set(-W / 2 - 0.15, 0, 0);
    ctx.setLabel(lbls[0], `${P.F.toFixed(0)} kN · δ ${(s.dmax * 1000).toFixed(1)} mm`); lbls[0].position.set(xa, ya + hs / 2 + 2.1, 0);
    return { dmax: s.dmax * 1000, ratio: L / s.dmax, Mmax: s.Mmax / 1000, sig: s.sig, sf: s.sf, mat: s.name };
  },
};
