// A 3D step sequencer: a 16-step × 8-note grid of pads. The playhead sweeps across; lit pads jump, glow and play a
// pentatonic synth note (so any pattern sounds good). Tap a pad to toggle it — the first tap also turns sound on.
// Tap empty space for a new random groove.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x0a0614, fov: 38, orbit: { radius: 22, phi: 0.8, theta: 0.0, auto: 0.0, min: 10, max: 40 }, exposure: 1.2 });
W.scene.add(new THREE.HemisphereLight(0xffffff, 0x221133, 0.7)); const dl = new THREE.DirectionalLight(0xffffff, 1); dl.position.set(5, 12, 6); W.scene.add(dl);
const COLS = 16, ROWS = 8, PENTA = [0, 2, 4, 7, 9, 12, 14, 16]; let grid = []; const pads = [];
const geo = new THREE.BoxGeometry(0.85, 0.35, 0.85); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a2440, roughness: 0.4, emissive: 0x000000 })); m.position.set((c - COLS / 2 + 0.5) * 1, 0, (ROWS / 2 - r - 0.5) * 1); m.userData = { r, c, lift: 0 }; W.scene.add(m); pads.push(m); }
const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, ROWS + 0.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15 })); W.scene.add(head);
function groove() { grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(0)); for (let c = 0; c < COLS; c++) { if (c % 4 === 0) grid[7][c] = 1; if (Math.random() < 0.35) grid[Math.floor(Math.random() * 6)][c] = 1; if (c % 8 === 4) grid[5][c] = 1; } }
groove(); let audio = null, step = -1, acc = 0, bpm = 112;
function note(r) { if (!audio) return; const t = audio.currentTime, f = 220 * Math.pow(2, PENTA[ROWS - 1 - r] / 12); const o = audio.createOscillator(), g = audio.createGain(), flt = audio.createBiquadFilter(); o.type = r === 7 ? 'sine' : 'sawtooth'; o.frequency.value = r === 7 ? 55 : f; flt.type = 'lowpass'; flt.frequency.setValueAtTime(r === 7 ? 400 : 2400, t); flt.frequency.exponentialRampToValueAtTime(300, t + 0.25); g.gain.setValueAtTime(r === 7 ? 0.5 : 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (r === 7 ? 0.35 : 0.3)); o.connect(flt).connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.4); }
W.on('tap', () => { if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)(); const hit = W.ray(pads); if (hit) { const { r, c } = hit.object.userData; grid[r][c] ^= 1; } else groove(); });
const col = new THREE.Color();
W.loop((dt) => { acc += dt; const spb = 60 / bpm / 4; while (acc > spb) { acc -= spb; step = (step + 1) % COLS; for (let r = 0; r < ROWS; r++) if (grid[r][step]) { note(r); pads[r * COLS + step].userData.lift = 1; } }
  head.position.set((step - COLS / 2 + 0.5), 0.3, 0); let on = 0; pads.forEach((m) => { const { r, c } = m.userData; const a = grid[r][c]; on += a; m.userData.lift *= Math.exp(-dt * 7); m.position.y = m.userData.lift * 0.9 + (a ? 0.12 : 0); col.setHSL(r / ROWS * 0.8, 0.9, a ? 0.5 : 0.12); m.material.color.copy(col); m.material.emissive.copy(col).multiplyScalar(a ? 0.25 + m.userData.lift * 1.2 : c === step ? 0.15 : 0); });
  say(audio ? `${bpm} bpm · pentatonic` : 'tap a pad to switch the sound on'); stat(`${on} notes in the loop<br>16 steps × 8 notes`); }, 4);
