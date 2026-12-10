// A/B Testing — show two versions of a page to random visitors and count conversions. Early on, noise dominates; as
// visitors accumulate the uncertainty curves narrow. The curves are the estimated conversion rate for each version
// (normal approximation); the p-value is from a two-proportion z-test. Peeking early leads to false wins.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { a: 10, b: 12, speed: 40, ...params }; // true conversion %
  const st = stage(canvas, mode, { clear: 0x07080e, cam: { radius: 32, posterRadius: 26, phi: 1.32, theta: -0.3, target: [0, 6, 0], auto: 0.01 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st; const ax = axes({ x: [0, 25, 'Conversion rate (%)'], y: [0, 1, 'Plausibility'], size: [24, 12, 0], fmtY: () => '' }); scene.add(ax.group);
  const cA = polyline(300, 0x5fa8ff), cB = polyline(300, 0xff9a4a); scene.add(cA, cB);
  const fill = (col) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); scene.add(m); return m; }; const fA = fill(0x5fa8ff), fB = fill(0xff9a4a);
  const lA = label('A', { size: 0.9, color: '#8fc4ff' }), lB = label('B', { size: 0.9, color: '#ffb880' }); scene.add(lA, lB);
  let n = [0, 0], k = [0, 0], acc = 0, firstSig = null;
  const people = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.12, 0.25, 3, 6), new THREE.MeshStandardMaterial(), 400); people.frustumCulled = false; scene.add(people); let pk = 0; const m4 = new THREE.Matrix4();
  function curve(line, mesh, lbl, kk, nn) { const p = (kk + 1) / (nn + 2), sd = Math.sqrt(p * (1 - p) / (nn + 2)), pts = [], tri = []; let peak = 0; for (let i = 0; i <= 299; i++) { const x = i / 299 * 25, y = Math.exp(-((x / 100 - p) ** 2) / (2 * sd * sd)); pts.push(ax.map(x, y * 0.95, 0)); } line.setPoints(pts); const pos = []; for (let i = 0; i < 299; i++) { const a = pts[i], b = pts[i + 1]; pos.push(a.x, 0, -0.01, b.x, 0, -0.01, b.x, b.y, -0.01, a.x, 0, -0.01, b.x, b.y, -0.01, a.x, a.y, -0.01); } mesh.geometry.dispose(); mesh.geometry = new THREE.BufferGeometry(); mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lbl.position.copy(ax.map(Math.min(24, p * 100), 1.05, 0)); }
  const z = () => { const p1 = k[0] / Math.max(1, n[0]), p2 = k[1] / Math.max(1, n[1]), pp = (k[0] + k[1]) / Math.max(1, n[0] + n[1]), se = Math.sqrt(pp * (1 - pp) * (1 / Math.max(1, n[0]) + 1 / Math.max(1, n[1]))); return se > 0 ? (p2 - p1) / se : 0; };
  const pval = (zz) => { const x = Math.abs(zz), t = 1 / (1 + 0.2316419 * x), d = 0.3989423 * Math.exp(-x * x / 2), q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return 2 * q; };
  function visit() { const g = Math.random() < 0.5 ? 0 : 1; n[g]++; const conv = Math.random() < (g ? P.b : P.a) / 100; if (conv) k[g]++; m4.makeTranslation((g ? 4 : -4) + (Math.random() - 0.5) * 6, -3 + Math.random() * 0.2, 2 + (Math.random() - 0.5) * 4); people.setMatrixAt(pk % 400, m4); people.setColorAt(pk % 400, new THREE.Color(conv ? 0x7fffb0 : (g ? 0x8a5a3a : 0x3a4a6a))); pk++; people.count = Math.min(pk, 400); }
  function draw() { curve(cA, fA, lA, k[0], n[0]); curve(cB, fB, lB, k[1], n[1]); people.instanceMatrix.needsUpdate = true; if (people.instanceColor) people.instanceColor.needsUpdate = true; if (firstSig === null && n[0] + n[1] > 50 && pval(z()) < 0.05) firstSig = n[0] + n[1]; }
  function reset() { n = [0, 0]; k = [0, 0]; firstSig = null; pk = 0; people.count = 0; draw(); }
  reset(); if (mode === 'poster') { for (let i = 0; i < 3000; i++) visit(); draw(); }
  return sim({ st, P, set(key) { if (key !== 'speed') reset(); },
    action(a) { if (a === 'reset') reset(); if (a === 'same') { P.a = 10; P.b = 10; reset(); } if (a === 'big') { P.a = 10; P.b = 15; reset(); } if (a === 'thousand') { for (let i = 0; i < 1000; i++) visit(); draw(); } },
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; let ch = false; while (acc >= 1) { visit(); acc--; ch = true; } if (ch) draw(); },
    readouts: () => { const zz = z(), p = pval(zz); return [['Visitors A / B', n[0].toLocaleString('en-US') + ' / ' + n[1].toLocaleString('en-US')], ['Observed A / B', fmt(k[0] / Math.max(1, n[0]) * 100, 2) + '% / ' + fmt(k[1] / Math.max(1, n[1]) * 100, 2) + '%'], ['p-value', fmt(p, 4) + (p < 0.05 ? ' (significant at 5%)' : '')], ['True rates', fmt(P.a, 1) + '% vs ' + fmt(P.b, 1) + '%'], ['First looked "significant" at', firstSig ? firstSig.toLocaleString('en-US') + ' visitors' : '—']]; } });
}
