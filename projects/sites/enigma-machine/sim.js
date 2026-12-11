// The Enigma machine (Enigma I, rotors I–II–III, reflector B). Each key press first steps the rotors like an odometer
// (with the famous double-step), then the signal runs right-to-left through the three rotors, bounces off the reflector
// and runs back by a different path to light a lamp. Because the rotors move every key, the same letter encrypts
// differently each time — and no letter ever encrypts to itself, the flaw Bletchley Park exploited.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet } from '../kit/four.js';
import { label } from '../kit/chart.js';
const ROT = [['EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q'], ['AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E'], ['BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V']], REF = 'YRUHQSLDPXNGOKMIEBFZCWVJAT', A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const MSG = ['ATTACKATDAWN', 'WEATHERREPORT', 'HELLOVADYM', 'ENIGMAMACHINE'];
export async function create(canvas, { params, mode }) {
  const P = { speed: 1.2, msg: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x0d0b09, cam: { radius: 20, posterRadius: 16, phi: 1.2, theta: 0.35, target: [0, 1, 0], auto: 0.01 }, hemi: [0xfff4e0, 0x302820, 1.1], sun: [0xffffff, 1.4, 8, 14, 10] });
  const { scene } = st; const RR = 3, X = [4.5, 1.5, -1.5, -4.5]; // right rotor, middle, left, reflector (x positions)
  function letterTex() { const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#2a241c'; g.fillRect(0, 0, 2048, 128); g.fillStyle = '#f2e6c8'; g.font = '700 64px Georgia, serif'; g.textAlign = 'center'; for (let i = 0; i < 26; i++) g.fillText(A[i], (i + 0.5) / 26 * 2048, 86); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const tex = letterTex(); const rotors = [0, 1, 2].map((k) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, 1.2, 52, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide })); m.rotation.z = Math.PI / 2; g.add(m); [-0.6, 0.6].forEach((dx) => { const d = new THREE.Mesh(new THREE.CircleGeometry(RR, 52), new THREE.MeshStandardMaterial({ color: 0x3a3228, roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })); d.rotation.y = Math.PI / 2; d.position.x = dx; g.add(d); }); g.position.x = X[k]; scene.add(g); return g; });
  const refl = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, 0.5, 52), new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.6 })); refl.rotation.z = Math.PI / 2; refl.position.x = X[3]; scene.add(refl);
  const path = edgeSet(40, 0.07, new THREE.MeshStandardMaterial({ emissiveIntensity: 0.7 })); scene.add(path.mesh);
  const inL = label('', { size: 0.8, color: '#ffd23a' }), outL = label('', { size: 0.8, color: '#ff6a4a' }), msgL = label('', { size: 0.6, color: '#f2e6c8' }), ctL = label('', { size: 0.6, color: '#ff9a7a', font: 'monospace' }); inL.position.set(9.5, 1, 0); outL.position.set(9.5, -1.6, 0); msgL.position.set(0, -5.2, 0); ctL.position.set(0, -6.1, 0); scene.add(inL, outL, msgL, ctL);
  let pos = [0, 0, 0], idx = 0, T = 0, cipher = '', last = null;
  const contact = (x, letterIdx, rotPos, side) => { const a = ((letterIdx - rotPos) % 26 + 26) % 26; const th = (a + 0.5) / 26 * Math.PI * 2; return [x + side, Math.cos(th) * RR * 0.8, Math.sin(th) * RR * 0.8]; };
  function stepRotors() { const R = pos; const atNotchR = A[R[0]] === ROT[2][1], atNotchM = A[R[1]] === ROT[1][1]; if (atNotchM) { R[1] = (R[1] + 1) % 26; R[2] = (R[2] + 1) % 26; } else if (atNotchR) R[1] = (R[1] + 1) % 26; R[0] = (R[0] + 1) % 26; }
  function enc(ch) { stepRotors(); let c = A.indexOf(ch); const trace = []; const order = [2, 1, 0]; // wiring index: rotor III (right), II, I
    for (let k = 0; k < 3; k++) { const w = ROT[order[k]][0], p = pos[k]; trace.push(contact(X[k], c + p, p, 0.65)); c = (A.indexOf(w[(c + p) % 26]) - p + 26) % 26; trace.push(contact(X[k], c + p, p, -0.65)); }
    trace.push([X[3] + 0.3, ...contact(0, c, 0, 0).slice(1)]); c = A.indexOf(REF[c]); trace.push([X[3] + 0.3, ...contact(0, c, 0, 0).slice(1)]);
    for (let k = 2; k >= 0; k--) { const w = ROT[order[k]][0], p = pos[k]; trace.push(contact(X[k], c + p, p, -0.65)); c = (w.indexOf(A[(c + p) % 26]) - p + 26) % 26; trace.push(contact(X[k], c + p, p, 0.65)); }
    return { out: A[c], trace }; }
  function show() { rotors.forEach((g, k) => (g.rotation.x = -pos[k] / 26 * Math.PI * 2)); if (!last) return; const tr = last.trace; let e = 0; const ent = [8, 0, 0]; path.set(e++, ent, [X[0] + 0.65, tr[0][1], tr[0][2]], 0xffd23a); for (let i = 0; i < tr.length - 1; i++) { const a = tr[i], b = tr[i + 1]; const back = i >= 7; path.set(e++, [a[0], a[1], a[2]], [b[0], b[1], b[2]], back ? 0xff6a4a : 0xffd23a); } path.set(e++, tr[tr.length - 1], [8, -2, 0], 0xff6a4a); path.done(e); }
  function press() { const m = MSG[Math.round(P.msg)]; if (idx >= m.length) { idx = 0; pos = [0, 0, 0]; cipher = ''; } const ch = m[idx++]; last = enc(ch); last.in = ch; cipher += last.out; inL.set('key ' + ch); outL.set('lamp ' + last.out); msgL.set('Plain:  ' + m.slice(0, idx)); ctL.set('Cipher: ' + cipher); show(); }
  press(); if (mode === 'poster') for (let k = 0; k < 5; k++) press();
  let key = Math.round(P.msg);
  return sim({ st, P, step(dt) { if (Math.round(P.msg) !== key) { key = Math.round(P.msg); idx = 0; pos = [0, 0, 0]; cipher = ''; } if (mode === 'poster') return; T += dt * P.speed; if (T > 1) { T = 0; press(); } },
    action(a) { if (a === 'next') P.msg = (Math.round(P.msg) + 1) % MSG.length; if (a === 'fast') P.speed = 5; if (a === 'slow') P.speed = 0.5; if (a === 'press') press(); if (a === 'reset') { idx = 0; pos = [0, 0, 0]; cipher = ''; } },
    readouts: () => [['Rotor windows (L M R)', A[pos[2]] + ' ' + A[pos[1]] + ' ' + A[pos[0]]], ['Key → lamp', last ? last.in + ' → ' + last.out : '—'], ['Ciphertext', cipher || '—'], ['Never maps to itself', 'reflector design (a weakness)'], ['Settings', 'Enigma I · rotors I-II-III · reflector B · rings AAA'], ['Key space (with plugboard)', '≈ 1.6 × 10²⁰ per day']] });
}
