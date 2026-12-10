// Inflation — when prices rise, each dollar buys less. A stack of 100 one-dollar coins shows what $100 can still buy
// after each year; the curves compare cash with savings earning interest. Real return ≈ interest rate − inflation.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { infl: 3, save: 4, years: 30, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0a08, cam: { radius: 44, posterRadius: 35, phi: 1.3, theta: -0.3, target: [3, 7, 0], auto: 0.015 }, hemi: [0xfff2dc, 0x302418, 1], sun: [0xfff2dc, 1.4, 10, 30, 20] });
  const { scene } = st; let objs = [], res = {};
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 0.09, 24), new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.9, roughness: 0.3 }), 100); coins.frustumCulled = false; scene.add(coins);
  const ghost = new THREE.InstancedMesh(coins.geometry, new THREE.MeshStandardMaterial({ color: 0x5a5040, transparent: true, opacity: 0.25 }), 100); ghost.frustumCulled = false; scene.add(ghost);
  let t = 0; const m4 = new THREE.Matrix4();
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const Y = Math.round(P.years), i = P.infl / 100, s = P.save / 100;
    const ax = axes({ x: [0, Y, 'Years'], y: [0, 200, 'What $100 buys (today\'s dollars)'], size: [24, 14, 0] }); ax.group.position.x = -3; scene.add(ax.group); objs.push(ax.group);
    const cash = [], sav = []; for (let y = 0; y <= Y; y++) { cash.push(ax.map(y, 100 / Math.pow(1 + i, y)).add(new THREE.Vector3(-3, 0, 0))); sav.push(ax.map(y, Math.min(200, 100 * Math.pow((1 + s) / (1 + i), y))).add(new THREE.Vector3(-3, 0, 0))); }
    [[cash, 0xff7a5c, 'Cash under the mattress'], [sav, 0x5fdc8a, 'Savings at ' + fmt(P.save, 1) + '%']].forEach(([pts, c, n]) => { const tb = tube(pts, c, 0.1); scene.add(tb); objs.push(tb); const l = label(n, { size: 0.7, color: '#' + new THREE.Color(c).getHexString(), align: 'left' }); l.position.copy(pts[pts.length - 1]).add(new THREE.Vector3(0.5, 0.4, 0)); scene.add(l); objs.push(l); });
    res = { cash: 100 / Math.pow(1 + i, Y), sav: 100 * Math.pow((1 + s) / (1 + i), Y) };
  }
  function stack(f) { const n = Math.round(100 * f); for (let k = 0; k < 100; k++) { m4.makeTranslation(13, k * 0.1 + 0.05, 2); (k < n ? coins : ghost).setMatrixAt(k, m4); m4.makeScale(0, 0, 0); (k < n ? ghost : coins).setMatrixAt(k, m4); } coins.instanceMatrix.needsUpdate = ghost.instanceMatrix.needsUpdate = true; }
  build(); stack(1);
  const lbl = label('', { size: 0.8, color: '#ffd27a' }); lbl.position.set(13, 11.2, 2); scene.add(lbl);
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'target') { P.infl = 2; build(); } if (a === 'seventies') { P.infl = 9; build(); } if (a === 'hyper') { P.infl = 50; build(); } },
    step(dt) { t = (t + dt * 0.25) % 1.2; const y = Math.min(1, t) * P.years, f = 1 / Math.pow(1 + P.infl / 100, y); stack(mode === 'poster' ? 1 / Math.pow(1 + P.infl / 100, P.years) : f); lbl.set('Year ' + Math.round(mode === 'poster' ? P.years : y) + ': $100 buys $' + fmt(100 * (mode === 'poster' ? res.cash / 100 : f), 0)); },
    readouts: () => [['Inflation', fmt(P.infl, 1) + '% per year'], ['$100 of cash after ' + Math.round(P.years) + ' yr buys', '$' + fmt(res.cash, 2) + ' worth'], ['$100 saved at ' + fmt(P.save, 1) + '% buys', '$' + fmt(res.sav, 2) + ' worth'], ['Real return on savings', fmt(((1 + P.save / 100) / (1 + P.infl / 100) - 1) * 100, 2) + '% per year'], ['Prices double in', fmt(Math.log(2) / Math.log(1 + P.infl / 100), 1) + ' years']] });
}
