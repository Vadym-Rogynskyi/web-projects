import { THREE, createStage, makeSound, gear, extrude, roundRect, cyl, cylZ, cylX, box, cast, metal, mat, canvasTex, clamp, lerp, smooth, meshAngle, TAU, D2R } from '../lib/stage.js';
await Promise.all([document.fonts.load('400 40px "IM Fell"'), document.fonts.load('600 40px "Newsreader"')]).catch(() => { });
const st = createStage({ alt: 'Babbage Difference Engine calculating a table', span: 30, floor: -11.6, floorOpacity: .45, floorColor: '#000', fov: 27, drift: .7, exposure: 1.02,
  env: { top: '#e8c9a6', bottom: '#2a0b10', intensity: .85, panel: '#ffe6c4' }, light: { power: 2.5, pos: [18, 34, 36], color: '#ffe2bd' }, limits: { e: [-8, 60], r: [.2, 2] } });
const { scene, ui, tour, tag } = st;
const D = 31, COLS = 8, MOD = 10n ** 31n, DX = 3.35, DY = .64, x0 = c => (c - 3.5) * -DX + 1; // column 0 (the answer) on the right-hand side of the row
const M = { iron: mat('#23272a', { roughness: .45, metalness: .6 }), brass: metal('#d8a04a', .28), steel: metal('#c9c5be', .24), bronze: metal('#a8672f', .35), wood: mat('#4a2314', { roughness: .6 }), paper: mat('#f3e9d2', { roughness: .9 }) };

/* ---- the arithmetic: whole numbers only, 31 digits, like the original ---- */
const S27 = 10n ** 27n, S45 = 10n ** 45n, fx = (s, p) => { const [a, b = ''] = s.split('.'); return BigInt(a + b.padEnd(p, '0').slice(0, p)); };
const LOGE = fx('0.434294481903251827651128918916605082294397005', 45), PI = fx('3.141592653589793238462643383279502884197169399', 45);
const rdiv = (a, b) => { const n = a < 0n; if (n) a = -a; const q = (a + b / 2n) / b; return n ? -q : q; };
const FN = {
  prime: { label: 'x² + x + 41', f: n => { const x = BigInt(n); return x * x + x + 41n; }, start: 0, rows: 40, show: (v) => v.toString(), arg: n => 'x = ' + n, truth: n => (n * n + n + 41).toString() },
  log: { label: 'Logarithms', f: n => { let s = 3n * S45, x = BigInt(n); for (let k = 1n; k <= 7n; k++) s += (k % 2n ? 1n : -1n) * rdiv(LOGE * x ** k, k * 1000n ** k); return rdiv(s, S45 / S27); }, start: 1, rows: 70, show: v => dec(v, 27, 9), arg: n => 'log ' + (1000 + n), truth: n => Math.log10(1000 + n).toFixed(9) },
  sine: { label: 'Sines', f: n => { const x = rdiv(PI * BigInt(n), 1800n); let t = x, s = x; for (const k of [6n, 20n, 42n]) { t = -rdiv(rdiv(t * x, S45) * x, S45 * k); s += t; } return rdiv(s, S45 / S27); }, start: 1, rows: 160, show: v => dec(v, 27, 9), arg: n => 'sin ' + (n / 10).toFixed(1) + '°', truth: n => Math.sin(n * Math.PI / 1800).toFixed(9) },
};
FN.own = { label: 'Yours', f: n => BigInt(n) ** 3n, start: 0, rows: 200, show: v => { const neg = v > MOD / 2n; return (neg ? '−' : '') + (neg ? MOD - v : v); }, arg: n => 'x = ' + n, truth: n => FN.own.show(wrap(FN.own.f(n))) };
const dec = (v, p, k) => { const neg = v > MOD / 2n; if (neg) v = MOD - v; v = rdiv(v, 10n ** BigInt(p - k)); const s = v.toString().padStart(k + 1, '0'); return (neg ? '−' : '') + s.slice(0, -k) + '.' + s.slice(-k); };
const wrap = v => ((v % MOD) + MOD) % MOD;
const setup = fn => { const g = FN[fn], n0 = g.start, diff = (k, n) => { let s = 0n, c = 1n; for (let i = 0; i <= k; i++) { s += ((k - i) % 2 ? -1n : 1n) * c * g.f(n + i); c = c * BigInt(k - i) / BigInt(i + 1); } return s; }; return Array.from({ length: COLS }, (_, k) => wrap(diff(k, n0 - Math.floor(k / 2)))); };
const digits = v => { const s = v.toString().padStart(D, '0'), a = new Array(D); for (let i = 0; i < D; i++) a[i] = +s[D - 1 - i]; return a; };
Object.assign(st.state, { FN, setup, wrap, step(R) { for (const c of [0, 2, 4, 6]) R[c] = wrap(R[c] + R[c + 1]); for (const c of [1, 3, 5]) R[c] = wrap(R[c] + R[c + 1]); return R; } });

