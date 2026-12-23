import { THREE, createStage, makeSound, extrude, roundRect, cylZ, cyl, cast, metal, mat, tube, clamp, lerp, smooth, TAU, D2R } from '../lib/stage.js';
const st = createStage({ alt: 'A cutaway pin tumbler lock with a key turning', span: 34, floor: -17, floorOpacity: .22, floorColor: '#2c1266', fov: 26, drift: .6, exposure: 1,
  env: { top: '#efe6ff', bottom: '#6a55a8', intensity: .95 }, light: { power: 2.2, pos: [34, 34, 14], color: '#fff6e8' }, limits: { e: [-15, 75], r: [.3, 2.2] } });
const { scene, ui, tour, tag } = st;
/* millimetres, from published inch dimensions of a common 5-pin house lock */
const IN = 25.4, R = .25 * IN, STEP = .015 * IN, ROOT0 = .335 * IN, PIN0 = .165 * IN, SP = .1562 * IN, P1 = .231 * IN, PR = .0575 * IN, NP = 5, REST = 3.4, MACS = 7;
const px = i => P1 + SP * i, TIP = px(4) + 5.2, BLADE = .343 * IN;
export const profile = (code, x) => { if (x > TIP || x < -.001) return x > TIP ? 0 : BLADE; let h = BLADE; code.forEach((d, i) => { h = Math.min(h, ROOT0 - STEP * d + Math.max(0, Math.abs(x - px(i)) - .4) * Math.tan(40 * D2R)); }); return Math.min(h, 2.6 + (TIP - x) * 1.2); };
export const pinLen = d => PIN0 + STEP * d;
export const countKeys = m => { let w = Array(10).fill(1); for (let k = 1; k < NP; k++) w = w.map((_, d) => w.reduce((s, v, e) => s + (Math.abs(d - e) <= m ? v : 0), 0)); return w.reduce((a, b) => a + b); };
Object.assign(st.state, { profile, pinLen, countKeys, R, px, BLADE });
const M = { brass: metal('#d9a441', .3), brassD: metal('#b98528', .4), nick: metal('#dfe3ea', .2), pinB: metal('#d9362b', .28), pinT: metal('#dfe5ee', .18), spring: metal('#5e6a86', .3), dark: mat('#3a2210', { roughness: .9 }), steel: metal('#aeb6c4', .3), wafer: metal('#2f6be0', .25), cut: mat('#f1c667', { roughness: .55, metalness: .35 }) };
const lock = new THREE.Group(); scene.add(lock); lock.position.z = 11; // z = 0 is the front face, the key goes in along -z
const LEN = TIP + 5.5, TOP = 20.5;
/* shell: the half behind the cut plane x = 0 */
{ const s = new THREE.Shape(), Ro = 10.2; s.moveTo(0, TOP); s.lineTo(-4.6, TOP); s.absarc(-4.6 + 1.2, TOP - 1.2, 1.2, Math.PI * .75, Math.PI, false); s.lineTo(-4.6, 9.1); s.absarc(0, 0, Ro, Math.PI - Math.acos(4.6 / Ro), Math.PI * 1.5, false); s.lineTo(0, -R - .06); s.absarc(0, 0, R + .06, -Math.PI / 2, -Math.PI * 1.5, true); s.closePath();
  const m = cast(new THREE.Mesh(extrude(s, LEN, 0, 48), [M.brass, M.brass])); m.position.z = -LEN / 2; lock.add(m);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(LEN, TOP - R), M.cut); face.rotation.y = Math.PI / 2; face.position.set(.004, (TOP + R) / 2, -LEN / 2); lock.add(face); const f2 = new THREE.Mesh(new THREE.PlaneGeometry(LEN, Ro - R), M.cut); f2.rotation.y = Math.PI / 2; f2.position.set(.004, -(Ro + R) / 2, -LEN / 2); lock.add(f2);  }
