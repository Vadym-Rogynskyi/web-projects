// Hopfield Network — memory as an energy landscape. Patterns are stored in the connection weights with Hebb's rule
// ("neurons that fire together wire together"). Show the network a noisy or partial picture and each neuron flips to
// agree with its weighted neighbours until the whole grid rolls downhill into the nearest stored memory.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const PAT = ['..####....#....#...#....#..#....#..#....#...#....#....####...', '.######....##........##........##........##........##.....', '#......##......##..##..#...##.##...#.#..##....##..#..#..#..#.'];
export async function create(canvas, { params, mode }) {
  const P = { noise: 0.3, target: 0, speed: 30, ...params };
  const st = stage(canvas, mode, { clear: 0x07060c, cam: { radius: 18, posterRadius: 15, phi: 0.9, theta: 0.15, auto: 0.006 }, hemi: [0xffffff, 0x202040, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const C = 10, R = 10, N = C * R;
  const pats = [[...'..####...', '.#....#..', '#......#.', '#......#.', '#......#.', '#......#.', '#......#.', '.#....#..', '..####...', '.........'].join('').padEnd(N, '.'), ['....#....', '...##....', '..#.#....', '....#....', '....#....', '....#....', '....#....', '....#....', '..#####..', '.........'].join('').padEnd(N, '.'), ['#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....', '...#.#...', '..#...#..', '.#.....#.', '#.......#', '.........'].join('').padEnd(N, '.')].map((s) => [...s].slice(0, N).map((c) => (c === '#' ? 1 : -1)));
  // reshape: patterns were written 9 wide; pad to 10 columns
  const fixed = pats.map((p) => { const out = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) out.push(x < 9 && y < 10 ? p[y * 9 + x] ?? -1 : -1); return out; });
  const Wt = Array.from({ length: N }, () => new Float32Array(N)); fixed.forEach((p) => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) Wt[i][j] += p[i] * p[j] / N; });
  const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.4 }), N); cells.frustumCulled = false; scene.add(cells);
  const thumbs = fixed.map((p, k) => { const g = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.1, 0.28), new THREE.MeshBasicMaterial({ color: 0xffd23a }), N); const m4 = new THREE.Matrix4(); let n = 0; p.forEach((v, i) => { if (v > 0) { g.setMatrixAt(n++, m4.makeTranslation(-7 + k * 0 + (i % C) * 0.3, 0, -5 + k * 3.5 + Math.floor(i / C) * 0.3)); } }); g.count = n; g.position.set(-2, 0, 0); scene.add(g); return g; });
  let s = [], flips = 0, h = [];
  function corrupt() { const t = fixed[Math.round(P.target)]; s = t.map((v) => (Math.random() < P.noise ? -v : v)); flips = 0; }
  const energy = () => { let e = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) e -= 0.5 * Wt[i][j] * s[i] * s[j]; return e; };
  function update(k) { for (let q = 0; q < k; q++) { const i = Math.floor(Math.random() * N); let a = 0; for (let j = 0; j < N; j++) a += Wt[i][j] * s[j]; const ns = a >= 0 ? 1 : -1; if (ns !== s[i]) { s[i] = ns; flips++; h[i] = 1; } } }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw() { for (let i = 0; i < N; i++) { const x = i % C, y = Math.floor(i / C); h[i] = (h[i] || 0) * 0.9; m4.makeScale(1, s[i] > 0 ? 1.2 : 0.15, 1); m4.setPosition(x - C / 2 + 0.5 + 2, 0, y - R / 2 + 0.5); cells.setMatrixAt(i, m4); col.set(s[i] > 0 ? 0x5ad0ff : 0x1a1e2e).lerp(new THREE.Color(0xffffff), h[i] * 0.8); cells.setColorAt(i, col); } cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true; }
  const overlap = () => fixed.map((p) => p.reduce((a, v, i) => a + v * s[i], 0) / N);
  corrupt(); if (mode === 'poster') { P.noise = 0.3; corrupt(); update(40); } draw(); let acc = 0, wait = 0;
  return sim({ st, P, set(k) { if (k !== 'speed') corrupt(); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; const before = flips; while (acc > 1) { acc--; update(1); } draw(); const o = overlap(); if (Math.max(...o.map(Math.abs)) > 0.999) { wait += dt; if (wait > 2.5) { wait = 0; P.target = (Math.round(P.target) + 1) % 3; corrupt(); } } },
    action(a) { if (a === 'noisy') { P.noise = 0.3; corrupt(); } if (a === 'heavy') { P.noise = 0.45; corrupt(); } if (a === 'next') { P.target = (Math.round(P.target) + 1) % 3; corrupt(); } if (a === 'settle') update(3000); draw(); },
    readouts: () => { const o = overlap(); const b = o.map(Math.abs).indexOf(Math.max(...o.map(Math.abs))); return [['Stored memories', '3 (O, 1, X)'], ['Corrupted', fmt(P.noise * 100, 0) + '% of pixels'], ['Closest memory', ['O', '1', 'X'][b] + ' (overlap ' + fmt(o[b], 2) + ')' + (o[b] < 0 ? ' inverted' : '')], ['Energy', fmt(energy(), 2)], ['Neuron flips', String(flips)]]; } });
}
