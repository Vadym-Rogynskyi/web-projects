// Population Pyramid — a cohort model of a country: each year people age one year, babies are born according to
// the fertility rate, and deaths follow a mortality curve set by life expectancy. Watch a young, wide-based
// pyramid turn into a column and then an upside-down vase as fertility falls (the demographic transition).
// This is a teaching model, not data for a real country.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const A = 101;
export async function create(canvas, { params, mode }) {
  const P = { tfr: 5.5, life: 55, speed: 4, ...params };
  const st = stage(canvas, mode, { clear: 0x0d0b10, cam: { radius: 34, posterRadius: 29, phi: 1.3, theta: 0.5, target: [0, 9, -4], auto: 0.01 }, hemi: [0xffffff, 0x302830, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const G = 21; // 5-year groups 0–4 … 100+
  const NL = 6, layers = []; for (let l = 0; l < NL; l++) { const mk = (c) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.78, 1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, transparent: l > 0, opacity: l > 0 ? 0.28 - l * 0.035 : 1, depthWrite: l === 0 }), G); m.frustumCulled = false; scene.add(m); return m; }; layers.push({ m: mk(0x4a9aff), f: mk(0xff6a9a), pop: null }); }
  for (let gI = 0; gI < G; gI += 2) { const t = text(gI * 5 + (gI === 20 ? '+' : '–' + (gI * 5 + 4)), { size: 0.5, color: '#c8c0d0' }); t.position.set(0, gI * 0.8 + 0.4, 1.2); scene.add(t); }
  const yl = text('', { size: 1 }); scene.add(yl); let yLabel = null;
  let pop = new Float64Array(A), year = 1950, acc = 0, hist = [];
  const mort = (a) => { const k = Math.exp(-(P.life - 30) / 22); const infant = 0.25 * k; return Math.min(1, (a === 0 ? infant : a < 5 ? infant * 0.1 : 0) + 0.0005 + 0.00004 * Math.exp(0.085 * a) * Math.exp(-(P.life - 55) / 9)); };
  function init() { year = 1950; pop = new Float64Array(A); let n = 1; for (let a = 0; a < A; a++) { pop[a] = n; n *= 1 - mort(a); n /= 1.02; } const s = pop.reduce((x, y) => x + y, 0); for (let a = 0; a < A; a++) pop[a] *= 10 / s; hist = []; }
  function yearStep() { const nb = pop.slice(15, 50).reduce((x, y) => x + y, 0) * 0.5 * P.tfr / 35; const nx = new Float64Array(A); for (let a = A - 1; a >= 1; a--) nx[a] = pop[a - 1] * (1 - mort(a - 1)) + (a === A - 1 ? pop[A - 1] * (1 - mort(A - 1)) : 0); nx[0] = nb; pop = nx; year++; if (year % 10 === 0) { hist.unshift(Float64Array.from(pop)); if (hist.length > NL - 1) hist.pop(); } }
  const groups = (p) => { const g = new Array(G).fill(0); for (let a = 0; a < A; a++) g[Math.min(G - 1, Math.floor(a / 5))] += p[a]; return g; };
  const m4 = new THREE.Matrix4();
  function draw() { const all = [pop, ...hist]; const ref = Math.max(...groups(pop)); const sc = 9 / Math.max(ref, 1e-9);
    layers.forEach((L, l) => { const p = all[l]; if (!p) { L.m.count = 0; L.f.count = 0; return; } L.m.count = G; L.f.count = G; groups(p).forEach((v, i) => { const w = Math.max(0.01, v / 2 * sc); m4.makeScale(w, 1, 0.9); m4.setPosition(-w / 2 - 0.9, i * 0.8 + 0.4, -l * 2.2); L.m.setMatrixAt(i, m4); m4.makeScale(w * 1.02, 1, 0.9); m4.setPosition(w * 1.02 / 2 + 0.9, i * 0.8 + 0.4, -l * 2.2); L.f.setMatrixAt(i, m4); }); L.m.instanceMatrix.needsUpdate = L.f.instanceMatrix.needsUpdate = true; });
    if (yLabel !== year) { yLabel = year; scene.remove(scene.getObjectByName('yl')); const t = text('Model year ' + year, { size: 1.1, color: '#ffd27a', weight: 800 }); t.name = 'yl'; t.position.set(0, 18.5, 0); scene.add(t); } }
  init(); for (let i = 0; i < (mode === 'poster' ? 0 : 0); i++) yearStep();
  if (mode === 'poster') { for (let i = 0; i < 40; i++) yearStep(); P.tfr = 2.1; P.life = 72; for (let i = 0; i < 40; i++) yearStep(); }
  draw();
  const sum = (a, b) => pop.slice(a, b).reduce((x, y) => x + y, 0);
  return sim({ st, P,
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; while (acc > 1) { acc -= 1; yearStep(); } draw(); },
    action(a) { if (a === 'reset') { P.tfr = 5.5; P.life = 55; init(); } if (a === 'transition') { P.tfr = 2.1; P.life = 75; } if (a === 'low') { P.tfr = 1.2; P.life = 84; } if (a === 'boom') P.tfr = 6.5; draw(); },
    readouts: () => { const t = sum(0, A), kids = sum(0, 15), old = sum(65, A); return [['Year (model)', String(year)], ['Fertility (children per woman)', fmt(P.tfr, 1)], ['Under 15', fmt(kids / t * 100, 0) + '%'], ['65 and over', fmt(old / t * 100, 0) + '%'], ['Median age', String((() => { let c = 0; for (let a = 0; a < A; a++) { c += pop[a]; if (c >= t / 2) return a; } return 0; })())]]; } });
}
