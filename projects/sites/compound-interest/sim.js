// Compound Interest — interest that earns interest. Each year's bar is split into what you paid in (blue) and
// growth (gold). The lines compare simple interest with compounding: the gap widens every year. Rule of 72:
// money doubles in about 72 / rate years.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { rate: 7, years: 40, start: 10000, monthly: 200, ...params };
  const st = stage(canvas, mode, { clear: 0x070a12, cam: { radius: 46, posterRadius: 36, phi: 1.32, theta: -0.35, target: [0, 9, 0], auto: 0.015 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, -10, 30, 20] });
  const { scene } = st; let objs = [], res = {};
  const money = (v) => '$' + (v >= 1e6 ? fmt(v / 1e6, 2) + 'M' : fmt(Math.round(v), 0));
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = [];
    const Y = Math.round(P.years), r = P.rate / 100, m = r / 12; let bal = P.start, paid = P.start; const rows = [[0, bal, paid, P.start]];
    for (let y = 1; y <= Y; y++) { for (let k = 0; k < 12; k++) { bal = bal * (1 + m) + P.monthly; paid += P.monthly; } rows.push([y, bal, paid, P.start * (1 + r * y) + P.monthly * 12 * y + P.monthly * 12 * r * y * (y - 1) / 2]); }
    const top = Math.max(...rows.map((x) => x[1])) * 1.1, ax = axes({ x: [0, Y, 'Years'], y: [0, top, 'Value'], size: [30, 16, 0], fmtY: (v) => '$' + (v >= 1e6 ? (v / 1e6) + 'M' : (v / 1e3) + 'k') }); scene.add(ax.group); objs.push(ax.group);
    const bw = 30 / (Y + 1) * 0.72, bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const bp = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0x3a7aff, roughness: 0.4 }), Y + 1), bi = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0xffc04a, roughness: 0.35, emissive: 0x402a00 }), Y + 1); const m4 = new THREE.Matrix4();
    rows.forEach(([y, b, p], i) => { const x = ax.sx(y), hp = ax.sy(Math.min(p, b)), hi = ax.sy(b) - hp; m4.makeScale(bw, Math.max(0.001, hp), 1.2); m4.setPosition(x, 0, 0); bp.setMatrixAt(i, m4); m4.makeScale(bw, Math.max(0.001, hi), 1.2); m4.setPosition(x, hp, 0); bi.setMatrixAt(i, m4); });
    scene.add(bp, bi); objs.push(bp, bi);
    const simple = tube(rows.map(([y, , , s]) => ax.map(y, s, 0).add(new THREE.Vector3(0, 0, 1.2))), 0xff5c8a, 0.09); scene.add(simple); objs.push(simple);
    const lab = label('Simple interest', { size: 0.7, color: '#ff8aa8', align: 'left' }); lab.position.copy(ax.map(Y, rows[Y][3])).add(new THREE.Vector3(0.6, 0, 1.2)); scene.add(lab); objs.push(lab);
    const lab2 = label(money(bal), { size: 0.9, color: '#ffd27a', align: 'left' }); lab2.position.copy(ax.map(Y, bal)).add(new THREE.Vector3(0.6, 0.5, 0)); scene.add(lab2); objs.push(lab2);
    res = { bal, paid, simple: rows[Y][3] };
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'early') { P.years = 40; build(); } if (a === 'late') { P.years = 25; build(); } if (a === 'stocks') { P.rate = 10; build(); } if (a === 'savings') { P.rate = 2; build(); } },
    readouts: () => [['Final value', money(res.bal)], ['You paid in', money(res.paid)], ['Growth from interest', money(res.bal - res.paid)], ['With simple interest instead', money(res.simple)], ['Doubling time (rule of 72)', fmt(72 / Math.max(0.1, P.rate), 1) + ' years']] });
}
