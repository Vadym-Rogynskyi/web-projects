// Phase Diagram — pick a temperature and pressure and see whether water or carbon dioxide is solid, liquid, gas or
// supercritical fluid. The boundaries run through the real triple and critical points (water 273.16 K / 611.7 Pa and
// 647.1 K / 22.06 MPa; CO₂ 216.6 K / 518 kPa and 304.1 K / 7.38 MPa), with simplified curves between them.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
const S = [{ name: 'Water (H₂O)', tp: [273.16, 611.657], cp: [647.1, 22.064e6], sub: [-6140], melt: -1.35e7, T: [180, 700] }, { name: 'Carbon dioxide (CO₂)', tp: [216.58, 518e3], cp: [304.13, 7.3773e6], sub: [-3134], melt: 4.5e6, T: [150, 360] }];
function phase(s, T, Pa) { const [Tt, Pt] = s.tp, [Tc, Pc] = s.cp; if (T >= Tc && Pa >= Pc) return 'supercritical';
  const b = Math.log(Pc / Pt) / (1 / Tt - 1 / Tc), pv = Pt * Math.exp(-b * (1 / T - 1 / Tt)), ps = Pt * Math.exp(s.sub[0] * (1 / T - 1 / Tt)), pm = Pt + s.melt * (T - Tt);
  if (T < Tt) { if (Pa < ps) return 'gas'; return s.melt < 0 && Pa > pm ? 'liquid' : 'solid'; }
  if (s.melt > 0 && Pa > pm) return 'solid'; if (T >= Tc) return 'gas'; return Pa > pv ? 'liquid' : 'gas'; }
