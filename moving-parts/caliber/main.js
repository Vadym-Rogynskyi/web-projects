import { THREE, createStage, makeSound, gear, gearShape, extrude, meshAngle, cylZ, cast, metal, mat, glass, link, tube, canvasTex, clamp, lerp, smooth, TAU, D2R } from '../lib/stage.js';

await Promise.all([document.fonts.load('600 60px "Josefin Sans"'), document.fonts.load('400 34px "Josefin Sans"')]).catch(() => { });
const st = createStage({ alt: 'A mechanical watch movement running in real time', span: 22, floor: null, offset: [0, -.05], fov: 26, exposure: 1.02, drift: .8, fitAspect: 1.25,
  env: { top: '#dfe8ee', bottom: '#59636b', intensity: .95 }, light: { power: 2.3, pos: [14, 26, 34] }, limits: { e: [-85, 85], r: [.25, 2.2] } });
const { scene, ui, tour, tag } = st;
const under = new THREE.DirectionalLight('#ffffff', 2.6); under.position.set(-14, -30, -12); scene.add(under); const under2 = new THREE.DirectionalLight('#dfe9ff', 1.1); under2.position.set(16, -20, 14); scene.add(under2);
const M = { plate: metal('#aab2b8', .42), brass: metal('#d6ab58', .26), gold: metal('#e8bd6a', .2), steel: metal('#cfd6dc', .2), dark: metal('#5b646c', .32), blue: metal('#2347c4', .22), rhod: metal('#c3cad0', .34), ruby: new THREE.MeshPhysicalMaterial({ color: '#b00030', roughness: .12, metalness: 0, clearcoat: 1, envMapIntensity: .5 }), spring: metal('#33509f', .3) };

/* ---- the train: real tooth counts. Lengths in millimetres. ---- */
const Z = { barrel: 72, cPin: 12, center: 80, tPin: 10, third: 75, fPin: 10, fourth: 70, ePin: 7, escape: 15, cannon: 12, minute: 36, mPin: 10, hour: 40 };
const pol = (o, r, deg) => ({ x: o.x + r * Math.cos(deg * D2R), y: o.y + r * Math.sin(deg * D2R) });
const m1 = .2, m2 = .13, m3 = .12, m4 = .115, Re = 2.6;
const P = { center: { x: 0, y: 0 } };
P.barrel = pol(P.center, (Z.barrel + Z.cPin) * m1 / 2, 125);
P.third = pol(P.center, (Z.center + Z.tPin) * m2 / 2, -20);
P.fourth = pol(P.third, (Z.third + Z.fPin) * m3 / 2, 235);
P.escape = pol(P.fourth, (Z.fourth + Z.ePin) * m4 / 2, 195);
P.pallet = pol(P.escape, Re / Math.cos(30 * D2R), 165);
P.balance = pol(P.pallet, 3.75, 148);
const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

const watch = new THREE.Group(); scene.add(watch); watch.rotation.x = -Math.PI / 2; // lie flat, bridge side up
const parts = []; // every part knows its home height and how far it lifts
const add = (obj, p, z, lift) => { const g = new THREE.Group(); g.add(obj); g.position.set(p.x, p.y, z); watch.add(g); parts.push({ g, z, lift }); return g; };
const wheel = (n, m, th, material, o) => gear(n, m, th, material, { spokes: 5, rim: .13, hub: .2, bevel: .02, ...o });
const arbor = (g, r, z0, z1, material = M.steel) => { const a = cylZ(r, z1 - z0, material, 20); a.position.z = (z0 + z1) / 2; g.add(a); return a; };

