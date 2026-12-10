// Pathfinding — A* search finds the shortest route across a maze-like grid, exploring cells in order of
// cost-so-far plus an estimate of the distance left. Compare it with Dijkstra's algorithm (no estimate) and greedy
// best-first (estimate only): A* explores far fewer cells than Dijkstra and, unlike greedy, still finds a shortest path.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const NAMES = ['A*', 'Dijkstra', 'Greedy best-first'];
export async function create(canvas, { params, mode }) {
  const P = { algo: 0, walls: 0.28, speed: 60, seed: 4, ...params };
  const st = stage(canvas, mode, { clear: 0x06080e, cam: { radius: 60, posterRadius: 50, phi: 0.75, theta: 0.3, auto: 0.01 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const N = 40; const cell = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 1, 0.92).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N * N); cell.frustumCulled = false; scene.add(cell);
  let wall, state, open, g, came, closed, path, start, goal, it, found, expanded;
  function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function reset() { const r = rng(Math.round(P.seed) * 7919 + 13); wall = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) wall[i] = r() < P.walls ? 1 : 0; for (let k = 0; k < 6; k++) { const x = 4 + Math.floor(r() * 32), y = Math.floor(r() * 30); for (let t = 0; t < 10; t++) wall[(y + t) * N + x] = 1; }
    start = 2 * N + 2; goal = (N - 3) * N + N - 3; wall[start] = wall[goal] = 0; state = new Uint8Array(N * N); g = new Float64Array(N * N).fill(Infinity); came = new Int32Array(N * N).fill(-1); g[start] = 0; open = [start]; closed = 0; path = []; found = false; expanded = 0; draw(); }
  const h = (i) => { const x = i % N, y = Math.floor(i / N), gx = goal % N, gy = Math.floor(goal / N); return Math.hypot(x - gx, y - gy); };
  const f = (i) => { const a = Math.round(P.algo); return a === 0 ? g[i] + h(i) : a === 1 ? g[i] : h(i); };
  function stepOnce() { if (found || !open.length) return false; let bi = 0; for (let k = 1; k < open.length; k++) if (f(open[k]) < f(open[bi])) bi = k; const cur = open.splice(bi, 1)[0]; if (state[cur] === 2) return true; state[cur] = 2; expanded++;
    if (cur === goal) { found = true; let c = goal; while (c !== -1) { path.push(c); c = came[c]; } return false; }
    const x = cur % N, y = Math.floor(cur / N); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const ni = ny * N + nx; if (wall[ni] || state[ni] === 2) continue; if (dx && dy && (wall[y * N + nx] || wall[ny * N + x])) continue; const ng = g[cur] + (dx && dy ? Math.SQRT2 : 1); if (ng < g[ni]) { g[ni] = ng; came[ni] = cur; if (state[ni] !== 1) { state[ni] = 1; open.push(ni); } } } return true; }
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); const pset = () => new Set(path);
  function draw() { const ps = pset(); for (let i = 0; i < N * N; i++) { const x = i % N - N / 2 + 0.5, y = Math.floor(i / N) - N / 2 + 0.5; let hgt = 0.15; if (wall[i]) { hgt = 2.2; col.set(0x3a4058); } else if (i === start) { hgt = 1.5; col.set(0x3aff8a); } else if (i === goal) { hgt = 1.5; col.set(0xff3a5a); } else if (ps.has(i)) { hgt = 1; col.set(0xffd23a); } else if (state[i] === 2) { hgt = 0.3; col.setHSL(0.55 + Math.min(0.2, g[i] / 200), 0.7, 0.45); } else if (state[i] === 1) { hgt = 0.5; col.set(0x9ae0ff); } else col.set(0x141826); m4.makeScale(1, hgt, 1); m4.setPosition(x, 0, y); cell.setMatrixAt(i, m4); cell.setColorAt(i, col); } cell.instanceMatrix.needsUpdate = true; cell.instanceColor.needsUpdate = true; }
  reset(); if (mode === 'poster') { let k = 0; while (stepOnce() && k++ < 5000); draw(); }
  let acc = 0;
  return sim({ st, P, set(k) { if (k !== 'speed') reset(); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; let changed = false; while (acc > 1) { acc--; if (stepOnce()) changed = true; else { changed = true; break; } } if (changed) draw(); },
    action(a) { if (a === 'reset') reset(); if (a === 'astar') { P.algo = 0; reset(); } if (a === 'dijkstra') { P.algo = 1; reset(); } if (a === 'greedy') { P.algo = 2; reset(); } if (a === 'maze') { P.seed = Math.round(P.seed) + 1; reset(); } },
    readouts: () => { let len = 0; for (let k = 1; k < path.length; k++) { const a = path[k], b = path[k - 1]; len += (a % N !== b % N && Math.floor(a / N) !== Math.floor(b / N)) ? Math.SQRT2 : 1; } return [['Algorithm', NAMES[Math.round(P.algo)]], ['Cells explored', String(expanded)], ['Frontier size', String(open.length)], ['Path length', found ? fmt(len, 1) + ' cells' : (open.length ? 'searching…' : 'no path')]]; } });
}
