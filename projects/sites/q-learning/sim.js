// Q-Learning — reinforcement learning by trial and error. An agent wanders a grid, gets +10 at the gold goal and −10 in
// the red pits, and updates its value table: Q(s,a) ← Q + α[r + γ·max Q(s′) − Q]. Tower height shows how valuable each
// square has become; arrows show the learned policy. This is the actual tabular algorithm.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const N = 10; const MAP = ['..........', '.##....#..', '.#..X..#..', '.#..X.....', '....###.#.', '.X......#.', '..##.#..#.', '..#..#....', '..#.X#.##.', '.....#...G'];
export async function create(canvas, { params, mode }) {
  const P = { eps: 0.2, alpha: 0.5, gamma: 0.95, speed: 60, ...params };
  const st = stage(canvas, mode, { clear: 0x07080e, cam: { radius: 22, posterRadius: 18, phi: 0.8, theta: 0.4, target: [0, 0, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 1, 0.92).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N * N); cells.frustumCulled = false; scene.add(cells);
  const arrows = new THREE.InstancedMesh(new THREE.ConeGeometry(0.15, 0.5, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), N * N); arrows.frustumCulled = false; scene.add(arrows);
  const agent = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: 0x4affe0, emissive: 0x115544 })); scene.add(agent);
  const A = [[0, -1], [1, 0], [0, 1], [-1, 0]]; let Q, s, ep = 0, steps = 0, epSteps = [], acc = 0, ret = 0, rets = [];
  const at = (x, y) => MAP[y][x]; const wall = (x, y) => x < 0 || y < 0 || x >= N || y >= N || at(x, y) === '#';
  function reset() { Q = Array.from({ length: N * N }, () => [0, 0, 0, 0]); s = [0, 0]; ep = 0; steps = 0; epSteps = []; rets = []; }
  function tick() { const [x, y] = s, i = y * N + x; let a = Math.random() < P.eps ? Math.floor(Math.random() * 4) : Q[i].indexOf(Math.max(...Q[i])); if (Q[i].every((v) => v === Q[i][0]) && Math.random() < 0.75) a = Math.floor(Math.random() * 4); let nx = x + A[a][0], ny = y + A[a][1]; let r = -0.1; if (wall(nx, ny)) { nx = x; ny = y; r = -0.5; } const c = at(nx, ny); let done = false; if (c === 'G') { r = 10; done = true; } if (c === 'X') { r = -10; done = true; } const j = ny * N + nx; Q[i][a] += P.alpha * (r + (done ? 0 : P.gamma * Math.max(...Q[j])) - Q[i][a]); ret += r; steps++; s = [nx, ny]; if (done || steps > 300) { ep++; epSteps.push(steps); rets.push(ret); if (epSteps.length > 30) { epSteps.shift(); rets.shift(); } steps = 0; ret = 0; s = [0, 0]; } }
  const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion();
  function draw() { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, c = at(x, y); const v = Math.max(...Q[i]); let h = 0.1; if (c === '#') { h = 1.6; col.set(0x3a4058); } else if (c === 'G') { h = 0.4; col.set(0xffd23a); } else if (c === 'X') { h = 0.1; col.set(0xff3a4a); } else { h = 0.1 + Math.max(0, v) * 0.35; col.setHSL(0.6 - Math.min(0.45, Math.max(0, v) / 10 * 0.45), 0.8, 0.35 + Math.min(0.25, Math.max(0, v) / 40)); } m4.makeScale(1, h, 1); m4.setPosition(x - N / 2 + 0.5, 0, y - N / 2 + 0.5); cells.setMatrixAt(i, m4); cells.setColorAt(i, col);
      const best = Q[i].indexOf(Math.max(...Q[i])); const show = c === '.' && Math.max(...Q[i]) !== Math.min(...Q[i]); q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(A[best][0], 0, A[best][1])); m4.compose(new THREE.Vector3(x - N / 2 + 0.5, h + 0.25, y - N / 2 + 0.5), q, new THREE.Vector3(1, 1, show ? 1 : 0.001)); arrows.setMatrixAt(i, m4); } cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true; arrows.instanceMatrix.needsUpdate = true; agent.position.set(s[0] - N / 2 + 0.5, 0.9, s[1] - N / 2 + 0.5); }
  reset(); if (mode === 'poster') { for (let k = 0; k < 60000; k++) tick(); } draw();
  return sim({ st, P,
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; let k = 0; while (acc > 1 && k < 4000) { acc--; tick(); k++; } draw(); },
    action(a) { if (a === 'reset') reset(); if (a === 'turbo') P.speed = 3000; if (a === 'watch') P.speed = 8; if (a === 'explore') P.eps = 0.5; if (a === 'exploit') P.eps = 0.02; draw(); },
    readouts: () => [['Episodes', String(ep)], ['Avg steps (last 30)', epSteps.length ? fmt(epSteps.reduce((a, b) => a + b) / epSteps.length, 1) : '—'], ['Avg reward (last 30)', rets.length ? fmt(rets.reduce((a, b) => a + b) / rets.length, 1) : '—'], ['Exploration ε', fmt(P.eps, 2)], ['Value of start square', fmt(Math.max(...Q[0]), 2)]] });
}
