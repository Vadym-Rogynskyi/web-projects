import { THREE, createStage, makeSound, gear, extrude, cylZ, cyl, cast, metal, mat, glass, tube, link, beltPath, clamp, lerp, smooth, TAU, D2R } from '../lib/stage.js';
const st = createStage({ alt: 'A cutaway V8 engine running', span: 46, floor: -17, floorOpacity: .3, floorColor: '#5a3300', fov: 27, exposure: .98, drift: 1.4,
  env: { top: '#fff2cf', bottom: '#6b5631', intensity: .9 }, light: { power: 2.5, pos: [30, 60, 40] }, limits: { e: [-6, 80], r: [.3, 2.2] } });
const { scene, ui, tour, tag } = st;
/* centimetres. 4.00 in bore, 3.48 in stroke, 5.70 in rod: a classic 5.7 litre layout */
const BORE = 10.16, STROKE = 8.84, ROD = 14.48, r = STROKE / 2, GAP = 11.18, CR = 10, DECK = r + ROD + 4.0, dz = 1.25;
const ORDER = [1, 8, 4, 3, 6, 5, 7, 2], OFF = [0, 90, 270, 180]; // crank throws of a cross-plane shaft
const cylOf = n => { const j = Math.floor((n - 1) / 2), odd = n % 2 === 1; return { n, j, bank: odd ? 45 : -45, z: (j - 1.5) * GAP + (odd ? -dz : dz), fire: 45 + 90 * ORDER.indexOf(n) }; };
const CYL = [1, 2, 3, 4, 5, 6, 7, 8].map(cylOf), mod = (a, m) => ((a % m) + m) % m;
export const pistonAt = (th, c) => { const d = (th + OFF[c.j] - c.bank) * D2R; return r * Math.cos(d) + Math.sqrt(ROD * ROD - (r * Math.sin(d)) ** 2); };
const lift = (ph, mid, dur = 240, L = 1.1) => { let d = mod(ph - mid + 360, 720) - 360; return Math.abs(d) < dur / 2 ? L * Math.cos(d / dur * Math.PI) ** 2 : 0; };
const EX = 250, IN = 470; // crank degrees after firing where each valve is fully open
Object.assign(st.state, { CYL, pistonAt, mod, lift, OFF, ORDER });

const M = { alu: metal('#d9dcdd', .3), steel: metal('#c7ccd1', .18), dark: metal('#4c4f52', .42), black: mat('#1b1a18', { roughness: .55 }), red: mat('#c4221a', { roughness: .32 }), copper: metal('#c87b45', .25), gl: glass('#ffffff', .13), belt: mat('#171614', { roughness: .8 }) };
const eng = new THREE.Group(); scene.add(eng);

/* crankshaft */
const crank = new THREE.Group(), throws = []; eng.add(crank);
for (let i = 0; i <= 4; i++) { const m = cylZ(3.1, 2.4, M.steel, 40); m.position.z = (i - 2) * GAP; crank.add(m); }
OFF.forEach((o, j) => { const g = new THREE.Group(); throws.push(g); g.rotation.z = o * D2R; g.position.z = (j - 1.5) * GAP; const pin = cylZ(2.65, 5.6, M.steel, 36); pin.position.y = r; g.add(pin);
  [-1, 1].forEach(s => { const w = new THREE.Shape(); w.absarc(0, r, 3.4, 20 * D2R, 160 * D2R, false); w.absarc(0, 0, 7.4, 205 * D2R, 335 * D2R, false); w.closePath(); const m = cast(new THREE.Mesh(extrude(w, 1.7, .22, 24), M.dark)); m.position.z = s * 3.55; g.add(m); }); crank.add(g); });
const fly = gear(120, .29, 1.8, M.dark, { bevel: .1 }); fly.position.z = 2.62 * GAP; crank.add(fly); const flyParts = [fly]; const flyFace = cylZ(13, .5, M.alu, 80); flyFace.position.z = 2.62 * GAP + 1; crank.add(flyFace); flyParts.push(flyFace); for (let i = 0; i < 6; i++) { const b = cylZ(.7, .6, M.black, 6); b.position.set(5 * Math.cos(i * TAU / 6), 5 * Math.sin(i * TAU / 6), 2.62 * GAP + 1.4); crank.add(b); flyParts.push(b); }

