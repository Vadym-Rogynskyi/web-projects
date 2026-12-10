// Supply and Demand — buyers want more at lower prices; sellers offer more at higher prices. Where the curves cross is
// the market price. Shaded areas are consumer surplus (blue) and producer surplus (green). A tax drives a wedge between
// what buyers pay and sellers get, and the lost trades are the deadweight loss (red). Linear curves, schematic units.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { demand: 0, supply: 0, tax: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0a12, cam: { radius: 30, posterRadius: 24, phi: 1.4, theta: -0.25, target: [0, 7, 0], auto: 0.01 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1, 10, 20, 20] });
  const { scene } = st; let objs = [], eq = {};
  const ax = axes({ x: [0, 100, 'Quantity'], y: [0, 100, 'Price ($)'], size: [22, 14, 0] }); scene.add(ax.group);
  const tri = (pts, color, op = 0.45) => { const g = new THREE.BufferGeometry().setFromPoints(pts); g.setIndex(pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })); scene.add(m); objs.push(m); };
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = [];
    const dA = 90 + P.demand, sA = 10 - P.supply; // demand P = dA − 0.8Q, supply P = sA + 0.8Q
    const Pd = (q) => dA - 0.8 * q, Ps = (q) => sA + 0.8 * q, t = P.tax;
    const q0 = (dA - sA) / 1.6, qt = Math.max(0, (dA - sA - t) / 1.6), pb = Pd(qt), psl = Ps(qt);
    const line = (f, col) => { const pts = []; for (let q = 0; q <= 100; q += 2) { const p = f(q); if (p >= 0 && p <= 100) pts.push(ax.map(q, p, 0)); } const tb = tube(pts, col, 0.1); scene.add(tb); objs.push(tb); };
    line(Pd, 0x5fa8ff); line(Ps, 0x5fdc8a); if (t > 0) line((q) => Ps(q) + t, 0x8a9a8a);
    tri([ax.map(0, dA, -0.05), ax.map(qt, pb, -0.05), ax.map(0, pb, -0.05)], 0x3a78ff); tri([ax.map(0, psl, -0.05), ax.map(qt, psl, -0.05), ax.map(0, sA, -0.05)], 0x2ab86a);
    if (t > 0) { tri([ax.map(0, pb, -0.05), ax.map(qt, pb, -0.05), ax.map(qt, psl, -0.05), ax.map(0, psl, -0.05)], 0xffc04a, 0.4); tri([ax.map(qt, pb, -0.04), ax.map(q0, Pd(q0), -0.04), ax.map(qt, psl, -0.04)], 0xff4d5e, 0.6); }
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); dot.position.copy(ax.map(qt, pb)); scene.add(dot); objs.push(dot);
    [['Demand', Pd(95) > 0 ? 95 : (dA - 2) / 0.8, '#8fc4ff', Pd], ['Supply', Math.min(95, (98 - sA) / 0.8), '#8fe8b0', Ps]].forEach(([n, q, c, f]) => { const l = label(n, { size: 0.8, color: c, align: 'left' }); l.position.copy(ax.map(q, f(q))).add(new THREE.Vector3(0.4, 0.4, 0)); scene.add(l); objs.push(l); });
    const cs = 0.5 * qt * (dA - pb), ps = 0.5 * qt * (psl - sA), rev = t * qt, dwl = 0.5 * (q0 - qt) * t; eq = { q: qt, pb, psl, cs, ps, rev, dwl };
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'boom') { P.demand = 20; } if (a === 'shortage') { P.supply = -20; } if (a === 'tax') { P.tax = 20; } if (a === 'reset') { P.demand = P.supply = P.tax = 0; } build(); },
    readouts: () => [['Quantity traded', fmt(eq.q, 1)], ['Price buyers pay', '$' + fmt(eq.pb, 2)], ['Price sellers keep', '$' + fmt(eq.psl, 2)], ['Consumer / producer surplus', '$' + fmt(eq.cs, 0) + ' / $' + fmt(eq.ps, 0)], ['Tax revenue / deadweight loss', '$' + fmt(eq.rev, 0) + ' / $' + fmt(eq.dwl, 0)]] });
}