// main plate with recesses drawn as pearling
{ const s = new THREE.Shape().absarc(0, 0, 15.2, 0, TAU); [[P.barrel, 1.1], [P.balance, 1.0], [P.fourth, .5], [P.third, .5], [P.escape, .5], [P.pallet, .4], [P.center, .8]].forEach(([p, r]) => s.holes.push(new THREE.Path().absarc(p.x, p.y, r, 0, TAU, true)));
  const pearl = canvasTex(1024, 1024, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) { const cx = x * 24 + (y % 2) * 12, cy = y * 24, gr = g.createRadialGradient(cx, cy, 1, cx, cy, 15); gr.addColorStop(0, '#cfd4d8'); gr.addColorStop(.7, '#f4f6f8'); gr.addColorStop(1, '#b7bec4'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 14.5, 0, TAU); g.fill(); } });
  pearl.wrapS = pearl.wrapT = THREE.RepeatWrapping; pearl.repeat.set(1 / 30, 1 / 30); pearl.offset.set(.5, .5);
  const pm = metal('#929ba3', .45, { map: pearl, roughnessMap: pearl }); const plate = cast(new THREE.Mesh(extrude(s, 1, .12, 64), [pm, M.rhod])); add(plate, P.center, 0, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(15.2, .22, 16, 160), M.gold); cast(rim); add(rim, P.center, .1, 0); }
const jewel = (p, z, lift, r = .42) => { const g = new THREE.Group(); const t = cast(new THREE.Mesh(new THREE.TorusGeometry(r * .68, r * .36, 12, 32), M.ruby)); t.scale.z = .7; const c = cast(new THREE.Mesh(new THREE.TorusGeometry(r * 1.2, r * .18, 10, 32), M.gold)); g.add(t, c); return add(g, p, z, lift); };

// barrel with the mainspring showing
const gBarrel = add(wheel(Z.barrel, m1, .5, M.gold, { spokes: 0, hole: 6.2 }), P.barrel, 1.25, 5);
{ const drum = cast(new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.35, 1.1, 90, 1, true), M.gold)); drum.material = drum.material.clone(); drum.material.side = THREE.DoubleSide; drum.rotation.x = Math.PI / 2; drum.position.z = .15; gBarrel.add(drum); const base = cylZ(6.3, .1, metal('#f0cf8c', .5), 80); base.position.z = -.35; gBarrel.add(base);
  const sp = []; for (let i = 0; i <= 900; i++) { const u = i / 900, a = u * TAU * 11; sp.push(new THREE.Vector3(Math.cos(a) * lerp(1.5, 6.1, Math.pow(u, .85)), Math.sin(a) * lerp(1.5, 6.1, Math.pow(u, .85)), .2)); }
  const ribbon = new THREE.BufferGeometry(), v = [], ix = []; sp.forEach((q, i) => { v.push(q.x, q.y, -.25, q.x, q.y, .62); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k, k + 1, k - 1); } }); ribbon.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); ribbon.setIndex(ix); ribbon.computeVertexNormals(); const rm = new THREE.Mesh(ribbon, metal('#8d99a5', .25, { side: THREE.DoubleSide })); gBarrel.add(cast(rm)); arbor(gBarrel, 1.4, -.6, 1); }

// the wheels, each with its pinion on the same arbor
const mk = (n, m, zw, pn, pm_, zp, p, lift, material = M.gold) => { const g = add(wheel(n, m, .26, material), p, 0, lift); g.children[0].position.z = zw; const pin = gear(pn, pm_, .95, M.steel, { ded: 1.05 }); pin.position.z = zp; g.add(pin); g.wheel = g.children[0]; g.pin = pin; return g; };
const gCenter = mk(Z.center, m2, 2.75, Z.cPin, m1, 1.25, P.center, 9.5);
const gThird = mk(Z.third, m3, 1.45, Z.tPin, m2, 2.75, P.third, 7.5);
const gFourth = mk(Z.fourth, m4, 2.2, Z.fPin, m3, 1.45, P.fourth, 8.6);
arbor(gCenter, .34, -1, 4.4); arbor(gThird, .2, -.4, 4.4); arbor(gFourth, .18, -3, 4.4);
// escape wheel: 15 club teeth
const escShape = new THREE.Shape(); for (let i = 0; i < 15; i++) { const a = i * TAU / 15, q = (r, d, first) => { const x = r * Math.cos(a + d * D2R), y = r * Math.sin(a + d * D2R); first ? escShape.moveTo(x, y) : escShape.lineTo(x, y); }; q(1.95, -17, !i); q(1.95, -8.5); q(2.1, -5.2); q(2.52, -4.4); q(2.6, 0); q(2.44, .4); q(2.1, -1.2); q(1.95, 1); }
escShape.closePath(); for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = i * TAU / 4; h.absarc(0, 0, 1.62, a + .1, a + TAU / 4 - .1, false); h.absarc(0, 0, .6, a + TAU / 4 - .25, a + .25, true); h.closePath(); escShape.holes.push(h); }
const gEsc = add(cast(new THREE.Mesh(extrude(escShape, .24, .02, 24), M.steel)), P.escape, 0, 9.6); gEsc.children[0].position.z = 1.45; { const pin = gear(Z.ePin, m4, .9, M.steel, { ded: 1 }); pin.position.z = 2.2; gEsc.add(pin); gEsc.pin = pin; arbor(gEsc, .14, -.4, 4.4); }