/* plug: turns inside the shell. Drawn as the back half plus a thin front collar */
const plug = new THREE.Group(); lock.add(plug);
{ const s = new THREE.Shape(); s.moveTo(-.95, -Math.sqrt(R * R - .9)); s.absarc(0, 0, R, -Math.PI / 2 - .155, -Math.PI * 1.5, true); s.lineTo(0, 3.0); s.lineTo(-.95, 3.0); s.closePath(); const m = cast(new THREE.Mesh(extrude(s, LEN + .6, 0, 48), M.brassD)); m.position.z = -LEN / 2 + .3; plug.add(m);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(LEN + .6, R - 3), M.cut); face.rotation.y = Math.PI / 2; face.position.set(.006, (R + 3) / 2, -LEN / 2 + .3); plug.add(face); }
/* chambers */
for (let i = 0; i < NP; i++) { const a = new THREE.Mesh(new THREE.PlaneGeometry(PR * 2 + .16, TOP - R - 1.4), M.dark); a.rotation.y = Math.PI / 2; a.position.set(.012, (TOP - 1.4 + R) / 2, -px(i)); lock.add(a); const b = new THREE.Mesh(new THREE.PlaneGeometry(PR * 2 + .16, R - 2.9), M.dark); b.rotation.y = Math.PI / 2; b.position.set(.014, (R + 2.9) / 2, -px(i)); plug.add(b); }
/* shear line marker */
const shear = new THREE.Mesh(new THREE.BoxGeometry(.05, .16, LEN + 9), new THREE.MeshBasicMaterial({ color: '#ff2d6f' })); shear.position.set(2.2, R, -LEN / 2 + 1); lock.add(shear);
/* pins and springs */
const TPL = 5.4, pins = []; const coil = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 101 }, (_, i) => new THREE.Vector3(1.05 * Math.cos(i / 100 * TAU * 8), i / 100, 1.05 * Math.sin(i / 100 * TAU * 8)))), 200, .17, 6);
for (let i = 0; i < NP; i++) { const low = new THREE.Group(), up = cyl(PR, TPL, M.pinT, 28), sp = cast(new THREE.Mesh(coil, M.spring)); plug.add(low); lock.add(up, sp); low.position.z = up.position.z = sp.position.z = -px(i); const wa = new THREE.Group(), wb = new THREE.Group(); plug.add(wa); lock.add(wb); wa.position.z = wb.position.z = -px(i); pins.push({ low, up, sp, wa, wb, y: REST, w: 0 }); }
let alt = null; // depths of the second key that also works, or null
const buildPins = code => code.forEach((c0, i) => { const d = alt ? Math.min(c0, alt[i]) : c0; const w = pins[i].w = alt ? STEP * Math.abs(c0 - alt[i]) : 0; [pins[i].wa, pins[i].wb].forEach(q => { q.clear(); if (w > 0) { const m = cyl(PR, w, M.wafer, 28); m.position.y = w / 2; q.add(m); } }); const g = pins[i].low; g.clear(); const L = pinLen(d), pts = [[0, 0], [.42, 0], [PR, .95], [PR, L - .06], [PR - .06, L], [0, L]].map(p => new THREE.Vector2(...p)); g.add(cast(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), M.pinB))); });
/* key */
const key = new THREE.Group(); plug.add(key); let keyMesh;
const buildKey = code => { if (keyMesh) { key.remove(keyMesh); keyMesh.geometry.dispose(); } const s = new THREE.Shape(); s.moveTo(-3, 0); s.lineTo(TIP - 1.2, 0); s.lineTo(TIP, 1.1); for (let x = TIP; x >= 0; x -= .12) s.lineTo(x, Math.max(1.1, profile(code, x))); s.lineTo(0, BLADE + 1.6); s.lineTo(-3, BLADE + 1.6); s.absarc(-11.5, BLADE / 2, 9.6, .52, TAU - .52, false); s.closePath(); s.holes.push(new THREE.Path().absarc(-16, BLADE / 2, 2.4, 0, TAU, true)); const g = extrude(s, 1.9, .16, 24); g.rotateY(Math.PI / 2); keyMesh = cast(new THREE.Mesh(g, M.nick)); keyMesh.position.y = -R; key.add(keyMesh); };
/* tailpiece and bolt */
const tail = new THREE.Group(); plug.add(tail); { const b = cast(new THREE.Mesh(new THREE.BoxGeometry(1.6, 7, 9), M.steel)); b.position.set(0, 0, -LEN - 4); tail.add(b); const d = cylZ(3.4, 2, M.steel, 32); d.position.z = -LEN - 9; tail.add(d); const arm = cast(new THREE.Mesh(extrude(roundRect(3, 13, 1.5), 2, .2), M.steel)); arm.position.set(0, -6, -LEN - 9); tail.add(arm); }
const bolt = new THREE.Group(); lock.add(bolt); { const b = cast(new THREE.Mesh(extrude(roundRect(24, 11, 1.2), 7, .4), M.nick)); bolt.add(b); bolt.position.set(-16, -8, -LEN - 14); }