/* belt drive: 20 teeth on the crank, 40 on each cam, so cams turn at half speed */
const zb = -2.75 * GAP, camD = DECK + 7.2, camPos = s => ({ x: -Math.sin(s * 45 * D2R) * camD, y: Math.cos(45 * D2R) * camD });
const cs = gear(20, .42, 2, M.steel, { add: .5, ded: .5 }); cs.position.z = zb; crank.add(cs); const nose = cylZ(1.8, 8, M.steel, 24); nose.position.z = zb + 3; crank.add(nose);
const cams = {}; [1, -1].forEach(s => { const p = camPos(s), g = new THREE.Group(); g.position.set(p.x, p.y, 0); eng.add(g); const sh = cylZ(1.15, GAP * 4.9, M.steel, 28); sh.position.z = -GAP * .35; g.add(sh); const sp = gear(40, .42, 2, M.red, { add: .5, ded: .5, spokes: 5 }); sp.position.z = zb; g.add(sp); cams[s] = g; });
{ const a = camPos(1), b = camPos(-1), path = beltPath([{ x: 0, y: 0, r: 4.5 }, { ...a, r: 8.75 }, { ...b, r: 8.75 }], 6).map(([x, y]) => new THREE.Vector3(x, y, 0)); const crv = new THREE.CatmullRomCurve3(path, true, 'centripetal'), P = crv.getSpacedPoints(240), v = [], ix = []; P.forEach((p, i) => { const c = new THREE.Vector3(0, 5.5, 0); v.push(p.x, p.y, -.95, p.x, p.y, .95); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k, k + 1, k - 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = cast(new THREE.Mesh(g, mat('#171614', { roughness: .8, side: THREE.DoubleSide }))); m.position.z = zb; eng.add(m); }

/* eight cylinders */
const lobeShape = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 120; i++) { const a = i * 3, L = 1.5 + lift(a * 2, 360, 240, 1.1), t = a * D2R; i ? s.lineTo(L * Math.sin(t - Math.PI), L * Math.cos(t - Math.PI)) : s.moveTo(L * Math.sin(t - Math.PI), L * Math.cos(t - Math.PI)); } return s; })();
const lobeGeo = extrude(lobeShape, 1.3, .08, 8), CK = GAP * .22;
CYL.forEach(c => { const g = c.g = new THREE.Group(); g.rotation.z = c.bank * D2R; g.position.z = c.z; eng.add(g);
  const liner = new THREE.Mesh(new THREE.CylinderGeometry(BORE / 2 + .25, BORE / 2 + .25, 13.4, 56, 1, true), M.gl); liner.position.y = DECK - 6.7; g.add(liner);
  [DECK - .1, DECK - 13.4].forEach(y => { const t = cast(new THREE.Mesh(new THREE.TorusGeometry(BORE / 2 + .3, .3, 10, 64), M.alu)); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); });
  const p = c.piston = new THREE.Group(); const crown = cyl(BORE / 2 - .06, 5, M.alu, 56); crown.position.y = 1.4; p.add(crown); [3.2, 2.5, 1.8].forEach(y => { const t = new THREE.Mesh(new THREE.TorusGeometry(BORE / 2 - .04, .13, 8, 64), M.black); t.rotation.x = Math.PI / 2; t.position.y = y; p.add(t); }); const wp = cylZ(1.15, BORE * .82, M.steel, 20); p.add(wp); g.add(p);
  c.rod = link(ROD, 2.1, 1.5, M.steel, { eye: 1.9, hole: 1.1, bevel: .2 }); const big = cylZ(3.5, 2.1, M.steel, 40); c.rod.add(big); eng.add(c.rod);
  c.gasM = new THREE.MeshBasicMaterial({ color: '#4aa3ff', transparent: true, opacity: .3, depthWrite: false }); c.gas = new THREE.Mesh(new THREE.CylinderGeometry(BORE / 2 - .1, BORE / 2 - .1, 1, 40), c.gasM); g.add(c.gas);
  c.light = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); c.light.position.y = DECK - .6; g.add(c.light);
  const plug = new THREE.Group(), pb = cyl(.7, 2.2, M.steel, 6), pc = cyl(.55, 3.2, mat('#f5f1e6'), 20); pc.position.y = 2.4; plug.add(pb, pc); plug.position.set((c.bank > 0 ? 1 : -1) * 3.4, DECK + 1.4, 0); plug.rotation.z = (c.bank > 0 ? -1 : 1) * .5; g.add(plug);
  c.valves = [-1, 1].map(s => { const v = new THREE.Group(), disc = cyl(2, .35, s < 0 ? M.copper : M.steel, 36), stem = cyl(.32, 6.0, M.steel, 14); stem.position.y = 3.1; v.add(disc, stem); const cap = cyl(.9, .35, M.steel, 24); cap.position.y = 5.75; v.add(cap); v.position.set(0, DECK, s * CK); g.add(v);
    const pts = []; for (let i = 0; i <= 90; i++) pts.push(new THREE.Vector3(.95 * Math.cos(i / 90 * TAU * 5), i / 90, .95 * Math.sin(i / 90 * TAU * 5))); const sg = cast(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, .13, 6), M.red)); sg.position.set(0, DECK + 2.6, s * CK); g.add(sg);
    const lobe = cast(new THREE.Mesh(lobeGeo, M.steel)); lobe.position.z = c.z + s * CK; const mid = s < 0 ? EX : IN; lobe.rotation.z = 0; cams[c.bank > 0 ? 1 : -1].add(lobe); lobe.userData = { peak: c.bank * D2R + Math.PI, at: (c.fire + mid) / 2 * D2R }; lobe.rotation.z = lobe.userData.peak - lobe.userData.at + Math.PI; return { v, sg, mid, lobe }; });
});
/* heads as thin rails, exhaust and intake runners */
[1, -1].forEach(s => { const rail = new THREE.Group(); rail.rotation.z = s * 45 * D2R; eng.add(rail); [-5.9, 5.9].forEach(x => { const b = cast(new THREE.Mesh(new THREE.BoxGeometry(.9, 2.2, GAP * 4.25), M.alu)); b.position.set(x, DECK + 1.2, s > 0 ? -dz : dz); rail.add(b); }); });
CYL.forEach(c => { const s = c.bank > 0 ? 1 : -1, a = c.bank * D2R, q = (x, y, z) => { const X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a); return [X, Y, z]; };
  c.ex = tube([q(s * 4, DECK + 1, c.z - CK), q(s * 9, DECK + 1.4, c.z - CK), [-s * -1 * -31, 6, lerp(c.z, 8, .3)], [-s * 31, -4, lerp(c.z, 14, .55)], [-s * 30, -10, 20], [-s * 29, -11, 30]].map((p, i) => i === 2 ? [-s * 31, 6, lerp(c.z, 8, .3)] : p), 1.55, metal('#b9a58f', .3, { emissive: '#ff5a10', emissiveIntensity: 0 }), false, 60, 14); eng.add(c.ex);
  const inr = tube([q(-s * 4, DECK + 1, c.z + CK), q(-s * 8, DECK + 3, c.z + CK), [-s * 3.5, DECK * .98 + 3, c.z * .92], [s * 2.5, DECK + 7.5, c.z * .9]], 1.7, M.black, false, 40, 14); eng.add(inr); });
