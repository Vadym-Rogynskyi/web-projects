// Moore's Law — transistor counts of landmark chips from the Intel 4004 (1971, 2,300 transistors) to NVIDIA's
// Blackwell B200 (2024, 208 billion), on a log scale. A least-squares fit through the real data gives the doubling
// time; drag the slider to compare it with Gordon Moore's two-year prediction.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline, label } from '../kit/chart.js';
const D = [['Intel 4004', 1971, 2.3e3], ['Intel 8086', 1978, 2.9e4], ['Intel 80386', 1985, 2.75e5], ['Intel 486', 1989, 1.2e6], ['Pentium', 1993, 3.1e6], ['Pentium 4', 2000, 4.2e7], ['Core 2 Duo', 2006, 2.91e8], ['Core i7 (Nehalem)', 2008, 7.31e8], ['Apple A7', 2013, 1.0e9], ['Apple M1', 2020, 1.6e10], ['Apple M1 Max', 2021, 5.7e10], ['NVIDIA H100', 2022, 8.0e10], ['Apple M3 Max', 2023, 9.2e10], ['NVIDIA B200', 2024, 2.08e11]];
export async function create(canvas, { params, mode }) {
  const P = { dbl: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x06070d, cam: { radius: 34, posterRadius: 28, phi: 1.25, theta: 0.35, target: [0, 6, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st;
  const ax = axes({ x: [1970, 2026, 'Year'], y: [3, 12, 'log₁₀ transistors'], size: [26, 13, 0], ticksY: 9, fmtY: (v) => '10^' + v }); scene.add(ax.group);
  const pts = D.map(([n, y, c]) => [y, Math.log10(c)]); const nx = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / nx, my = pts.reduce((a, p) => a + p[1], 0) / nx; let sxy = 0, sxx = 0; pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }); const slope = sxy / sxx, b0 = my - slope * mx; const fitDbl = Math.log10(2) / slope;
  const towers = D.map(([n, y, c], i) => { const v = Math.log10(c); const p = ax.map(y, v, 0); const h = p.y; const col = new THREE.Color().setHSL(0.6 - i / D.length * 0.55, 0.85, 0.55); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1, 16).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, metalness: 0.3, roughness: 0.3 })); m.position.set(p.x, 0, 0.6); scene.add(m);
    const l = label(n + ' · ' + (c >= 1e9 ? fmt(c / 1e9, c < 1e10 ? 1 : 0) + 'B' : c >= 1e6 ? fmt(c / 1e6, 1) + 'M' : fmt(c / 1e3, 1) + 'K'), { size: 0.42, color: '#ffffff', bg: 'rgba(0,0,0,0.5)' }); l.position.set(p.x, h + 0.8 + (i % 2) * 0.7, 0.6); scene.add(l); return { m, h, g: 0 }; });
  const fit = polyline(2, 0xffd23a); scene.add(fit); fit.setPoints([ax.map(1970, slope * 1970 + b0, 0.2), ax.map(2026, slope * 2026 + b0, 0.2)]);
  const user = polyline(2, 0xff5a8a, { opacity: 0.8 }); scene.add(user);
  function upd() { const s = Math.log10(2) / P.dbl; user.setPoints([ax.map(1971, Math.log10(2300), 0.3), ax.map(2026, Math.min(12.5, Math.log10(2300) + s * 55), 0.3)]); }
  upd(); if (mode === 'poster') towers.forEach((t) => (t.g = 1));
  return sim({ st, P, set() { upd(); },
    step(dt) { towers.forEach((t, i) => { t.g = Math.min(1, t.g + dt * 0.6 * (t.g > 0 || i === 0 || towers[i - 1].g > 0.3 ? 1 : 0)); t.m.scale.y = Math.max(0.01, t.h * t.g); }); },
    action(a) { if (a === 'moore') P.dbl = 2; if (a === 'fast') P.dbl = 1.5; if (a === 'slow') P.dbl = 3; if (a === 'replay') towers.forEach((t) => (t.g = 0)); upd(); },
    readouts: () => { const pred = 2300 * Math.pow(2, (2024 - 1971) / P.dbl); return [['Fitted doubling time (real chips)', fmt(fitDbl, 2) + ' years'], ['Your doubling time (pink)', fmt(P.dbl, 2) + ' years'], ['Predicted for 2024', (pred >= 1e9 ? fmt(pred / 1e9, 0) + ' billion' : fmt(pred / 1e6, 0) + ' million')], ['Actual 2024 (B200)', '208 billion'], ['Growth 1971 → 2024', '≈ ' + fmt(2.08e11 / 2300 / 1e6, 0) + ' million ×']]; } });
}