// pallet fork with ruby stones
const gFork = add(new THREE.Group(), P.pallet, 1.45, 10.4); const aPE = ang(P.pallet, P.escape), aPB = ang(P.pallet, P.balance);
{ const f = gFork.children[0], L = Re * Math.tan(30 * D2R);
  [1, -1].forEach(s => { const q = { x: L * Math.cos(aPE + s * 60 * D2R), y: L * Math.sin(aPE + s * 60 * D2R) }, arm = link(L * .92, .2, .22, M.steel, { eye: .24, hole: 0 }); arm.rotation.z = aPE + s * 60 * D2R; f.add(arm);
    const stone = cast(new THREE.Mesh(new THREE.BoxGeometry(.24, .86, .3), M.ruby)); stone.position.set(q.x * .93, q.y * .93, 0); stone.rotation.z = aPE + s * 14 * D2R + Math.PI / 2; f.add(stone); });
  const lever = link(2.75, .2, .22, M.steel, { eye: .3, hole: 0 }); lever.rotation.z = aPB; f.add(lever);
  [1, -1].forEach(s => { const horn = link(.55, .13, .22, M.steel, { eye: .1, hole: 0 }); horn.position.set(2.75 * Math.cos(aPB), 2.75 * Math.sin(aPB), 0); horn.rotation.z = aPB + s * .62; f.add(horn); }); arbor(f, .16, -1.6, 2.6); }

// balance wheel, roller jewel and hairspring
const gBal = add(new THREE.Group(), P.balance, 0, 14.5); { const b = gBal.children[0]; const rim = cast(new THREE.Mesh(new THREE.TorusGeometry(4.25, .24, 16, 120), M.gold)); rim.position.z = 3.5; rim.scale.z = 1.5; b.add(rim);
  for (let i = 0; i < 3; i++) { const a = link(4.2, .3, .22, M.gold, { eye: .34, hole: 0 }); a.position.z = 3.5; a.rotation.z = i * TAU / 3; b.add(a); }
  for (let i = 0; i < 12; i++) { const a = (i + .5) * TAU / 12, w = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, .42, 14), i % 3 ? M.gold : M.blue); w.position.set(4.6 * Math.cos(a), 4.6 * Math.sin(a), 3.5); w.rotation.z = a - Math.PI / 2; b.add(cast(w)); }
  const roller = cylZ(1.15, .14, M.steel, 40); roller.position.z = 1.95; b.add(roller); const rj = cylZ(.13, .62, M.ruby, 12); rj.position.set(.88, 0, 1.6); b.add(rj); arbor(b, .2, -.4, 5.3); }