const plenum = cast(new THREE.Mesh(new THREE.CapsuleGeometry(4.3, GAP * 3.3, 10, 30), M.red)); plenum.rotation.x = Math.PI / 2; plenum.position.set(0, DECK + 9.5, 0); eng.add(plenum);

let th = 0, rpm = 60, goalR = 60; const lab = ['Power', 'Exhaust', 'Intake', 'Compression'], col = ['#ff7a18', '#7d6f63', '#2f86e6', '#7a49d1'];
const colorC = col.map(c => new THREE.Color(c)), Vmin = 1 / (CR - 1);
const pressure = (ph, x) => { const V = Vmin + x; if (ph < 180) return 58 * Math.pow(Vmin / V, 1.3) * smooth(ph / 14 + .35); if (ph < 360) return 1.15; if (ph < 540) return .9; return .9 * Math.pow((1 + Vmin) / V, 1.35); };
st.state.pressure = pressure;
const rRpm = ui.read('r', 'Shown speed'), rFire = ui.read('f', 'Firing now'), rP = ui.read('p', 'Pressure, cylinder 1'), rV = ui.read('v', 'Displacement'); rV((Math.PI / 4 * BORE ** 2 * STROKE * 8 / 1000).toFixed(2) + ' litres');
const pl = ui.canvas('Each row is a cylinder, in firing order. The line is the crank now.', 300, 132);
const S = ui.slider('Crank speed', 0, 900, 5, 60, v => v + ' rpm', v => { goalR = v; });
const snd = makeSound(st, 'Engine sound');
let nextFire = null;
function draw() { const { g, w, h } = pl; g.clearRect(0, 0, w, h); const rh = h / 8; ORDER.forEach((n, i) => { const c = CYL[n - 1]; for (let k = 0; k < 4; k++) { let x0 = mod(c.fire - 45 + k * 180, 720); g.fillStyle = col[k]; const y = i * rh + 1.5; const bar = (a, b) => g.fillRect(18 + a / 720 * (w - 18), y, (b - a) / 720 * (w - 18) - 1, rh - 3); if (x0 + 180 > 720) { bar(x0, 720); bar(0, x0 + 180 - 720); } else bar(x0, x0 + 180); } g.fillStyle = '#241a08'; g.font = '600 12px "Barlow Condensed"'; g.textBaseline = 'middle'; g.fillText(n, 4, i * rh + rh / 2 + .5); }); const x = 18 + mod(th - 45, 720) / 720 * (w - 18); g.fillStyle = '#241a08'; g.fillRect(x - 1, 0, 2.5, h); }
/* Swap the crankshaft: every throw, firing slot and cam lobe follows. */
const KIND = { cross: { off: [0, 90, 270, 180], order: [1, 8, 4, 3, 6, 5, 7, 2] }, flat: { off: [0, 180, 180, 0], order: [1, 4, 3, 2, 7, 6, 5, 8] } }; let kind = 'cross';
const setCrank = k => { if (k === kind) return; kind = k; KIND[k].off.forEach((o, j) => { OFF[j] = o; throws[j].rotation.z = o * D2R; }); KIND[k].order.forEach((n, i) => { ORDER[i] = n; const c = CYL[n - 1]; c.fire = 45 + 90 * i; }); CYL.forEach(c => c.valves.forEach(v => { v.lobe.userData.at = (c.fire + v.mid) / 2 * D2R; v.lobe.rotation.z = v.lobe.userData.peak - v.lobe.userData.at + Math.PI; })); segC && segC.set(k, false); st.state.onCrank && st.state.onCrank(k); };
const segC = ui.seg('Crankshaft', [['cross', 'Cross-plane'], ['flat', 'Flat-plane']], 'cross', v => setCrank(v)); st.state.setCrank = setCrank;
st.onUpdate((dt) => {
  rpm += (goalR - rpm) * (1 - Math.exp(-dt * 3)); const before = th; th += rpm * 6 * dt; crank.rotation.z = th * D2R; cams[1].rotation.z = cams[-1].rotation.z = th / 2 * D2R;
  let firing = 1, best = 999;
  CYL.forEach(c => { const x = pistonAt(th, c), ph = mod(th - c.fire, 720), k = Math.floor(ph / 180), pa = (90 + th + OFF[c.j]) * D2R, pin = { x: r * Math.cos(pa), y: r * Math.sin(pa) }, b = (90 + c.bank) * D2R, wx = x * Math.cos(b), wy = x * Math.sin(b);
    c.piston.position.y = x; c.rod.position.set(pin.x, pin.y, c.z); c.rod.rotation.z = Math.atan2(wy - pin.y, wx - pin.x);
    const top = x + 3.9, hgt = Math.max(.12, DECK - top), frac = (ROD + r - x) / STROKE; c.gas.scale.y = hgt; c.gas.position.y = top + hgt / 2;
    const f = ph < 180 ? Math.exp(-ph / 55) : 0; c.gasM.color.copy(colorC[k]); if (k === 0) c.gasM.color.lerp(new THREE.Color('#ffe9a8'), f); c.gasM.opacity = [.42 + .5 * f, .3, .34, .3 + .45 * (1 - frac)][k];
    const fl = ph < 60 ? Math.sin(Math.min(1, ph / 60) * Math.PI) : 0; c.light.scale.setScalar(2 + 4.6 * fl); c.light.scale.y = Math.min(c.light.scale.y, .5 + hgt * .7); c.light.material.opacity = fl * .85;
    c.valves.forEach(v => { const L = lift(ph, v.mid); v.v.position.y = DECK - L; v.sg.scale.y = 3.0 - L; }); c.ex.material.emissiveIntensity = k === 1 ? .55 * Math.sin((ph - 180) / 180 * Math.PI) : c.ex.material.emissiveIntensity * .92;
    if (ph < best) { best = ph; firing = c.n; } if (c.n === 1) rP(pressure(ph, frac).toFixed(1) + ' bar'); });
  if (snd.on && rpm > 5) { const a = Math.floor((before - 45) / 90), z = Math.floor((th - 45) / 90); for (let i = a; i < z; i++) { const c = CYL[ORDER[mod(i + 1, 8)] - 1]; snd.click(c.bank > 0 ? 72 : 96, .14, 1.6, 2.2); } }
  rRpm(Math.round(rpm) + ' rpm'); rFire('No. ' + firing); draw();
});
const c1 = CYL[0], c7 = CYL[6], c8 = CYL[7];
tag('crk', 'Crankshaft', crank, [0, 0, 0]); tag('pis', 'Piston', c7.piston, [0, 4, 0]); tag('rod', 'Connecting rod', c7.rod, [ROD * .5, 0, .8]); tag('cam', 'Camshaft, half speed', cams[1], [0, 1.5, GAP * 1.9]); tag('exv', 'Exhaust valve', c7.valves[0].v, [0, 1.2, 0]); tag('inv', 'Intake valve', c7.valves[1].v, [0, 3.2, 0]); tag('plug', 'Spark plug', c8.g, [-3.8, DECK + 4.5, 0]);
const sp = (v, f = true) => { S.set(v); flyParts.forEach(o => o.visible = f); }, at = c => { const b = (90 + c.bank) * D2R; return [18 * Math.cos(b), 18 * Math.sin(b), c.z]; };
tour.set([
  { t: 'Eight cylinders, one shaft', p: 'The block is glass, so you can watch all eight pistons work. It is running at 60 rpm, about a tenth of idle speed, so every stroke is visible.', shot: [142, 17, 168, [0, 9, 0]], on() { sp(60); setCrank('cross'); } },
  { t: 'Suck, squeeze, bang, blow', p: 'Follow one cylinder. Blue: fuel and air come in. Violet: the piston squeezes them to a tenth of the space. Orange: they burn and push. Brown: the exhaust leaves. That takes two full turns of the crank.', shot: [24, 10, 92, [-10, 13, c7.z]], tags: ['pis', 'inv', 'exv'], dur: 15, on() { sp(35, false); } },
  { t: 'Up and down becomes round and round', p: 'Each rod pushes on a crank throw 4.4 centimetres off centre. That offset is the lever that turns a straight push into rotation.', shot: [14, 4, 88, [0, 7, 12]], tags: ['crk', 'rod'], on() { sp(50, false); } },
  { t: '1-8-4-3-6-5-7-2', p: 'Something fires every 90 degrees, always in this order. It spreads the pushes along the shaft and keeps the engine smooth. The chart shows who is next.', shot: [-150, 34, 160, [0, 7, 0]], tags: ['crk'], dur: 13, on() { sp(80); } },
  { t: 'The cams keep the schedule', p: 'A belt turns each camshaft once for every two turns of the crank. Each egg-shaped lobe opens one valve at the right moment, and a red spring shuts it.', shot: [164, 16, 124, [0, 13, -14]], tags: ['cam'], on() { sp(60); } },
  { t: 'Swap the crankshaft', p: 'This is a flat-plane crank, the kind used in many racing V8s. All four throws lie in one plane, so the pistons move in mirror pairs and each side of the engine fires evenly. Compare the two in the lab below.', shot: [18, 6, 96, [0, 6, 8]], tags: ['crk'], dur: 13, on() { sp(50, false); setCrank('flat'); } },
  { t: 'Now speed it up', p: 'At 600 rpm, a real idle, there are 40 combustions a second. At 6,000 there would be 400. Every part you see does its job in a few thousandths of a second.', shot: [40, 14, 164, [0, 8, 0]], on() { sp(600); setCrank('cross'); } },
]);
st.start();
import('./lab.js').then(m => m.default(st));
