// Benford's Law — in many real-world collections of numbers, the first digit is 1 about 30% of the time and 9 only
// about 5%: P(d) = log₁₀(1 + 1/d). It shows up in data spanning many orders of magnitude (powers, growth, products)
// and not in uniform random numbers. Auditors use it to flag invented figures.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { set: 0, n: 2000, ...params };
  const SETS = ['Powers of 2', 'Fibonacci numbers', 'Products of random numbers', 'Uniform random 1–999', 'Compound growth (random rates)'];
  const st = stage(canvas, mode, { clear: 0x07070e, cam: { radius: 30, posterRadius: 24, phi: 1.3, theta: -0.35, target: [0, 6, 0], auto: 0.015 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st; const ax = axes({ x: [0.5, 9.5, 'First digit'], y: [0, 0.4, 'Share'], size: [20, 12, 0], fmtY: (v) => Math.round(v * 100) + '%' }); scene.add(ax.group);
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x7f9aff, roughness: 0.35 }), 9); scene.add(bars);
  const ben = []; for (let d = 1; d <= 9; d++) ben.push(ax.map(d, Math.log10(1 + 1 / d), 0.9)); scene.add(tube(ben, 0xffd27a, 0.1, { glow: 0.7 }));
  const lb = label('Benford: log₁₀(1 + 1/d)', { size: 0.7, color: '#ffd27a', align: 'left' }); lb.position.copy(ben[0]).add(new THREE.Vector3(0.6, 0.6, 0)); scene.add(lb);
  let shares = [], chi = 0;
  const first = (x) => { x = Math.abs(x); while (x >= 10) x /= 10; while (x < 1) x *= 10; return Math.floor(x); };
  function gen() { const k = Math.round(P.set), n = Math.round(P.n), out = [];
    if (k === 0) { let lg = 0; for (let i = 0; i < n; i++) { lg += Math.log10(2); out.push(Math.pow(10, lg % 1)); } }
    if (k === 1) { let a = 1, b = 1, la = 0, lb2 = 0; for (let i = 0; i < n; i++) { out.push(a); const c = a + b; a = b; b = c; while (b > 1e12) { a /= 10; b /= 10; } } }
    if (k === 2) for (let i = 0; i < n; i++) { let p = 1; for (let j = 0; j < 8; j++) p *= Math.random() * 10 + 0.1; out.push(p); }
    if (k === 3) for (let i = 0; i < n; i++) out.push(1 + Math.floor(Math.random() * 999));
    if (k === 4) for (let i = 0; i < n; i++) { let v = 100; const y = 1 + Math.random() * 60; for (let j = 0; j < y; j++) v *= 1 + Math.random() * 0.15; out.push(v); }
    const cnt = new Array(9).fill(0); out.forEach((x) => cnt[first(x) - 1]++); shares = cnt.map((c) => c / n); chi = cnt.reduce((s, c, i) => { const e = n * Math.log10(1 + 1 / (i + 1)); return s + (c - e) ** 2 / e; }, 0);
    const m4 = new THREE.Matrix4(), c = new THREE.Color(); shares.forEach((s, i) => { m4.makeScale(1.4, Math.max(0.001, s / 0.4 * 12), 1.4); m4.setPosition(ax.sx(i + 1), 0, 0); bars.setMatrixAt(i, m4); c.setHSL(0.62 - i * 0.04, 0.7, 0.58); bars.setColorAt(i, c); }); bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true; }
  gen();
  return sim({ st, P, set() { gen(); },
    action(a) { const m = { pow: 0, fib: 1, prod: 2, uni: 3, growth: 4 }[a]; if (m !== undefined) { P.set = m; gen(); } },
    readouts: () => [['Data set', SETS[Math.round(P.set)]], ['Numbers', Math.round(P.n).toLocaleString('en-US')], ['Starting with 1', fmt(shares[0] * 100, 1) + '% (Benford 30.1%)'], ['Starting with 9', fmt(shares[8] * 100, 1) + '% (Benford 4.6%)'], ['Fit (χ², 8 dof)', fmt(chi, 1) + (chi < 15.5 ? ' — consistent with Benford' : ' — not Benford')]] });
}