export async function create(canvas, { params, mode }) {
  const P = { sub: 0, temp: 300, logp: 5, ...params };
  const st = stage(canvas, mode, { clear: 0x080a10, cam: { radius: 26, posterRadius: 22, phi: 1.3, theta: 0.3, target: [3, 0, 0], auto: 0.01 }, hemi: [0xffffff, 0x303040, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const pn = panel(13, 11, 720); pn.position.set(-4, 0, 0); pn.rotation.y = 0.2; scene.add(pn);
  const n = 5, NM = n * n * n, mol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 14, 10), new THREE.MeshStandardMaterial({ color: 0x5ab0ff, roughness: 0.25 }), NM); mol.frustumCulled = false; scene.add(mol);
  const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(6, 6, 6)), new THREE.LineBasicMaterial({ color: 0x5a6a8a })); cage.position.set(9, 0, 0); scene.add(cage);
  const mp = []; for (let i = 0; i < NM; i++) mp.push({ home: new THREE.Vector3(i % n - 2, Math.floor(i / n) % n - 2, Math.floor(i / 25) - 2).multiplyScalar(1.05), p: new THREE.Vector3(), v: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5) }); mp.forEach((m) => m.p.copy(m.home));
  const sp = () => S[Math.round(P.sub)]; let ph = 'gas';
  const LP = [0, 9]; const map = (s, T, lp, W, H, x0, y0) => [x0 + (T - s.T[0]) / (s.T[1] - s.T[0]) * W, y0 - (lp - LP[0]) / (LP[1] - LP[0]) * H];
  function drawPanel() { const s = sp(), g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); const x0 = 80, y0 = H - 70, w = W - 110, h = H - 130; const img = g.createImageData(w, h); const COL = { solid: [90, 140, 255], liquid: [60, 200, 200], gas: [255, 170, 90], supercritical: [200, 120, 255] };
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const T = s.T[0] + i / w * (s.T[1] - s.T[0]), lp = LP[1] - j / h * (LP[1] - LP[0]); const c = COL[phase(s, T, 10 ** lp)]; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const k = ((j + a) * w + i + b) * 4; img.data[k] = c[0] * 0.55; img.data[k + 1] = c[1] * 0.55; img.data[k + 2] = c[2] * 0.55; img.data[k + 3] = 235; } }
    g.fillStyle = 'rgba(12,14,22,0.92)'; g.fillRect(0, 0, W, H); g.putImageData(img, x0, y0 - h); g.fillStyle = '#e8ecff'; g.font = '700 30px Inter, sans-serif'; g.fillText(s.name, 24, 44); g.font = '22px Inter, sans-serif';
    g.fillText('Temperature (K) →', x0 + w - 200, y0 + 50); for (let lp = 0; lp <= 9; lp += 3) { const [, y] = map(s, s.T[0], lp, w, h, x0, y0); g.fillText(lp === 5 ? '1 bar' : '10^' + lp + ' Pa', 4, y + 6); }
    for (let T = Math.ceil(s.T[0] / 100) * 100; T <= s.T[1]; T += 100) { const [x] = map(s, T, 0, w, h, x0, y0); g.fillText(String(T), x - 18, y0 + 26); }
    g.font = '700 26px Inter, sans-serif'; g.fillStyle = '#fff'; [['solid', s.T[0] + 0.08 * (s.T[1] - s.T[0]), 7.5], ['gas', s.T[0] + 0.6 * (s.T[1] - s.T[0]), 1.5]].forEach(([t, T, lp]) => { const [x, y] = map(s, T, lp, w, h, x0, y0); g.fillText(t, x, y); });
    [s.tp, s.cp].forEach(([T, p], i) => { const [x, y] = map(s, T, Math.log10(p), w, h, x0, y0); g.fillStyle = i ? '#ff7aff' : '#ffffff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.font = '20px Inter, sans-serif'; g.fillText(i ? 'critical point' : 'triple point', x + 10, y - 10); });
    const [mx, my] = map(s, P.temp, P.logp, w, h, x0, y0); g.strokeStyle = '#ffe14a'; g.lineWidth = 5; g.beginPath(); g.arc(mx, my, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(mx - 24, my); g.lineTo(mx + 24, my); g.moveTo(mx, my - 24); g.lineTo(mx, my + 24); g.stroke(); pn.refresh(); }
  function upd() { const s = sp(); P.temp = Math.min(s.T[1], Math.max(s.T[0], P.temp)); ph = phase(s, P.temp, 10 ** P.logp); drawPanel(); }
  upd(); const m4 = new THREE.Matrix4(); const COLS = { solid: 0x5a8aff, liquid: 0x3ad0d0, gas: 0xffaa5a, supercritical: 0xc87aff };
  function step(dt) { const c = new THREE.Vector3(9, 0, 0); mol.material.color.set(COLS[ph]); const T = P.temp / 300;
    mp.forEach((m, i) => { if (ph === 'solid') { m.p.lerp(m.home, Math.min(1, dt * 4)); m.p.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.06 * T)); }
      else { const lim = ph === 'liquid' ? 2.8 : 2.8; m.v.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(dt * 10 * T)); if (ph === 'liquid') { m.v.y -= dt * 6; m.v.multiplyScalar(0.92); } if (ph === 'supercritical') m.v.multiplyScalar(0.97); m.v.clampLength(0, ph === 'gas' ? 6 * Math.sqrt(T) : 3); m.p.addScaledVector(m.v, dt);
        ['x', 'y', 'z'].forEach((a) => { if (m.p[a] > lim) { m.p[a] = lim; m.v[a] *= -1; } if (m.p[a] < -lim) { m.p[a] = -lim; m.v[a] *= -0.6; } }); if (ph === 'liquid' && m.p.y > -2.8 + 3.2) m.v.y -= dt * 20; }
      m4.makeTranslation(m.p.x + c.x, m.p.y, m.p.z); mol.setMatrixAt(i, m4); }); mol.instanceMatrix.needsUpdate = true; }
  for (let i = 0; i < 60; i++) step(0.03);
  return sim({ st, P, set() { upd(); },
    step(dt) { step(dt); },
    action(a) { if (a === 'water') { P.sub = 0; P.temp = 300; P.logp = 5; } if (a === 'co2') { P.sub = 1; P.temp = 195; P.logp = 5; } if (a === 'super') { const s = sp(); P.temp = s.cp[0] * 1.08; P.logp = Math.log10(s.cp[1]) + 0.4; } if (a === 'space') { P.logp = 1; } upd(); },
    readouts: () => [['Substance', sp().name], ['Temperature', fmt(P.temp, 0) + ' K (' + fmt(P.temp - 273.15, 0) + ' °C)'], ['Pressure', (10 ** P.logp >= 1e6 ? fmt(10 ** P.logp / 1e6, 2) + ' MPa' : fmt(10 ** P.logp / 1e3, 2) + ' kPa')], ['Phase', ph]] });
}
