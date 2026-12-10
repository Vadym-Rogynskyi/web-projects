// Central Limit Theorem — add up several random numbers and their total tends to a bell curve, whatever the shape of
// each one. Dice are rolled continuously; the histogram of their sums grows and the normal curve with the same mean
// and spread is drawn on top. Even lopsided dice give a bell once you add enough of them.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { dice: 3, skew: 0, rate: 30, ...params };
  const st = stage(canvas, mode, { clear: 0x08070f, cam: { radius: 34, posterRadius: 27, phi: 1.32, theta: -0.3, target: [0, 7, 0], auto: 0.015 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st; let objs = [], counts = [], total = 0, bars, ax, curve, acc = 0, lo, hi, sumS = 0, sumS2 = 0;
  const faces = () => P.skew >= 0.5 ? [0.4, 0.25, 0.15, 0.1, 0.06, 0.04] : [1, 1, 1, 1, 1, 1].map((x) => x / 6);
  const roll = () => { const f = faces(); let s = 0; for (let k = 0; k < Math.round(P.dice); k++) { let r = Math.random(), i = 0; while (r > f[i] && i < 5) { r -= f[i]; i++; } s += i + 1; } return s; };
  const dieMean = () => faces().reduce((s, p, i) => s + p * (i + 1), 0), dieVar = () => faces().reduce((s, p, i) => s + p * (i + 1 - dieMean()) ** 2, 0);
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const n = Math.round(P.dice); lo = n; hi = 6 * n; counts = new Array(hi - lo + 1).fill(0); total = 0; sumS = sumS2 = 0;
    ax = axes({ x: [lo - 0.5, hi + 0.5, 'Sum of ' + n + (n > 1 ? ' dice' : ' die')], y: [0, 1, 'Share of rolls'], size: [26, 14, 0], fmtY: (v) => '' }); scene.add(ax.group); objs.push(ax.group);
    bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x7f8aff, roughness: 0.35 }), counts.length); bars.frustumCulled = false; scene.add(bars); objs.push(bars); curve = null;
  }
  function draw() {
    const n = Math.round(P.dice), mu = n * dieMean(), sd = Math.sqrt(n * dieVar()), peak = 1 / (sd * Math.sqrt(2 * Math.PI)), top = Math.max(peak * 1.25, ...counts.map((c) => c / Math.max(1, total)) ) * 1.1, sc = 14 / top, bw = 26 / counts.length * 0.8, m4 = new THREE.Matrix4(), c = new THREE.Color();
    counts.forEach((k, i) => { m4.makeScale(bw, Math.max(0.001, k / Math.max(1, total) * sc), 1.2); m4.setPosition(ax.sx(lo + i), 0, 0); bars.setMatrixAt(i, m4); c.setHSL(0.68 - 0.12 * Math.abs(lo + i - mu) / (3 * sd + 1e-6), 0.7, 0.6); bars.setColorAt(i, c); }); bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    if (curve) { scene.remove(curve); curve.geometry.dispose(); } const pts = []; for (let x = lo - 0.5; x <= hi + 0.5; x += (hi - lo + 1) / 120) pts.push(new THREE.Vector3(ax.sx(x), Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) * peak * sc, 0.8)); curve = tube(pts, 0xffd27a, 0.08, { glow: 0.7 }); scene.add(curve);
  }
  build(); if (mode === 'poster') { P.dice = 5; build(); for (let k = 0; k < 20000; k++) { const s = roll(); counts[s - lo]++; total++; sumS += s; sumS2 += s * s; } } draw();
  return sim({ st, P, set(k) { if (k !== 'rate') { build(); draw(); } },
    action(a) { if (a === 'one') P.dice = 1; if (a === 'two') P.dice = 2; if (a === 'ten') P.dice = 10; if (a === 'skew') P.skew = P.skew >= 0.5 ? 0 : 1; if (a === 'burst') { for (let k = 0; k < 5000; k++) { const s = roll(); counts[s - lo]++; total++; sumS += s; sumS2 += s * s; } draw(); return; } build(); draw(); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.rate * 3; let ch = false; while (acc >= 1) { const s = roll(); counts[s - lo]++; total++; sumS += s; sumS2 += s * s; acc--; ch = true; } if (ch) draw(); },
    readouts: () => { const n = Math.round(P.dice), mean = total ? sumS / total : 0, sd = total > 1 ? Math.sqrt(sumS2 / total - mean * mean) : 0; return [['Rolls', total.toLocaleString('en-US')], ['Dice per roll', String(n) + (P.skew >= 0.5 ? ' (lopsided)' : ' (fair)')], ['Average sum', fmt(mean, 2) + ' (theory ' + fmt(n * dieMean(), 2) + ')'], ['Spread (SD)', fmt(sd, 2) + ' (theory ' + fmt(Math.sqrt(n * dieVar()), 2) + ')'], ['Gold curve', 'normal distribution']]; } });
}