let code = [3, 5, 2, 7, 4], keyCode = [...code], phase = 'in', ph = 0, out = TIP + 9, turn = 0, auto = true, manual = 1, jig = 0, wrong = false, seed = 7;
const rand = () => { const c = []; while (c.length < NP) { const d = Math.floor(Math.random() * 10); if (!c.length || Math.abs(d - c[c.length - 1]) <= MACS) c.push(d); } return c; };
const rKey = ui.read('k', 'Key cut to'), rPin = ui.read('p', 'Lock pinned to'), rSt = ui.read('s', 'Pins at the shear line'), rR = ui.read('r', 'Result'); rPin(code.join(' ')); buildPins(code);
const setKey = c => { keyCode = c; buildKey(c); rKey(c.join(' ')); }; setKey(keyCode);
const ins = ui.slider('Key position', 0, 100, 1, 0, v => v ? v + '% in' : 'Out', (v, u) => { if (u) { auto = false; tour.pause(); manual = v / 100; } });
ui.button('Right key', () => { auto = true; wrong = false; setKey([...code]); phase = 'in'; ph = 0; });
ui.button('Wrong key', () => { auto = true; wrong = true; const c = [...code], i = Math.floor(Math.random() * 5); c[i] += c[i] > 5 ? -2 : 2; setKey(c); phase = 'in'; ph = 0; });
ui.button('Re-pin the lock', () => { alt = null; code = rand(); rPin(code.join(' ')); buildPins(code); setKey([...code]); auto = true; wrong = false; phase = 'in'; ph = 0; });
const snd = makeSound(st, 'Clicks'); let slow = 1; const last = Array(5).fill(0);
st.onUpdate((dt) => {
  const FAR = TIP + 9; ph += dt * slow;
  if (auto) { if (phase === 'in') { out = lerp(FAR, 0, smooth(ph / 3)); if (ph > 3.3) { phase = 'turn'; ph = 0; } }
    else if (phase === 'turn') { const ok = aligned() === NP; if (ok) { turn = lerp(0, 90, smooth(ph / 1.6)) * (ph < 3 ? 1 : 1 - smooth((ph - 3) / 1.4)); if (ph > 4.6) { phase = 'out'; ph = 0; turn = 0; } } else { turn = 2.2 * Math.abs(Math.sin(ph * 7)) * (ph < 1.8 ? 1 : 0); if (ph > 2.2) { phase = 'out'; ph = 0; turn = 0; } } }
    else { out = lerp(0, FAR, smooth(ph / 2.6)); if (ph > 3) { phase = 'in'; ph = 0; } } ins.set(Math.round((1 - out / FAR) * 100), false); }
  else { out = lerp(FAR, 0, manual); turn += ((out < .15 && aligned() === NP ? 90 : 0) - turn) * (1 - Math.exp(-dt * 4)); }
  key.position.z = out; plug.rotation.z = -turn * D2R; bolt.position.x = lerp(-16, -31, smooth(turn / 90));
  let n = 0; pins.forEach((p, i) => { const h = Math.max(REST, profile(keyCode, px(i) + out) || 0), L = pinLen(alt ? Math.min(code[i], alt[i]) : code[i]); if (turn < 4) p.y += (h - p.y) * (1 - Math.exp(-dt * 40)); const top = p.y - R + L; p.low.position.y = p.y - R; const low = Math.abs(top - R) < .06, stay = turn > 4 && low, base = turn > 4 ? R + .02 + (stay ? p.w : 0) : top + p.w; p.wa.visible = !stay; p.wb.visible = stay; p.wa.position.y = top; p.wb.position.y = R + .02; p.up.position.y = base + TPL / 2; const y0 = base + TPL, y1 = TOP - 1.4; p.sp.position.y = y0; p.sp.scale.y = Math.max(.4, y1 - y0);
    const good = low || p.w > 0 && Math.abs(top + p.w - R) < .06; n += good; const c = Math.sign(p.y - last[i]); if (Math.abs(p.y - last[i]) > .35) { snd.click(2600 + i * 260, .03, .35, 5); last[i] = p.y; } });
  rSt(n + ' of 5'); shear.material.color.set(n === NP && out < .2 ? '#12c46b' : '#ff2d6f'); rR(turn > 60 ? 'Open' : out < .2 && n < NP ? 'Blocked' : out > 1 ? 'Key moving' : 'Free to turn');
});
function aligned() { return pins.reduce((s, p, i) => { const h = Math.max(REST, profile(keyCode, px(i) + out)) + pinLen(alt ? Math.min(code[i], alt[i]) : code[i]) - 2 * R; return s + (Math.abs(h) < .06 || p.w > 0 && Math.abs(h + p.w) < .06); }, 0); }
const plain = () => { if (alt) { alt = null; buildPins(code); } };
st.state.masterKey = (flat, master, useMaster) => { tour.pause(); code = [...flat]; alt = [...master]; rPin(code.map((d, i) => d === alt[i] ? d : `${Math.min(d, alt[i])}/${Math.max(d, alt[i])}`).join(' ')); buildPins(code); auto = true; wrong = false; slow = 1; setKey(useMaster ? [...master] : [...flat]); phase = 'in'; ph = 0; st.setShot([78, 8, 74, [0, 5, -2]]); };
st.state.aligned = aligned;
tag('sh', 'Shear line', shear, [0, 0, LEN / 2 + 3.5]); tag('kp', 'Key pin', pins[1].low, [PR, 2.4, 0]); tag('dp', 'Driver pin', pins[3].up, [PR, 0, 0]); tag('sp', 'Spring', lock, [1.4, TOP - 3.5, -px(4)]); tag('pl', 'Plug', plug, [0, 4.6, -px(4) - 3.6]); tag('bo', 'Bolt', bolt, [0, 5.5, 3.5]);
const right = () => { plain(); rPin(code.join(' ')); auto = true; wrong = false; slow = 1; setKey([...code]); phase = 'in'; ph = 0; };
tour.set([
  { t: 'Five pins stand guard', p: 'This lock is cut in half so you can see in. As the key slides in, its hills and valleys push five pairs of pins up and down against their springs.', shot: [58, 13, 118, [0, 3, 2]], tags: ['kp', 'dp', 'sp'], dur: 12, on: right },
  { t: 'One line decides', p: 'The pink line is the gap between the plug, which turns, and the shell, which does not. With the right key, every red pin stops exactly there and the line turns green.', shot: [84, 6, 66, [0, 5, -2]], tags: ['sh', 'pl'], dur: 12, on: right },
  { t: 'The wrong key, by 0.76 millimetres', p: 'One cut on this key is off by two steps. Four pins line up and the fifth sits across the gap, so the plug cannot turn. One pin is enough to keep the door shut.', shot: [72, 10, 70, [0, 5, -2]], tags: ['sh'], dur: 11, on() { plain(); auto = true; slow = 1; const c = [...code]; c[2] += c[2] > 7 ? -2 : 2; setKey(c); phase = 'in'; ph = 0; } },
  { t: 'And then it opens', p: 'All five gaps are aligned, so the plug turns freely. It takes the key and the red pins with it, leaves the silver pins behind, and draws the bolt back.', shot: [40, 22, 112, [-6, 0, -6]], tags: ['bo', 'dp'], dur: 12, on: right },
  { t: 'Two different keys, one lock', p: 'Each stack now has an extra blue wafer, so it has two gaps instead of one. The tenant\u2019s key lines up one set of gaps and the caretaker\u2019s master key lines up the other. Both turn the lock.', shot: [80, 8, 70, [0, 5, -2]], tags: ['sh'], dur: 14, on() { const p = st.state.masterKey; const was = document.body.classList.contains('touring'); p([3, 5, 2, 7, 4], [6, 2, 5, 4, 7], true); if (was) tour.play(); } },
  { t: 'How many different keys?', p: `Ten depths at five positions makes 100,000 combinations. Neighbouring cuts cannot differ by more than seven steps or the metal between them disappears, which leaves <strong>${countKeys(MACS).toLocaleString('en-US')}</strong>.`, shot: [96, 20, 100, [0, 2, 4]], tags: [], dur: 12, on() { alt = null; code = rand(); rPin(code.join(' ')); buildPins(code); right(); } },
]);
st.start();
import('./lab.js').then(m => m.default(st));
