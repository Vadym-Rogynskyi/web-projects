// MRI from the inside: hydrogen nuclei are tiny magnets that precess around the scanner's field B₀ at the Larmor
// frequency f = 42.58 MHz × B₀ (in tesla). A radio pulse tips them over; as they wobble back they broadcast a signal.
// It decays as spins lose step (T₂) and as they relax back along B₀ (T₁). Different tissues have different T₁, T₂ —
// that contrast is the MRI image. A 180° pulse refocuses the spins into an echo.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { B0: 3, T1: 2.5, T2: 0.9, flip: 90, inhom: 0.6, ...params };
  const st = stage(canvas, mode, { clear: 0x070912, cam: { radius: 20, posterRadius: 15, phi: 1.05, theta: 0.5, auto: 0.02 }, hemi: [0xdfe8ff, 0x202030, 1.1], sun: [0xffffff, 1.4, 10, 14, 8] });
  const { scene } = st; const G = 7, N = G * G;
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 18, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x8090b0, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })); scene.add(bore);
  const b0 = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-8, -4, -6), 8, 0x5ab0ff, 0.8, 0.5); scene.add(b0);
  const arrows = []; for (let i = 0; i < N; i++) { const a = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(((i % G) - (G - 1) / 2) * 1.8, -1, (Math.floor(i / G) - (G - 1) / 2) * 1.8), 1.4, 0xffd23a, 0.35, 0.22); scene.add(a); arrows.push({ a, dw: 0 }); }
  const sumA = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0), 4, 0xff5a7a, 0.8, 0.5); scene.add(sumA);
  const pn = panel(2.3, 1.1, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.6, 1.7, -7.5);
  let M = [], t = 0, sig = [], since = 0, lastPulse = '', T = 0;
  function reset() { M = arrows.map((a, i) => { a.dw = (Math.random() - 0.5) * 2; return [0, 0, 1]; }); since = 0; sig = []; }
  function pulse(deg) { const a = deg * Math.PI / 180; M = M.map(([x, y, z]) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]); lastPulse = deg + '°'; if (deg === 90) since = 0; }
  function step(dt) { const w0 = 2 * Math.PI * 0.6; // displayed precession (slowed ~10⁸×)
    M = M.map(([x, y, z], i) => { const w = w0 * (1 + 0.08 * P.inhom * arrows[i].dw); const c = Math.cos(w * dt), s = Math.sin(w * dt); let nx = x * c - y * s, ny = x * s + y * c; const e2 = Math.exp(-dt / P.T2), e1 = Math.exp(-dt / P.T1); return [nx * e2, ny * e2, 1 + (z - 1) * e1]; });
    since += dt; let sx = 0, sy = 0, sz = 0; M.forEach(([x, y, z]) => { sx += x; sy += y; sz += z; }); sx /= N; sy /= N; sz /= N; sig.push(Math.hypot(sx, sy)); if (sig.length > 300) sig.shift();
    M.forEach(([x, y, z], i) => { const v = new THREE.Vector3(x, z, y); const L = v.length(); arrows[i].a.setDirection(L > 1e-6 ? v.normalize() : new THREE.Vector3(0, 1, 0)); arrows[i].a.setLength(0.4 + 1.2 * L, 0.35, 0.22); });
    const sv = new THREE.Vector3(sx, sz, sy); const sl = sv.length(); sumA.setDirection(sl > 1e-6 ? sv.clone().normalize() : new THREE.Vector3(0, 1, 0)); sumA.setLength(0.6 + 4 * sl, 0.8, 0.5);
    const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,10,20,0.85)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#ff5a7a'; g.lineWidth = 3; g.beginPath(); sig.forEach((v, k) => { const X = 8 + k / 299 * (W - 16), Y = H - 10 - v * (H - 46) * Math.abs(Math.cos(k * 0.35)); k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.fillStyle = '#dfe6ff'; g.font = '600 22px Inter, sans-serif'; g.fillText('Received signal', 12, 26); pn.refresh(); }
  reset(); if (mode === 'poster') { pulse(90); for (let k = 0; k < 40; k++) step(0.02); } else step(0.01);
  return sim({ st, P, step(dt) { if (mode === 'poster') return; T += dt; if (T > 6) { T = 0; pulse(P.flip); } step(dt); },
    action(a) { if (a === 'p90') { pulse(90); T = 0; } if (a === 'p180') pulse(180); if (a === 'fat') { P.T1 = 0.4; P.T2 = 0.15; } if (a === 'water') { P.T1 = 4; P.T2 = 2; } if (a === 'brain') { P.T1 = 1.2; P.T2 = 0.4; } if (a === 'reset') reset(); },
    readouts: () => { let sx = 0, sy = 0, sz = 0; M.forEach(([x, y, z]) => { sx += x; sy += y; sz += z; }); return [['Field B₀', fmt(P.B0, 1) + ' T'], ['Larmor frequency', fmt(42.58 * P.B0, 1) + ' MHz'], ['Transverse signal |Mxy|', fmt(Math.hypot(sx, sy) / N, 3)], ['Longitudinal Mz', fmt(sz / N, 3)], ['T₁ · T₂ (display seconds)', fmt(P.T1, 2) + ' · ' + fmt(P.T2, 2)], ['Last pulse', lastPulse || '—']]; } });
}
