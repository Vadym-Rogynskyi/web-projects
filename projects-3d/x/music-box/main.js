// A music box. A brass cylinder studded with pins turns; each pin plucks a steel tooth of the comb as it passes, and
// the tooth rings. The tune is Beethoven's "Ode to Joy" (1824, public domain). Tap once to turn the sound on;
// drag sideways to crank faster or slower; tap again to switch tunes.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x1a100a, fov: 32, orbit: { radius: 16, phi: 0.95, theta: -0.75, auto: 0.0, min: 7, max: 30, target: [0, -0.5, 2.5] }, exposure: 1.15 });
W.scene.add(new THREE.HemisphereLight(0xfff1d8, 0x2a1508, 0.9)); const sp = new THREE.SpotLight(0xffd9a0, 400, 50, 0.5, 0.6); sp.position.set(4, 12, 8); W.scene.add(sp);
const wood = new THREE.Mesh(new THREE.BoxGeometry(14, 1, 8), new THREE.MeshStandardMaterial({ color: 0x5a2e14, roughness: 0.55 })); wood.position.y = -2.6; W.scene.add(wood);
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79]; const NT = SCALE.length; const L = 10;
const TUNES = [{ n: 'Ode to Joy — Beethoven', s: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4. D4- D4_ E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4. C4- C4_' },
  { n: 'Twinkle, Twinkle — French folk tune', s: 'C4 C4 G4 G4 A4 A4 G4_ F4 F4 E4 E4 D4 D4 C4_ G4 G4 F4 F4 E4 E4 D4_ G4 G4 F4 F4 E4 E4 D4_' },
  { n: 'Greensleeves — English, 16th century', s: 'A4 C5_ D5 E5. F5- E5 D5_ B4 G4. A4- B4 C5_ A4 A4. G#4- A4 B4_ G#4 E4_' }];
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; const midi = (t) => { const m = t.match(/([A-G])(#?)(\d)/); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] ? 1 : 0); };
function parse(s) { let beat = 0; return s.split(' ').map((tok) => { const m = midi(tok); const len = tok.endsWith('_') ? 2 : tok.endsWith('.') ? 1.5 : tok.endsWith('-') ? 0.5 : 1; const n = { m, beat }; beat += len; return n; }).concat([]).map((n, i, arr) => ({ ...n, total: arr.length })); }
let ti = 0, notes = [], totalBeats = 16, cyl = null, pins = null; const teeth = [];
for (let k = 0; k < NT; k++) { const len = 3.2 - k * 0.12; const t = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, len), new THREE.MeshStandardMaterial({ color: 0xe8edf4, metalness: 0.55, roughness: 0.25 })); t.geometry.translate(0, 0, -len / 2); t.position.set(-L / 2 + (k + 0.5) * (L / NT), 0.1, 3.9); W.scene.add(t); teeth.push({ t, a: 0 }); }
const combBase = new THREE.Mesh(new THREE.BoxGeometry(L + 0.6, 0.5, 1.2), new THREE.MeshStandardMaterial({ color: 0xcfd6df, metalness: 0.55, roughness: 0.3 })); combBase.position.set(0, 0, 4.6); W.scene.add(combBase);
const pinM = new THREE.MeshStandardMaterial({ color: 0xfff0b0, metalness: 0.5, roughness: 0.2 }); const RC = 1.6;
function build() { const tune = TUNES[ti]; notes = parse(tune.s); totalBeats = Math.ceil(notes[notes.length - 1].beat + 2); if (cyl) W.scene.remove(cyl); cyl = new THREE.Group(); cyl.position.set(0, 0.1 - RC - 0.05, 2.35); W.scene.add(cyl);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, L, 64, 1), new THREE.MeshStandardMaterial({ color: 0xd8a94e, metalness: 0.6, roughness: 0.3 })); body.rotation.z = Math.PI / 2; cyl.add(body);
  notes.forEach((n) => { const k = Math.max(0, Math.min(NT - 1, SCALE.findIndex((s) => s >= n.m))); n.k = k; const ang = (n.beat / totalBeats) * Math.PI * 2; n.ang = ang; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 8), pinM); p.position.set(-L / 2 + (k + 0.5) * (L / NT), Math.cos(ang) * (RC + 0.12), Math.sin(ang) * (RC + 0.12)); p.rotation.x = ang; cyl.add(p); }); }
build(); let audio = null, rot = 0, speed = 0.35, played = new Set();
function pluck(m) { if (!audio) return; const t = audio.currentTime, f = 440 * Math.pow(2, (m - 69) / 12); [1, 2.76, 5.4].forEach((h, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * h; o.type = 'sine'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime([0.25, 0.08, 0.03][i], t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + [2.2, 0.9, 0.4][i]); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 2.3); }); }
W.on('tap', () => { if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); return; } ti = (ti + 1) % TUNES.length; build(); played.clear(); });
W.on('move', (p) => { if (p.down) speed = Math.max(0.05, Math.min(1.2, speed + p.dx * 1.5)); });
W.loop((dt) => { const prev = rot; rot += dt * speed; cyl.rotation.x = -rot; const turn = Math.floor(rot / (Math.PI * 2)); notes.forEach((n, i) => { const hitAt = n.ang + turn * Math.PI * 2 - Math.PI / 2 + Math.PI; const key = turn + ':' + i; const top = 0; const a0 = prev - n.ang, a1 = rot - n.ang; const crossings = Math.floor((a1 - top) / (Math.PI * 2)) - Math.floor((a0 - top) / (Math.PI * 2)); if (crossings > 0) { teeth[n.k].a = 1; pluck(SCALE[n.k] === n.m ? n.m : n.m); } });
  teeth.forEach((tt) => { tt.a *= Math.exp(-dt * 6); tt.t.rotation.x = Math.sin(performance.now() * 0.12) * 0.05 * tt.a; tt.t.material.emissive?.setScalar(tt.a * 0.4); });
  say(audio ? TUNES[ti].n : 'tap to wake the music box (sound on)'); stat(`${notes.length} pins · ${NT}-tooth comb<br>crank ${(speed * 60 / (2 * Math.PI)).toFixed(1)} rpm`); }, 5);