/* ---- 248 figure wheels ---- */
const eng = new THREE.Group(); scene.add(eng); const H = D * DY, yOf = i => (i - (D - 1) / 2) * DY;
const strip = canvasTex(2048, 128, (g, w, h) => { g.fillStyle = '#e2ac57'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px "Newsreader"'; for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#dba24a' : '#e8b767'; g.fillRect(i * w / 10, 0, w / 10, h); g.fillStyle = '#2a0f08'; g.fillText(i, (i + .5) * w / 10, h / 2 + 8); } });
const wg = new THREE.CylinderGeometry(1.18, 1.18, DY * .8, 40, 1); // u runs once round, digit 0 centred at u = .05
const wheels = new THREE.InstancedMesh(wg, [new THREE.MeshStandardMaterial({ map: strip, metalness: .72, roughness: .34 }), M.brass, M.brass], D * COLS); wheels.castShadow = wheels.receiveShadow = true; wheels.frustumCulled = false; eng.add(wheels);
const o3 = new THREE.Object3D(), white = new THREE.Color('#ffffff'), hot = new THREE.Color('#ffb0a0'), dim = new THREE.Color('#c9b9a8'); for (let i = 0; i < D * COLS; i++) wheels.setColorAt(i, dim);
const setWheel = (c, i, val) => { o3.position.set(x0(c), yOf(i), 0); o3.rotation.set(0, -(val + .5) * TAU / 10, 0); o3.scale.setScalar(1); o3.updateMatrix(); wheels.setMatrixAt(c * D + i, o3.matrix); };
/* carry arms behind: one per wheel, set in a rising spiral */
const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .16, .24).translate(.55, 0, 0), M.steel, D * COLS); arms.castShadow = true; arms.frustumCulled = false; eng.add(arms); const armPos = c => [x0(c), -2.25];
/* frame */
for (let c = 0; c < COLS; c++) { const a = cyl(.2, H + 3.4, M.steel, 20); a.position.set(x0(c), 0, 0); eng.add(a); const b = cyl(.24, H + 3.4, M.steel, 20); b.position.set(x0(c), 0, -2.25); eng.add(b); const top = cyl(.8, .4, M.bronze, 32); top.position.set(x0(c), H / 2 + 1.9, 0); eng.add(top); }
const WX = DX * 8.6; [[H / 2 + 1.35, .7], [-H / 2 - 1.35, .9]].forEach(([y, h]) => [0, -2.25].forEach(z => { const b = box(WX, h, 1.0, M.iron); b.position.set(1, y, z); eng.add(b); }));
[-1, 1].forEach(s => { const g = new THREE.Shape(); g.moveTo(-2.4, -H / 2 - 1.8); g.lineTo(2.2, -H / 2 - 1.8); g.lineTo(1.5, -H / 2 + 1); g.lineTo(1.5, H / 2 + 1); g.lineTo(2, H / 2 + 1.9); g.lineTo(-2.4, H / 2 + 1.9); g.closePath(); for (let i = 0; i < 4; i++) { const hh = new THREE.Path(), y = -H / 2 + 2.4 + i * H / 4.1; hh.moveTo(-1.1, y); hh.lineTo(.7, y); hh.lineTo(.7, y + H / 5.4); hh.absarc(-.2, y + H / 5.4, .9, 0, Math.PI, false); hh.closePath(); g.holes.push(hh); } const m = cast(new THREE.Mesh(extrude(g, .7, .06), M.iron)); m.rotation.y = -Math.PI / 2; m.position.set(1 + s * WX / 2, 0, -.9); eng.add(m); });
/* crank and drive gears */
const crank = new THREE.Group(); crank.position.set(1 + WX / 2 + 2.6, -5, 0); eng.add(crank); { const sh = cylX(.3, 5, M.steel, 20); sh.position.x = -1.2; crank.add(sh); const a = box(.4, 4.2, .7, M.iron); a.position.set(1.4, 1.9, 0); crank.add(a); const h = cylX(.36, 2.6, M.wood, 20); h.position.set(2.8, 3.8, 0); crank.add(h); }
const g1 = gear(24, .2, .6, M.brass, { bevel: .03 }), g2 = gear(60, .2, .6, M.brass, { spokes: 6, bevel: .03 }); const gh = new THREE.Group(); gh.rotation.y = Math.PI / 2; gh.position.set(1 + WX / 2 + 1.2, -5, 0); eng.add(gh); gh.add(g1, g2); g2.position.y = 8.4;
/* printer: a roll of paper with the finished table */
const lines = []; const paperTex = canvasTex(512, 1024, g => { g.fillStyle = '#f5ecd7'; g.fillRect(0, 0, 512, 1024); });
const paper = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 11.2, 1, 20), mat('#fff', { map: paperTex, roughness: .9, side: THREE.DoubleSide })); { const p = paper.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, y > 3 ? -Math.pow((y - 3) * .42, 2) : y < -4 ? Math.pow((-4 - y) * .9, 2) * .6 : 0); } paper.geometry.computeVertexNormals(); } paper.position.set(1 - WX / 2 - 4.7, .4, 1.2); paper.castShadow = paper.receiveShadow = true; eng.add(paper); paper.rotation.y = .32;
{ const r = cylX(.75, 6.4, M.wood, 32); r.position.set(1 - WX / 2 - 4.7, 5.6, .0); r.rotation.y = .32; eng.add(r); const b = box(7, 5.6, 3.4, M.iron); b.position.set(1 - WX / 2 - 4.7, -8.7, 0); eng.add(b); const b2 = box(6.4, .5, 3, M.brass); b2.position.set(1 - WX / 2 - 4.7, -5.7, 0); eng.add(b2); }
function drawPaper() { const g = paperTex.ctx; g.fillStyle = '#f5ecd7'; g.fillRect(0, 0, 512, 1024); g.fillStyle = '#2a0f08'; g.textAlign = 'left'; g.font = '400 50px "IM Fell"'; g.fillText(FN[fn].label, 40, 92); g.fillRect(40, 112, 432, 3); g.font = '600 38px "Newsreader"'; lines.slice(-15).forEach((l, i) => { g.textAlign = 'left'; g.fillText(l[0], 40, 172 + i * 54); g.textAlign = 'right'; g.fillText(l[1], 472, 172 + i * 54); }); paperTex.needsUpdate = true; }

