// Lorenz Curve and Gini — line everyone up from poorest to richest. The Lorenz curve shows what share of total
// income the bottom x% receives. A perfectly equal society lies on the diagonal; the Gini coefficient is twice the
// area between. Incomes here are drawn from a log-normal distribution (Gini = 2Φ(σ/√2) − 1). Columns show 200 people.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { sigma: 0.75, ...params };
  const st = stage(canvas, mode, { clear: 0x08080e, cam: { radius: 40, posterRadius: 31, phi: 1.25, theta: -0.45, target: [2, 6, 0], auto: 0.015 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st; let objs = [], res = {}; const NP = 200;
  const Phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  const inv = (p) => { let lo = -8, hi = 8; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; Phi(m) < p ? (lo = m) : (hi = m); } return (lo + hi) / 2; };
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const s = P.sigma;
    const inc = Array.from({ length: NP }, (_, k) => Math.exp(s * inv((k + 0.5) / NP))), tot = inc.reduce((a, b) => a + b, 0);
    const ax = axes({ x: [0, 100, 'Share of people, poorest first (%)'], y: [0, 100, 'Share of income (%)'], size: [16, 16, 0] }); ax.group.position.x = -6; scene.add(ax.group); objs.push(ax.group);
    const off = new THREE.Vector3(-6, 0, 0), eqL = tube([ax.map(0, 0).add(off), ax.map(100, 100).add(off)], 0x8a95c0, 0.05); scene.add(eqL); objs.push(eqL);
    const pts = [ax.map(0, 0).add(off)]; let cum = 0; inc.forEach((v, k) => { cum += v; pts.push(ax.map((k + 1) / NP * 100, cum / tot * 100).add(off)); }); const lc = tube(pts, 0xffc04a, 0.12, { glow: 0.6 }); scene.add(lc); objs.push(lc);
    const shape = new THREE.Shape(); shape.moveTo(pts[0].x, pts[0].y); pts.forEach((p) => shape.lineTo(p.x, p.y)); shape.lineTo(pts[0].x, pts[0].y); const area = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: 0xff7a5c, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })); area.position.z = -0.02; scene.add(area); objs.push(area);
    const mx = inc[NP - 1], bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), NP), m4 = new THREE.Matrix4(), c = new THREE.Color();
    inc.forEach((v, k) => { m4.makeScale(0.06, Math.max(0.02, v / mx * 14), 0.6); m4.setPosition(5 + k * 0.065, 0, 0); bars.setMatrixAt(k, m4); c.setHSL(0.6 - 0.55 * k / NP, 0.7, 0.55); bars.setColorAt(k, c); }); scene.add(bars); objs.push(bars);
    const l = label('200 people, poorest → richest', { size: 0.6, color: '#c8d0e8' }); l.position.set(11.5, -1, 0); scene.add(l); objs.push(l);
    const share = (a, b) => inc.slice(Math.floor(a * NP), Math.floor(b * NP)).reduce((x, y) => x + y, 0) / tot;
    res = { gini: 2 * Phi(s / Math.SQRT2) - 1, top10: share(0.9, 1), bot50: share(0, 0.5), ratio: mx / inc[0] };
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { const m = { equal: 0.5, mid: 0.75, unequal: 1.4 }[a]; if (m) { P.sigma = m; build(); } },
    readouts: () => [['Gini coefficient', fmt(res.gini, 3)], ['Top 10% receive', fmt(res.top10 * 100, 1) + '% of income'], ['Bottom 50% receive', fmt(res.bot50 * 100, 1) + '%'], ['Richest / poorest in sample', fmt(res.ratio, 0) + '×'], ['Real-world range', 'roughly 0.25 to 0.63 for national incomes']] });
}