const N = 460, K = 5, hsGeo = new THREE.BufferGeometry(), hsPos = new Float32Array((N + 1) * K * 3), hsIdx = []; for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; hsIdx.push(a, a + K, b, b, a + K, b + K); }
hsGeo.setAttribute('position', new THREE.BufferAttribute(hsPos, 3)); hsGeo.setIndex(hsIdx); const hs = cast(new THREE.Mesh(hsGeo, M.spring)); hs.frustumCulled = false; const gHair = add(hs, P.balance, 4.35, 17.5);
const hairspring = th => { const r = i => lerp(.42, 2.75, i / N); for (let i = 0; i <= N; i++) { const u = i / N, a = u * TAU * 11 + th * (1 - u) + 2.2, breathe = 1 + .05 * (th / 4.7) * Math.sin(u * Math.PI), R = r(i) * breathe; for (let j = 0; j < K; j++) { const q = j / K * TAU, k = (i * K + j) * 3; hsPos[k] = (R + .035 * Math.cos(q)) * Math.cos(a); hsPos[k + 1] = (R + .035 * Math.cos(q)) * Math.sin(a); hsPos[k + 2] = .1 * Math.sin(q); } } hsGeo.attributes.position.needsUpdate = true; hsGeo.computeVertexNormals(); };

// skeleton bridges, screws and jewels
const covers = [];
const bridge = (list, z, lift, w = 1.15, material = M.dark) => { const g = new THREE.Group(); for (let i = 0; i < list.length - 1; i++) { const [a, b] = [list[i], list[i + 1]], L = link(Math.hypot(b.x - a.x, b.y - a.y), w, .55, material, { eye: w * .92, hole: 0, bevel: .1 }); L.position.set(a.x, a.y, 0); L.rotation.z = ang(a, b); g.add(L); } covers.push(add(g, P.center, z, lift)); return g; };
const screw = (p, z, lift, r = .55) => { const g = new THREE.Group(), h = cylZ(r, .3, M.blue, 32), s = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, r * .24, .06), mat('#0a1330')); s.position.z = .14; s.rotation.z = p.x * 3; g.add(h, s); covers.push(add(g, p, z, lift)); };
const pillar = (p, z1) => { const c = cylZ(.62, z1 - .4, M.rhod, 28); add(c, p, (z1 + .4) / 2, 0); };
const S = { a: pol(P.center, 13.6, 92), b: pol(P.center, 13.4, 158), c: pol(P.center, 13.3, 5), d: pol(P.center, 13.4, -62), e: pol(P.center, 13.6, 183), f: pol(P.center, 13.7, -118) };
bridge([S.a, P.barrel, S.b], 4.0, 13, 1.5); bridge([S.c, P.third, P.center, S.a], 4.45, 13.6, 1.05); bridge([P.third, P.fourth, S.d], 4.45, 13.6, .95); bridge([P.fourth, P.escape, S.f], 4.45, 13.6, .85); bridge([S.e, P.balance], 5.55, 21, 1.25);
[S.a, S.b, S.c, S.d, S.f].forEach(p => { pillar(p, 4.2); screw(p, 4.9, 15.2); }); pillar(S.e, 5.3); screw(S.e, 5.98, 22.4);
[P.third, P.fourth, P.escape].forEach(p => covers.push(jewel(p, 4.76, 14.4))); covers.push(jewel(P.center, 4.76, 14.4, .55), jewel(P.balance, 5.86, 21.9, .6), jewel(P.barrel, 4.3, 14, .8), gHair);
const rimParts = gBal.children[0].children.filter(o => o.position.z === 3.5);
const reveal = on => { covers.forEach(g => g.visible = !on); rimParts.forEach(o => o.visible = !on); };

