// Quantum teleportation with three qubits, simulated exactly. Alice holds a qubit in a random state (left Bloch sphere);
// she and Bob share an entangled pair. Alice entangles her qubit with her half, measures both, and phones Bob two
// classical bits. Bob applies X and/or Z and his qubit becomes the original state — which Alice's copy has lost.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05050d, cam: { radius: 21, posterRadius: 18, phi: 1.2, theta: 0, auto: 0.0, target: [0, 1, 0] }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.1, 5, 12, 10] });
  const { scene } = st; const X0 = [-9, -3, 9]; const NAMES = ['q0: Alice\'s message', 'q1: Alice\'s half', 'q2: Bob\'s half'];
  const spheres = X0.map((x, i) => { const g = new THREE.Group(); g.position.set(x, 2, 0); g.add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 24), new THREE.MeshStandardMaterial({ color: 0x3a4a8a, transparent: true, opacity: 0.18, depthWrite: false }))); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(2.2, 12, 6)), new THREE.LineBasicMaterial({ color: 0x3a4a7a, transparent: true, opacity: 0.4 }))); const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 2.2, [0xffd23a, 0x9a9ab0, 0x5ad0ff][i], 0.5, 0.3); g.add(arrow); const l = label(NAMES[i], { size: 0.6, color: '#dfe6ff' }); l.position.y = 3.2; g.add(l); scene.add(g); return { g, arrow }; });
  const step0 = label('', { size: 0.9, color: '#ffe08a' }); step0.position.set(0, -2.6, 0); scene.add(step0); const bits = label('', { size: 1, color: '#6aff9a' }); bits.position.set(3, 6.5, 0); scene.add(bits);
  // state vector of 3 qubits: 8 complex amps, index = q0*4 + q1*2 + q2
  let s, phase, tt, target, m0, m1, fid = 0;
  const c = (re, im = 0) => [re, im], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const bit = (i, q) => (i >> (2 - q)) & 1;
  function gate1(q, U) { const n = s.map((x) => x.slice()); for (let i = 0; i < 8; i++) if (!bit(i, q)) { const j = i | (1 << (2 - q)); const a = s[i], b = s[j]; n[i] = add(mul(U[0], a), mul(U[1], b)); n[j] = add(mul(U[2], a), mul(U[3], b)); } s = n; }
  function cnot(cq, tq) { const n = s.map((x) => x.slice()); for (let i = 0; i < 8; i++) if (bit(i, cq)) n[i] = s[i ^ (1 << (2 - tq))]; s = n; }
  const H = [c(Math.SQRT1_2), c(Math.SQRT1_2), c(Math.SQRT1_2), c(-Math.SQRT1_2)], Xg = [c(0), c(1), c(1), c(0)], Zg = [c(1), c(0), c(0), c(-1)];
  function measure(q) { let p1 = 0; for (let i = 0; i < 8; i++) if (bit(i, q)) p1 += s[i][0] ** 2 + s[i][1] ** 2; const r = Math.random() < p1 ? 1 : 0; const nrm = Math.sqrt(r ? p1 : 1 - p1); s = s.map((a, i) => (bit(i, q) === r ? [a[0] / nrm, a[1] / nrm] : c(0))); return r; }
  function bloch(q) { // reduced density matrix of qubit q
    let r00 = 0, r11 = 0, r01 = c(0); for (let i = 0; i < 8; i++) { const a = s[i]; const p = a[0] ** 2 + a[1] ** 2; bit(i, q) ? (r11 += p) : (r00 += p); if (!bit(i, q)) { const j = i | (1 << (2 - q)); const b = s[j]; r01 = add(r01, [a[0] * b[0] + a[1] * b[1], a[1] * b[0] - a[0] * b[1]]); } } return [2 * r01[0], -2 * r01[1], r00 - r11]; }
  function newRun() { const th = Math.acos(2 * Math.random() - 1), ph = Math.random() * 6.283; target = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]; s = Array.from({ length: 8 }, () => c(0)); s[0] = c(Math.cos(th / 2)); s[4] = c(Math.sin(th / 2) * Math.cos(ph), Math.sin(th / 2) * Math.sin(ph)); phase = 0; tt = 0; bits.set(''); fid = 0; }
  const STEPS = ['1. Alice\'s qubit holds an unknown state', '2. Share an entangled pair: H on q1, CNOT q1→q2', '3. Alice: CNOT q0→q1', '4. Alice: Hadamard on q0', '5. Alice measures q0 and q1', '6. Two classical bits travel to Bob', '7. Bob applies X^m1 then Z^m0', '8. Bob now holds the original state'];
  function advance() { if (phase === 1) { gate1(1, H); cnot(1, 2); } if (phase === 2) cnot(0, 1); if (phase === 3) gate1(0, H); if (phase === 4) { m0 = measure(0); m1 = measure(1); } if (phase === 5) bits.set(`☎  m0 = ${m0}, m1 = ${m1}`); if (phase === 6) { if (m1) gate1(2, Xg); if (m0) gate1(2, Zg); } if (phase === 7) { const b = bloch(2); fid = (1 + b[0] * target[0] + b[1] * target[1] + b[2] * target[2]) / 2; } }
  function draw() { spheres.forEach((sp, q) => { const b = bloch(q); const v = new THREE.Vector3(b[0], b[2], -b[1]); const len = v.length(); sp.arrow.setLength(Math.max(0.05, len * 2.2), 0.5 * Math.max(0.2, len), 0.3); if (len > 1e-3) sp.arrow.setDirection(v.normalize()); }); step0.set(STEPS[phase]); }
  newRun(); if (mode === 'poster') { for (phase = 1; phase <= 6; phase++) advance(); phase = 7; advance(); } draw();
  return sim({ st, P, step(dt) { if (mode === 'poster') return; tt += dt * P.speed; if (tt > 2.2) { tt = 0; if (phase < 7) { phase++; advance(); } else newRun(); draw(); } },
    action(a) { if (a === 'new') { newRun(); draw(); } if (a === 'step') { tt = 0; if (phase < 7) { phase++; advance(); } else newRun(); draw(); } if (a === 'slow') P.speed = 0.4; if (a === 'fast') P.speed = 2.5; },
    readouts: () => [['Step', String(phase + 1) + ' / 8'], ['Target state (x, y, z)', target.map((v) => fmt(v, 2)).join(', ')], ['Measured bits', phase >= 4 ? `${m0}, ${m1}` : '—'], ['Bob\'s fidelity', phase >= 7 ? fmt(fid * 100, 1) + '%' : '—'], ['Faster than light?', 'no — needs the 2 classical bits'], ['Arrow length', '1 = pure, 0 = fully entangled']] });
}
