// Efficient Frontier — Markowitz (1952): mixing assets that don't move together can lower risk without lowering
// return. Thousands of random portfolios of four illustrative asset classes fill a cloud; its upper-left edge is the
// efficient frontier. The star is the portfolio with the best return per unit of risk (highest Sharpe ratio).
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { corr: 0.1, rf: 3, n: 4000, ...params };
  const A = [['US stocks', 9, 16], ['Intl stocks', 8, 18], ['Bonds', 4, 6], ['Gold', 5, 15]]; // illustrative expected return %, volatility %
  const st = stage(canvas, mode, { clear: 0x05070e, cam: { radius: 34, posterRadius: 27, phi: 1.3, theta: -0.25, target: [0, 7, 0], auto: 0.015 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1, 10, 20, 10] });
  const { scene } = st; let objs = [], best = null;
  const C = () => { const c = P.corr; return [[1, 0.8, c, 0.05], [0.8, 1, c, 0.1], [c, c, 1, 0.2], [0.05, 0.1, 0.2, 1]]; };
  const stat = (w) => { const cm = C(); let r = 0, v = 0; for (let i = 0; i < 4; i++) { r += w[i] * A[i][1]; for (let j = 0; j < 4; j++) v += w[i] * w[j] * A[i][2] * A[j][2] * cm[i][j]; } return [Math.sqrt(Math.max(0, v)), r]; };
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const ax = axes({ x: [0, 20, 'Risk (volatility %)'], y: [0, 11, 'Expected return %'], size: [26, 14, 0] }); scene.add(ax.group); objs.push(ax.group);
    const N = Math.round(P.n), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color(); best = null; const pts = [];
    for (let k = 0; k < N; k++) { let w = [0, 0, 0, 0].map(() => -Math.log(1 - Math.random())); if (k % 4 === 0) w = w.map((x, i) => (i === k % 3 ? x * 6 : x)); const s = w.reduce((a, b) => a + b, 0); w = w.map((x) => x / s); const [vol, ret] = stat(w), sh = (ret - P.rf) / vol; pts.push([vol, ret, w, sh]); if (!best || sh > best[3]) best = [vol, ret, w, sh]; const p = ax.map(vol, ret); pos.set([p.x, p.y, (w[2] - 0.5) * 3], k * 3); c.setHSL(0.66 - Math.max(0, Math.min(0.66, sh / 0.6 * 0.66)), 0.8, 0.55); col.set([c.r, c.g, c.b], k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cloud = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.32, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false })); scene.add(cloud); objs.push(cloud);
    const front = []; for (let r = 3; r <= 9.5; r += 0.25) { let mv = 1e9; pts.forEach(([v, rr]) => { if (Math.abs(rr - r) < 0.15 && v < mv) mv = v; }); if (mv < 1e8) front.push(ax.map(mv, r)); } front.sort((a, b) => a.y - b.y); const lowest = front.reduce((b, p) => (p.x < b.x ? p : b), front[0]); const eff = front.filter((p) => p.y >= lowest.y);
    if (eff.length > 1) { const t = tube(eff, 0xffffff, 0.07); scene.add(t); objs.push(t); }
    const cml = tube([ax.map(0, P.rf), ax.map(best[0] * 1.6, P.rf + best[3] * best[0] * 1.6)], 0x7fffb0, 0.04, { glow: 0.6 }); scene.add(cml); objs.push(cml);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0x806020 })); star.position.copy(ax.map(best[0], best[1])).setZ((best[2][2] - 0.5) * 3); scene.add(star); objs.push(star);
    A.forEach(([n, r, v]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff7a5c })); d.position.copy(ax.map(v, r)); scene.add(d); objs.push(d); const l = label(n, { size: 0.6, color: '#ffb8a8', align: 'left' }); l.position.copy(d.position).add(new THREE.Vector3(0.5, 0.3, 0)); scene.add(l); objs.push(l); });
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'diversify') { P.corr = -0.3; build(); } if (a === 'together') { P.corr = 0.9; build(); } if (a === 'reset') { P.corr = 0.1; build(); } },
    readouts: () => [['Best Sharpe portfolio', best[2].map((x, i) => A[i][0].split(' ')[0] + ' ' + fmt(x * 100, 0) + '%').join(', ')], ['Its return / risk', fmt(best[1], 1) + '% / ' + fmt(best[0], 1) + '%'], ['Sharpe ratio', fmt(best[3], 2)], ['Stock–bond correlation', fmt(P.corr, 2)], ['Note', 'illustrative assumptions, not advice']] });
}