// dial side: motion works, dial, hands
const back = -1; const gCannon = add(gear(Z.cannon, .2, .5, M.steel, {}), P.center, -1.0, -3.4); const pm2 = pol(P.center, 4.8, 60);
const gMin = add(gear(Z.minute, .2, .22, M.brass, { spokes: 4 }), pm2, -.95, -3.2), gMinP = gear(Z.mPin, .192, .5, M.steel, {}); gMinP.position.z = -.4; gMin.add(gMinP);
const gHour = add(gear(Z.hour, .192, .22, M.gold, { hole: 1.1, spokes: 0 }), P.center, -1.35, -4.4);
const dialTex = canvasTex(2048, 2048, (g, w) => { const c = w / 2, R = c * .985; g.fillStyle = '#f7f8f8'; g.fillRect(0, 0, w, w); g.translate(c, c);
  for (let i = 0; i < 360; i++) { g.save(); g.rotate(i * D2R); g.fillStyle = `rgba(110,125,135,${.03 + .05 * Math.abs(Math.sin(i * 7.3))})`; g.fillRect(0, 0, R, 6); g.restore(); }
  g.strokeStyle = g.fillStyle = '#17202a'; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * 6 * D2R); g.fillRect(-(i % 5 ? 2 : 5), -R * .95, i % 5 ? 4 : 10, R * (i % 5 ? .035 : .06)); if (i % 5 === 0 && i !== 30) { g.fillStyle = '#2347c4'; g.beginPath(); g.moveTo(-13, -R * .84); g.lineTo(13, -R * .84); g.lineTo(7, -R * .62); g.lineTo(-7, -R * .62); g.fill(); g.fillStyle = '#17202a'; } g.restore(); }
  g.textAlign = 'center'; g.font = '600 62px "Josefin Sans"'; g.fillText('CALIBER', 0, -R * .34); g.font = '400 34px "Josefin Sans"'; g.fillText('18,000 beats an hour', 0, -R * .28);
  });
