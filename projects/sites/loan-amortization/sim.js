// Loan Amortization — a fixed-payment loan (like a mortgage). Every payment is the same, but early on most of it is
// interest; later most of it repays the loan. Bars show each year's interest (red) and principal (green); the line
// is the remaining balance. Payment = L·i / (1 − (1+i)^−n).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { amount: 300000, rate: 6.5, years: 30, extra: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0910, cam: { radius: 46, posterRadius: 36, phi: 1.3, theta: 0.35, target: [0, 8, 0], auto: 0.015 }, hemi: [0xffffff, 0x302030, 0.9], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st; let objs = [], res = {};
  const $ = (v) => '$' + fmt(Math.round(v), 0);
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const i = P.rate / 1200, nP = Math.round(P.years) * 12, pay = P.amount * i / (1 - Math.pow(1 + i, -nP));
    let bal = P.amount, totI = 0, months = 0; const yrs = []; let yI = 0, yP = 0;
    while (bal > 0.01 && months < nP) { const int = bal * i, prin = Math.min(bal, pay - int + P.extra); bal -= prin; totI += int; yI += int; yP += prin; months++; if (months % 12 === 0 || bal <= 0.01) { yrs.push([yI, yP, bal]); yI = yP = 0; } }
    const Y = Math.round(P.years), maxBar = Math.max(...yrs.map(([a, b]) => a + b)) * 1.15;
    const ax = axes({ x: [0, Y, 'Year'], y: [0, maxBar, 'Paid per year'], size: [28, 14, 0], fmtY: (v) => '$' + v / 1e3 + 'k' }); scene.add(ax.group); objs.push(ax.group);
    const bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), bw = 28 / Y * 0.7, mI = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0xff5c5c, roughness: 0.4 }), yrs.length), mP = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0x5fdc8a, roughness: 0.4 }), yrs.length), m4 = new THREE.Matrix4();
    yrs.forEach(([a, b], k) => { const x = ax.sx(k + 0.5), hi = ax.sy(a), hp = ax.sy(a + b) - hi; m4.makeScale(bw, Math.max(1e-3, hi), 1.5); m4.setPosition(x, 0, 0); mI.setMatrixAt(k, m4); m4.makeScale(bw, Math.max(1e-3, hp), 1.5); m4.setPosition(x, hi, 0); mP.setMatrixAt(k, m4); }); scene.add(mI, mP); objs.push(mI, mP);
    const bline = [ax.map(0, maxBar * 0.95, 0)].concat(yrs.map(([, , b], k) => ax.map(k + 1, b / P.amount * maxBar * 0.95))); const t = tube(bline.map((p) => p.add(new THREE.Vector3(0, 0, -2))), 0x7fb8ff, 0.1); scene.add(t); objs.push(t);
    const l = label('Remaining balance', { size: 0.75, color: '#9fc8ff', align: 'left' }); l.position.set(ax.sx(0) + 0.5, maxBar * 0.95 / maxBar * 14 + 0.8, -2); scene.add(l); objs.push(l);
    res = { pay, totI, months };
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'extra') { P.extra = 300; build(); } if (a === 'fifteen') { P.years = 15; build(); } if (a === 'reset') { P.extra = 0; P.years = 30; build(); } },
    readouts: () => [['Monthly payment', $(res.pay + P.extra)], ['Total interest', $(res.totI)], ['Paid off in', fmt(res.months / 12, 1) + ' years'], ['Total paid', $(P.amount + res.totI)], ['Interest share of 1st payment', fmt(P.amount * P.rate / 1200 / res.pay * 100, 0) + '%']] });
}
