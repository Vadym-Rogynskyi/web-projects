// Hamming Code — four data bits protected by three parity bits. Each parity bit checks a different overlapping set
// (the three circles). If noise flips any single bit, the pattern of failed checks (the syndrome) points straight at
// it, and the receiver fixes it. Richard Hamming invented this in 1950 out of frustration with crashing computers.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
// positions 1..7: p1 p2 d1 p4 d2 d3 d4 ; circle membership for p1:{1,3,5,7} p2:{2,3,6,7} p4:{4,5,6,7}
const SPOT = { 1: [-2.6, 1.4], 2: [2.6, 1.4], 4: [0, -3], 3: [0, 2.2], 5: [-1.6, -0.9], 6: [1.6, -0.9], 7: [0, 0] };
export async function create(canvas, { params, mode }) {
  const P = { data: 11, flip: 5, ...params };
  const st = stage(canvas, mode, { clear: 0x06070d, cam: { radius: 16, posterRadius: 13.5, phi: 0.6, theta: 0.0, target: [0, 0, 0], auto: 0.0 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 5, 15, 8] });
  const { scene } = st; const CC = [[-1.3, 0.75, 0xff5a7a], [1.3, 0.75, 0x5ab0ff], [0, -1.5, 0x5affa0]];
  const rings = CC.map(([x, z, c]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3, 0.1, 10, 96), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, -z); scene.add(m); return m; });
  const bitsM = {}; for (let i = 1; i <= 7; i++) { const [x, z] = SPOT[i]; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 32), new THREE.MeshStandardMaterial({ color: 0x333, roughness: 0.3 })); m.position.set(x, 0, -z); scene.add(m); const l = label('', { size: 0.5, color: '#fff' }); l.position.set(x, 1.1, -z); scene.add(l); const l2 = label([0, 'p1', 'p2', 'd1', 'p4', 'd2', 'd3', 'd4'][i], { size: 0.3, color: '#aab' }); l2.position.set(x, 0.3, -z + 1.05); scene.add(l2); bitsM[i] = { m, l }; }
  let code = [], recv = [], fixedPos = 0, phase = 0, t = 0;
  function encode() { const d = Math.round(P.data); const [d1, d2, d3, d4] = [(d >> 3) & 1, (d >> 2) & 1, (d >> 1) & 1, d & 1]; code = [0, d1 ^ d2 ^ d4, d1 ^ d3 ^ d4, d1, d2 ^ d3 ^ d4, d2, d3, d4]; recv = code.slice(); const f = Math.round(P.flip); if (f > 0) recv[f] ^= 1; fixedPos = 0; phase = 0; t = 0; }
  const syndrome = () => { const s1 = recv[1] ^ recv[3] ^ recv[5] ^ recv[7], s2 = recv[2] ^ recv[3] ^ recv[6] ^ recv[7], s4 = recv[4] ^ recv[5] ^ recv[6] ^ recv[7]; return [s1, s2, s4, s1 + 2 * s2 + 4 * s4]; };
  function draw() { const [s1, s2, s4, pos] = syndrome(); for (let i = 1; i <= 7; i++) { const b = bitsM[i]; const v = phase >= 2 && i === fixedPos ? code[i] : recv[i]; const bad = phase >= 1 && i === pos && pos > 0; b.m.material.color.set(bad ? 0xff3a3a : v ? 0xffd23a : 0x2a2e3a); b.m.material.emissive = new THREE.Color(v ? 0x443300 : 0); b.m.position.y = bad ? 0.6 + Math.sin(t * 8) * 0.2 : 0; b.l.set(String(v)); }
    [s1, s2, s4].forEach((s, k) => { rings[k].material.emissiveIntensity = phase >= 1 && s ? 0.6 + 0.4 * Math.sin(t * 8) : 0.15; rings[k].scale.setScalar(phase >= 1 && s ? 1.03 : 1); }); }
  encode(); if (mode === 'poster') phase = 1;
  return sim({ st, P, set() { encode(); },
    step(dt) { t += dt; if (mode !== 'poster') { if (phase === 0 && t > 1.5) phase = 1; if (phase === 1 && t > 4) { const [, , , pos] = syndrome(); fixedPos = pos; phase = 2; } if (phase === 2 && t > 7) { P.flip = 1 + Math.floor(Math.random() * 7); P.data = Math.floor(Math.random() * 16); encode(); } } draw(); },
    action(a) { if (a === 'noerr') P.flip = 0; if (a === 'random') P.flip = 1 + Math.floor(Math.random() * 7); if (a === 'newdata') P.data = Math.floor(Math.random() * 16); encode(); },
    readouts: () => { const [s1, s2, s4, pos] = syndrome(); const d = Math.round(P.data); return [['Data bits', d.toString(2).padStart(4, '0') + ' (' + d + ')'], ['Sent codeword (1–7)', code.slice(1).join('')], ['Received', recv.slice(1).join('')], ['Syndrome (p4 p2 p1)', '' + s4 + s2 + s1 + (pos ? ' → bit ' + pos + ' flipped' : ' → no error')], ['Status', phase >= 2 ? (pos ? 'corrected ✓' : 'clean ✓') : phase === 1 ? 'checking parity…' : 'receiving…']]; } });
}