const dialDisc = new THREE.Mesh(new THREE.CircleGeometry(15, 128), mat('#ffffff', { map: dialTex, roughness: .5 })); dialDisc.rotation.y = Math.PI; const gDial = add(new THREE.Group(), P.center, -2.0, -8); gDial.children[0].add(dialDisc); dialDisc.receiveShadow = true; { const b = new THREE.Mesh(new THREE.CircleGeometry(15, 96), M.rhod); gDial.children[0].add(b); }
// small-seconds register sits exactly over the fourth wheel
{ const t = canvasTex(512, 512, (g, w) => { g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2); g.fillStyle = '#e9edef'; g.beginPath(); g.arc(0, 0, 250, 0, TAU); g.fill(); g.strokeStyle = '#17202a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 244, 0, TAU); g.stroke(); g.fillStyle = '#17202a'; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * 6 * D2R); g.fillRect(-(i % 5 ? 1.2 : 3), -236, i % 5 ? 2.4 : 6, i % 5 ? 18 : 32); g.restore(); } g.font = '600 46px "Josefin Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['60', '15', '30', '45'].forEach((s, i) => g.fillText(s, Math.sin(i * Math.PI / 2) * 168, -Math.cos(i * Math.PI / 2) * 168)); }); const d = new THREE.Mesh(new THREE.CircleGeometry(3.1, 64), mat('#fff', { map: t, transparent: true, roughness: .5 })); d.rotation.y = Math.PI; d.position.set(P.fourth.x, P.fourth.y, -.03); gDial.children[0].add(d); }
const handGeo = (L, w, tail) => { const s = new THREE.Shape(); s.moveTo(-w * .4, -tail); s.lineTo(w * .4, -tail); s.lineTo(w, L * .62); s.lineTo(0, L); s.lineTo(-w, L * .62); s.closePath(); return extrude(s, .16, .04, 8); };
const hand = (L, w, tail, z, lift, p, hub) => { const g = add(cast(new THREE.Mesh(handGeo(L, w, tail), M.blue)), p, z, lift); const h = cylZ(hub, .24, M.blue, 32); g.add(h); return g; };
const hHour = hand(8.2, .62, 1.8, -2.5, -10.2, P.center, .9), hMin = hand(12.6, .42, 2.2, -2.85, -11.6, P.center, .7), hSec = hand(2.7, .1, .9, -2.3, -9.4, P.fourth, .26);

/* ---- motion: everything follows from the count of balance swings ---- */
const LIFT = 26 * D2R, BEAT = 5; let speed = 1, explode = 0, goalEx = 0, amp = 270 * D2R, simT = null, lastBeat = -1;
const secs = d => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
const aEP = ang(P.escape, P.pallet), a4E = ang(P.fourth, P.escape), a34 = ang(P.third, P.fourth), aC3 = ang(P.center, P.third), aBC = ang(P.barrel, P.center);
export function solve(t) { // t: seconds since midnight
  const v = t * BEAT, n = Math.floor(v), f = v - n;                 // n: beats completed, one every half swing
  const th = amp * Math.cos(Math.PI * v), dir = n % 2 ? 1 : -1;      // balance crosses centre halfway through each beat
  const pass = clamp((dir * th + LIFT) / (2 * LIFT)), step = smooth(pass);
  const V = n + step;                                                // escape wheel has advanced V half-teeth
  const esc = V * 12 * D2R;                                          // 15 teeth, two beats per tooth: 12 degrees a beat
  const fourth = esc * Z.ePin / Z.fourth, third = fourth * Z.fPin / Z.third, center = third * Z.tPin / Z.center, barrel = center * Z.cPin / Z.barrel, hour = center * Z.cannon / Z.minute * Z.mPin / Z.hour;
  return { th, V, n, esc, fourth, third, center, barrel, hour, fork: (n % 2 ? 1 : -1) * lerp(-1, 1, step), pass };
}
st.state.solve = solve;
const rTime = ui.read('t', 'Movement time'), rBeat = ui.read('b', 'Beats since midnight'), rErr = ui.read('e', 'Against your clock'), rAmp = ui.read('a', 'Balance angle now');
const spd = ui.seg('Speed', [[.04, 'Slow'], [1, 'Real time'], [60, '60×'], [720, '720×']], 1, v => { speed = v; if (v === 1) simT = null; });
const exS = ui.slider('Take it apart', 0, 100, 1, 0, v => v + '%', (v, user) => { goalEx = v / 100; if (user) tour.pause(); });
const snd = makeSound(st, 'Ticking');

st.onUpdate((dt, time) => {
  const real = secs(new Date()); if (simT == null) simT = real; if (speed === 1) { const d = real - simT; simT = Math.abs(d) > .3 ? simT + d * Math.min(1, dt * 5) : real; if (Math.abs(real - simT) < .02) simT = real; } else simT += dt * speed;
  const q = solve(((simT % 86400) + 86400) % 86400);
  // pinions sit on the same arbor as their wheel, so each group turns as one piece
  const e = -(q.esc % (TAU * 30)) + aEP + 30 * D2R; gEsc.rotation.z = e; gEsc.pin.rotation.z = 0;
  const r4 = meshAngle(-q.esc, Z.ePin, Z.fourth, a4E + Math.PI); gFourth.rotation.z = r4; gEsc.pin.rotation.z = -q.esc - e;
  const r3 = meshAngle(q.fourth, Z.fPin, Z.third, a34 + Math.PI); gThird.rotation.z = r3; gFourth.pin.rotation.z = q.fourth - r4;
  const rc = meshAngle(-q.third, Z.tPin, Z.center, aC3 + Math.PI); gCenter.rotation.z = rc; gThird.pin.rotation.z = -q.third - r3;
  const rb = meshAngle(q.center, Z.cPin, Z.barrel, aBC + Math.PI); gBarrel.rotation.z = rb; gCenter.pin.rotation.z = q.center - rc;
  gFork.rotation.z = q.fork * 7 * D2R; gBal.rotation.z = q.th + aPB + Math.PI; hairspring(q.th);
  gCannon.rotation.z = q.center; const a60 = 60 * D2R; gMin.rotation.z = meshAngle(q.center, Z.cannon, Z.minute, a60); gHour.rotation.z = meshAngle(gMin.rotation.z, Z.mPin, Z.hour, a60 + Math.PI);
  hSec.rotation.z = q.fourth; hMin.rotation.z = q.center; hHour.rotation.z = q.hour;
  explode += (goalEx - explode) * (1 - Math.exp(-dt * 2.6)); parts.forEach(p => { p.g.position.z = p.z + p.lift * explode; });
  if (q.V >= 0 && q.n !== lastBeat) { if (speed <= 1) snd.click(q.n % 2 ? 4200 : 3500, .025, .55, 4); lastBeat = q.n; }
  const s = simT % 86400, hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = Math.floor(s) % 60; rTime([hh, mm, ss].map(x => String(x).padStart(2, '0')).join(':')); rBeat(Math.floor(s * BEAT).toLocaleString('en-US')); const er = simT - real; rErr(Math.abs(er) < .3 ? 'In step' : (er > 0 ? '+' : '−') + (Math.abs(er) > 90 ? Math.round(Math.abs(er) / 60) + ' min' : Math.abs(er).toFixed(1) + ' s')); rAmp(speed > 2 ? 'Blurred' : Math.round(q.th / D2R) + '°');
});

const W = (p, z) => { const v = new THREE.Vector3(p.x, z, -p.y); return v; };
tag('bal', 'Balance wheel', gBal, [0, 4.3, 3.7]); tag('hair', 'Hairspring', gHair, [1.4, -1.4, .1]); tag('fork', 'Pallet fork', gFork, [0, 0, .3]); tag('esc', 'Escape wheel, 15 teeth', gEsc, [0, 0, 1.6]);
tag('bar', 'Mainspring barrel, 72 teeth', gBarrel, [0, 0, .7]); tag('cen', 'Centre wheel, 80 teeth', gCenter, [0, 0, 2.9]); tag('thi', 'Third wheel, 75', gThird, [0, 0, 1.6]); tag('fou', 'Fourth wheel, 70', gFourth, [0, 0, 2.3]);
tag('hou', 'Hour wheel, 40', gHour, [0, 0, -.1]); tag('min', 'Minute wheel, 36', gMin, [0, 0, 0]); tag('jew', 'Ruby bearings', parts[0].g, [P.third.x, P.third.y, 5]);
const C = p => [p.x, 2, -p.y];
const sp = v => { spd.set(v); reveal(false); }, ex = v => exS.set(v);
tour.set([
  { t: 'It is telling the right time', p: 'Every wheel here is turning at its true rate, driven by the swing of the balance on the left. The movement is set to your clock and stays with it.', shot: [18, 46, 78, [0, 0, 1]], tags: [], on() { sp(1); ex(0); } },
  { t: 'Five beats a second', p: 'The balance swings back and forth, held by a hairspring thinner than a hair. Each swing takes exactly a fifth of a second, whether it is wide or narrow. That steadiness is the whole secret of a watch.', shot: [-24, 42, 27, C(P.balance)], tags: ['bal', 'hair'], on() { sp(1); ex(0); } },
  { t: 'Lock, release, push', p: 'Slowed down 25 times, with the bridges and balance rim hidden. A tooth of the escape wheel rests on a ruby. The balance knocks the fork across, the tooth slips free and gives a small push back, and the other ruby catches the next tooth.', shot: [-12, 66, 20, C({ x: -3.9, y: -6.9 })], tags: ['esc', 'fork'], dur: 15, on() { sp(.04); ex(0); reveal(true); } },
  { t: 'Take it apart', p: 'Bridges, jewels and screws lift away in the order a watchmaker would remove them. Nothing stops: the train keeps running in mid-air.', shot: [32, 20, 92, [0, 4, 0]], tags: ['bal', 'cen', 'bar', 'jew'], dur: 13, on() { sp(1); ex(100); } },
  { t: 'From one turn a minute to one an hour', p: 'The fourth wheel turns once a minute and carries the seconds hand. Two more pairs of gears slow that down exactly 60 times, so the centre wheel can carry the minute hand.', shot: [8, 60, 46, [1, 4, 2]], tags: ['cen', 'thi', 'fou', 'bar'], on() { sp(60); ex(38); } },
  { t: 'The other side', p: 'Turn the watch over and it becomes familiar. Behind the dial, two last gear pairs divide by 12 for the hour hand. At 720 times real speed, a day goes past in two minutes.', shot: [172, -58, 74, [0, -1, 0]], tags: [], on() { sp(720); ex(0); } },
  { t: 'Back in step', p: 'Real time again. The hands sweep round to rejoin your clock, and the seconds hand moves in five small steps every second, just as it does on a real 18,000-beat watch.', shot: [186, -70, 66, [0, -1, 0]], tags: [], on() { sp(1); ex(0); } },
]);
st.start();
