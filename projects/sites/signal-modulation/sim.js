// Signal Modulation — radios carry bits by changing a carrier wave: its amplitude (ASK), frequency (FSK), phase
// (PSK) or amplitude and phase together (QAM). The constellation shows received symbols scattered by noise; when the
// dots blur across decision boundaries, bits are lost. Error rates here are measured from simulated noisy symbols.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const MODES = ['BPSK', 'QPSK', '16-QAM', '64-QAM'];
function consts(k) { if (k === 0) return [[-1, 0], [1, 0]]; if (k === 1) return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * Math.SQRT1_2, b * Math.SQRT1_2]); const m = k === 2 ? 4 : 8, pts = []; const sc = Math.sqrt(2 * (m * m - 1) / 3); for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) pts.push([(2 * i - m + 1) / sc, (2 * j - m + 1) / sc]); return pts; }
export async function create(canvas, { params, mode }) {
  const P = { mod: 2, snr: 18, speed: 3, ...params };
  const st = stage(canvas, mode, { clear: 0x05070c, cam: { radius: 22, posterRadius: 18, phi: 1.2, theta: 0.35, target: [3, 1, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const grid = new THREE.GridHelper(8, 8, 0x445, 0x223); grid.rotation.x = Math.PI / 2; grid.position.set(7, 2, 0); scene.add(grid);
  const lb = label('Constellation (I/Q)', { size: 0.5, color: '#c8d0ff' }); lb.position.set(7, 6.6, 0); scene.add(lb);
  const ideal = new THREE.InstancedMesh(new THREE.RingGeometry(0.12, 0.17, 20), new THREE.MeshBasicMaterial({ color: 0xffd23a, side: THREE.DoubleSide }), 64); ideal.position.set(7, 2, 0.05); scene.add(ideal);
  const NS = 1500, rx = new THREE.InstancedMesh(new THREE.CircleGeometry(0.045, 8), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NS); rx.position.set(7, 2, 0.02); rx.frustumCulled = false; scene.add(rx);
  const wave = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x4affe0 })); wave.frustumCulled = false; scene.add(wave);
  const wl = label('Carrier wave (time →)', { size: 0.5, color: '#c8d0ff' }); wl.position.set(-6, 5, 0); scene.add(wl);
  let pts, buf = [], idx = 0, err = 0, tot = 0, syms = [], t = 0; const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const g = () => { let u = 0; for (let i = 0; i < 12; i++) u += Math.random(); return u - 6; };
  function setup() { pts = consts(Math.round(P.mod)); ideal.count = pts.length; pts.forEach(([x, y], i) => { m4.makeTranslation(x * 3.2, y * 3.2, 0); ideal.setMatrixAt(i, m4); }); ideal.instanceMatrix.needsUpdate = true; buf = []; err = 0; tot = 0; syms = []; }
  function send(n) { const bps = Math.log2(pts.length), es = 1, sig = Math.sqrt(es / (2 * 10 ** (P.snr / 10))); for (let k = 0; k < n; k++) { const s = Math.floor(Math.random() * pts.length); const [x, y] = pts[s]; const r = [x + g() * sig, y + g() * sig]; let best = 0, bd = Infinity; pts.forEach(([a, b], i) => { const d = (a - r[0]) ** 2 + (b - r[1]) ** 2; if (d < bd) { bd = d; best = i; } }); tot += bps; if (best !== s) err += Math.max(1, Math.round(bps / 3)); buf.push([r[0], r[1], best !== s]); if (buf.length > NS) buf.shift(); syms.push(s); if (syms.length > 16) syms.shift(); } }
  function drawWave() { const p = []; const n = syms.length; for (let i = 0; i <= 640; i++) { const u = i / 640 * n, k = Math.min(n - 1, Math.floor(u)); const [I, Qv] = pts[syms[k] ?? 0]; const ph = u * 2 * Math.PI * 3 - t * 6; p.push(new THREE.Vector3(-14 + i / 640 * 16, 1.5 + 2.2 * (I * Math.cos(ph) - Qv * Math.sin(ph)), 0)); } wave.geometry.dispose(); wave.geometry = new THREE.BufferGeometry().setFromPoints(p); }
  setup(); send(mode === 'poster' ? NS : 300);
  function drawPts() { buf.forEach(([x, y, bad], i) => { m4.makeTranslation(Math.max(-4, Math.min(4, x * 3.2)), Math.max(-4, Math.min(4, y * 3.2)), 0); rx.setMatrixAt(i, m4); col.set(bad ? 0xff3a5a : 0x7affe0); rx.setColorAt(i, col); }); rx.count = buf.length; rx.instanceMatrix.needsUpdate = true; if (rx.instanceColor) rx.instanceColor.needsUpdate = true; }
  drawPts(); drawWave();
  return sim({ st, P, set(k) { if (k === 'mod') setup(); if (k === 'snr') { err = 0; tot = 0; } },
    step(dt) { t += dt; if (mode !== 'poster') send(Math.ceil(P.speed * 10 * dt * 10)); drawPts(); drawWave(); },
    action(a) { const m = { bpsk: 0, qpsk: 1, qam16: 2, qam64: 3 }[a]; if (m !== undefined) { P.mod = m; setup(); } if (a === 'noisy') { P.snr = 8; err = 0; tot = 0; } if (a === 'clean') { P.snr = 28; err = 0; tot = 0; } },
    readouts: () => { const n = pts.length; return [['Modulation', MODES[Math.round(P.mod)]], ['Bits per symbol', String(Math.log2(n))], ['Signal-to-noise', fmt(P.snr, 1) + ' dB'], ['Measured bit error rate', tot ? (err / tot < 1e-4 ? '< 0.01%' : fmt(err / tot * 100, 2) + '%') : '—'], ['Trade-off', 'more bits per symbol need more SNR']]; } });
}