let fn = 'prime', R, n, half, t = 0, plan = [], speed = .25;
const rA = ui.read('a', 'Now calculating'), rV = ui.read('v', 'Engine says'), rT = ui.read('t', 'Calculated directly'), rC = ui.read('c', 'Rows without a mistake'); let okRows = 0;
const fs = ui.seg('Table to print', Object.entries(FN).filter(([k]) => k !== 'own').map(([k, v]) => [k, v.label]), 'prime', v => load(v));
const sp = ui.slider('Turns of the handle', 0, 120, 1, 15, v => v + ' a minute', v => { speed = v / 60; }); const snd = makeSound(st, 'Machine sound');
function report() { const a = FN[fn].show(R[0]), b = FN[fn].truth(n); rA(FN[fn].arg(n)); rV(a); rT(b); lines.push([FN[fn].arg(n), a]); if (a === b) okRows++; else okRows = 0; rC(okRows + ''); drawPaper(); }
function load(f) { fn = f; R = setup(f); n = FN[f].start; half = 0; t = 0; plan = []; lines.length = 0; okRows = 0; for (let c = 0; c < COLS; c++) digits(R[c]).forEach((d, i) => setWheel(c, i, d)); wheels.instanceMatrix.needsUpdate = true; report(); }
/* one half-turn: the add happens on every wheel at once, then carries ripple upward */
function planHalf() { const src = half ? [1, 3, 5] : [0, 2, 4, 6]; plan = src.map(c => { const a = digits(R[c]), b = digits(R[c + 1]), carry = []; let k = 0; for (let i = 0; i < D; i++) { carry[i] = k; k = a[i] + b[i] + k > 9 ? 1 : 0; } return { c, a, b, carry }; }); for (let i = 0; i < D * COLS; i++) { const c = Math.floor(i / D); wheels.setColorAt(i, src.includes(c) ? white : src.includes(c - 1) ? hot : dim); } wheels.instanceColor.needsUpdate = true; }
st.state.runOwn = (c, label) => { FN.own.f = n => { let v = 0n; const x = BigInt(n); for (let i = 7; i >= 0; i--) v = v * x + BigInt(c[i]); return v; }; FN.own.label = label.length > 20 ? 'Your formula' : label; tour.pause(); fs.set('own', false); load('own'); sp.set(40); st.setShot([-14, 6, 74, [-3, -.5, 0]]); };
st.state.slip = c => { tour.pause(); R[c] = wrap(R[c] + 1n); digits(R[c]).forEach((d, i) => setWheel(c, i, d)); plan = []; okRows = 0; st.setShot([-14, 6, 74, [-3, -.5, 0]]); };
load('prime'); let tot = 0;
st.onUpdate((dt) => {
  const d = Math.min(.45, dt * speed * 2); t += d; tot += d / 2; if (!plan.length) planHalf();
  if (t >= 1) { plan.forEach(p => { R[p.c] = wrap(R[p.c] + R[p.c + 1]); digits(R[p.c]).forEach((v, i) => setWheel(p.c, i, v)); }); if (!half) { n++; report(); snd.click(900, .09, .8, 2); } half = 1 - half; t -= 1; if (n >= FN[fn].start + FN[fn].rows) load(fn); planHalf(); }
  const add = smooth(t / .5); plan.forEach(p => { for (let i = 0; i < D; i++) setWheel(p.c, i, p.a[i] + p.b[i] * add + p.carry[i] * smooth((t - .52 - .4 * i / D) / .07)); }); wheels.instanceMatrix.needsUpdate = true;
  for (let c = 0; c < COLS; c++) for (let i = 0; i < D; i++) { const [x, z] = armPos(c); o3.position.set(x, yOf(i), z); o3.rotation.set(0, tot * TAU * 2 - i * .2 + c * Math.PI, 0); o3.updateMatrix(); arms.setMatrixAt(c * D + i, o3.matrix); } arms.instanceMatrix.needsUpdate = true;
  crank.rotation.x = tot * TAU; g1.rotation.z = -tot * TAU; g2.rotation.z = meshAngle(-tot * TAU, 24, 60, Math.PI / 2); if (speed > 0 && Math.floor(tot * 24) !== Math.floor((tot - d / 2) * 24)) snd.click(1500, .02, .12, 3);
});
tag('ans', 'The answer', eng, [x0(0), H / 2 + .4, 1.2]); tag('d1', 'First difference', eng, [x0(1), H / 2 + .4, 1.2]); tag('d2', 'Second difference', eng, [x0(2), H / 2 + .4, 1.2]); tag('d7', 'Seventh difference', eng, [x0(7), H / 2 + .4, 1.2]); tag('un', 'Units', eng, [x0(0) + 1.1, yOf(0), 1]); tag('car', 'Carry arms', eng, [x0(4), 0, -2.6]); tag('prn', 'Printed table', paper, [0, 5, 0]); tag('cr', 'Handle', crank, [2.8, 3.8, 0]);
const T = (f, s) => () => { if (f !== fn) { fs.set(f); } sp.set(s); };
tour.set([
  { t: 'A computer made of brass', p: 'Charles Babbage drew this machine in the 1840s. It has no electricity and no program: one person turns a handle, and correct mathematical tables come out. It was first built complete, to his drawings, in 2002.', shot: [20, 9, 92, [0, -1, 0]], tags: ['cr'], dur: 13, on: T('prime', 15) },
  { t: 'Numbers are towers', p: 'Each column holds one number, 31 digits tall, with the units at the bottom. Read the answer on the right-hand column. For x² + x + 41 the first answers are 41, 43, 47, 53, 61: all prime.', shot: [8, 3, 27, [x0(1) + .4, yOf(5), 0]], tags: ['ans', 'un'], dur: 13, on: T('prime', 15) },
  { t: 'It only ever adds', p: 'Each column adds itself to the one beside it. That is all. By a trick called the method of differences, seven simple additions replace powers and multiplication.', shot: [-12, 10, 58, [2, 2, 0]], tags: ['ans', 'd1', 'd2', 'd7'], dur: 12, on: T('prime', 24) },
  { t: 'Carrying the one', p: 'When a wheel passes 9, the wheel above must move up one. Arms arranged in a rising spiral deal with the carries one after another, so a chain like 99,999 + 1 still comes out right.', shot: [158, 14, 40, [2, 0, -2]], tags: ['car'], dur: 11, on: T('log', 20) },
  { t: 'Real tables, checked as you watch', p: 'Now it is printing logarithms to nine decimals. The reading "Calculated directly" comes from your own device. Sailors and engineers depended on tables like this, and errors in hand-made ones could be costly.', shot: [-34, 6, 40, [-15, 0, 1]], tags: ['prn'], dur: 14, on: T('log', 40) },
  { t: 'Two turns of the handle a second', p: 'The engine changes nothing in its method when it goes faster. Set the speed yourself, or switch to the sine table.', shot: [28, 14, 76, [0, -1.5, 0]], dur: 12, on: T('sine', 120) },
]);
st.start();
import('./lab.js').then(m => m.default(st));
