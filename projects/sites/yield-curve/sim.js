// Yield Curve — interest rates on government bonds from 3 months to 30 years. Normally longer loans pay more (an
// upward curve). When short rates rise above long ones the curve "inverts", which has preceded most US recessions
// since the 1960s. The surface shows the curve morphing through a stylised cycle (Nelson–Siegel shapes), not real data.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, scene: -1, ...params };
  const st = stage(canvas, mode, { clear: 0x07080f, cam: { radius: 38, posterRadius: 30, phi: 1.05, theta: -0.65, target: [0, 4, 0], auto: 0.015 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; const MAT = [0.25, 0.5, 1, 2, 3, 5, 7, 10, 20, 30], T = 120; // months of history
  const ns = (m, L, S, C, tau = 2) => { const x = m / tau, f = (1 - Math.exp(-x)) / x; return L + S * f + C * (f - Math.exp(-x)); };
  const phase = (t) => { const p = ((t % 120) + 120) % 120 / 120 * Math.PI * 2; return [3.5 + 1.0 * Math.sin(p + 1), -2.2 * Math.cos(p), 1.2 * Math.sin(2 * p)]; }; // level, slope, curvature over a 10-year cycle
  const PRE = [[3.5, -2.5, 0.5, 'Normal (upward)'], [4.2, 0.0, 0.8, 'Flat'], [4.6, 1.6, -0.5, 'Inverted'], [2.5, -2.8, 1.5, 'Steep (after rate cuts)']];
  const ax = axes({ x: [0, 9, 'Maturity'], y: [0, 7, 'Yield %'], z: [0, T, 'Months ago'], size: [24, 12, 18], fmtX: (v) => ['3m', '6m', '1y', '2y', '3y', '5y', '7y', '10y', '20y', '30y'][v] || '' }); scene.add(ax.group);
  const geo = new THREE.PlaneGeometry(1, 1, 9, T - 1), pa = geo.attributes.position, col = new Float32Array(pa.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const surf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, transparent: true, opacity: 0.85 })); scene.add(surf);
  let now = 0, cur = null; const c = new THREE.Color(); const lbl = label('', { size: 0.9, color: '#ffd27a', align: 'left' }); scene.add(lbl);
  const curveAt = (t) => { const [L, S, C] = Math.round(P.scene) >= 0 ? PRE[Math.round(P.scene)] : phase(t); return MAT.map((m) => Math.max(0.05, ns(m, L, S, C))); };
  function draw() {
    for (let j = 0; j < T; j++) { const y = curveAt(now - j); for (let i = 0; i < 10; i++) { const k = j * 10 + i, p = ax.map(i, y[i], j); pa.setXYZ(k, p.x, p.y, p.z); const inv = y[7] - y[3]; c.setHSL(inv < 0 ? 0.0 : 0.55, 0.7, 0.35 + y[i] / 14); col.set([c.r, c.g, c.b], k * 3); } }
    pa.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    const y = curveAt(now); if (cur) scene.remove(cur); cur = tube(y.map((v, i) => ax.map(i, v, 0).add(new THREE.Vector3(0, 0.12, 0))), 0xffd27a, 0.12, { glow: 0.8 }); scene.add(cur);
    lbl.set((y[7] - y[3] < 0 ? 'Inverted' : 'Normal') + ': 10y − 2y = ' + fmt(y[7] - y[3], 2) + '%'); lbl.position.copy(ax.map(9, y[9], 0)).add(new THREE.Vector3(0.6, 0.6, 0));
  }
  draw(); let acc = 0;
  return sim({ st, P, set() { draw(); },
    action(a) { const m = { normal: 0, flat: 1, inverted: 2, steep: 3, cycle: -1 }[a]; if (m !== undefined) { P.scene = m; draw(); } },
    step(dt) { if (mode === 'poster' || Math.round(P.scene) >= 0) return; acc += dt * 6 * P.speed; if (acc >= 1) { now += Math.floor(acc); acc %= 1; draw(); } },
    readouts: () => { const y = curveAt(now); return [['Shape', Math.round(P.scene) >= 0 ? PRE[Math.round(P.scene)][3] : 'Stylised cycle'], ['3-month yield', fmt(y[0], 2) + '%'], ['2-year / 10-year', fmt(y[3], 2) + '% / ' + fmt(y[7], 2) + '%'], ['10y − 2y spread', fmt(y[7] - y[3], 2) + '%'], ['Signal', y[7] - y[3] < 0 ? 'inverted: often seen before recessions' : 'normal']]; } });
}
