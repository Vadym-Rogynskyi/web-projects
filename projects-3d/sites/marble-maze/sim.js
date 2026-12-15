// Tilt the board, roll the marble. A wooden labyrinth tilts with the arrow keys (or mouse position); the marble
// accelerates down the slope with rolling physics (a = 5/7·g·sinθ for a solid ball), bounces off walls and must dodge
// the holes. Hands off, and an autopilot steers it along the shortest route.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { maxTilt: 8, auto: 1, holes: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0e0c0a, cam: { radius: 22, posterRadius: 18, phi: 0.55, theta: 0.0, auto: 0.0 }, hemi: [0xfff4e0, 0x302820, 1.1], sun: [0xffffff, 1.6, 6, 20, 8] });
  const { scene } = st; const N = 9, S = 1.6, board = new THREE.Group(); scene.add(board);
  const wood = new THREE.MeshStandardMaterial({ color: 0xc89a5a, roughness: 0.7 }); const base = new THREE.Mesh(new THREE.BoxGeometry(N * S + 1, 0.4, N * S + 1), wood); base.position.y = -0.2; board.add(base);
  const G = [ '#########', '#S..#...#', '#.#.#.#.#', '#.#...#.#', '#.###O#.#', '#...#.#.#', '###.#.#.#', '#O....#E#', '#########' ];
  const o = -(N - 1) / 2 * S, cell = (x, y) => [o + x * S, o + y * S];
  const wallM = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.6 }); const holes = [];
  G.forEach((row, y) => [...row].forEach((ch, x) => { const [px, pz] = cell(x, y); if (ch === '#') { const w = new THREE.Mesh(new THREE.BoxGeometry(S, 0.8, S), wallM); w.position.set(px, 0.4, pz); board.add(w); } if (ch === 'O') { const h = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000 })); h.position.set(px, 0.01, pz); board.add(h); holes.push([px, pz, h]); } if (ch === 'E') { const g = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6aff9a })); g.position.set(px, 0.01, pz); board.add(g); } }));
  const marble = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), new THREE.MeshStandardMaterial({ color: 0xd8e8ff, metalness: 0.9, roughness: 0.1 })); board.add(marble);
  let p, v, tilt = [0, 0], user = null, lastUser = -9, T = 0, wins = 0, falls = 0, fallT = 0; const R = 0.4;
  const find = (c) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (G[y][x] === c) return [x, y]; };
  const bfsDist = (() => { const e = find('E'), d = G.map((r) => [...r].map(() => 1e9)); d[e[1]][e[0]] = 0; const q = [e]; while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (G[Y][X] !== '#' && (G[Y][X] !== 'O') && d[Y][X] > d[y][x] + 1) { d[Y][X] = d[y][x] + 1; q.push([X, Y]); } } } return d; })();
  function reset() { const s = find('S'); p = cell(s[0], s[1]); v = [0, 0]; fallT = 0; }
  const isWall = (x, z) => { const cx = Math.round((x - o) / S), cy = Math.round((z - o) / S); return cy < 0 || cx < 0 || cy >= N || cx >= N || G[cy][cx] === '#'; };
  function step(dt) { if (fallT > 0) { fallT -= dt; marble.position.y -= dt * 4; if (fallT <= 0) reset(); return; } let target = [0, 0];
    if (user && T - lastUser < 2) target = user; else if (P.auto) { const cx = Math.round((p[0] - o) / S), cy = Math.round((p[1] - o) / S); let best = null, bd = bfsDist[cy]?.[cx] ?? 1e9; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = bfsDist[cy + dy]?.[cx + dx]; if (d !== undefined && d < bd) { bd = d; best = [dx, dy]; } } const goal = best ? cell(cx + best[0], cy + best[1]) : cell(cx, cy); const ex = goal[0] - p[0], ez = goal[1] - p[1]; target = [Math.max(-1, Math.min(1, ex * 0.8 - v[0] * 0.5)), Math.max(-1, Math.min(1, ez * 0.8 - v[1] * 0.5))]; }
    tilt[0] += (target[0] - tilt[0]) * Math.min(1, dt * 6); tilt[1] += (target[1] - tilt[1]) * Math.min(1, dt * 6); const th = P.maxTilt * Math.PI / 180; board.rotation.z = -tilt[0] * th; board.rotation.x = tilt[1] * th;
    const a = 5 / 7 * 9.8 * 3; v[0] += a * Math.sin(tilt[0] * th) * dt; v[1] += a * Math.sin(tilt[1] * th) * dt; v[0] *= 0.995; v[1] *= 0.995;
    let nx = p[0] + v[0] * dt; if (isWall(nx + Math.sign(v[0]) * R, p[1])) { v[0] *= -0.4; nx = p[0]; } let nz = p[1] + v[1] * dt; if (isWall(nx, nz + Math.sign(v[1]) * R)) { v[1] *= -0.4; nz = p[1]; } p = [nx, nz];
    if (P.holes) for (const [hx, hz] of holes) if (Math.hypot(p[0] - hx, p[1] - hz) < 0.45) { fallT = 0.6; falls++; } const e = find('E'), ec = cell(e[0], e[1]); if (Math.hypot(p[0] - ec[0], p[1] - ec[1]) < 0.5) { wins++; reset(); }
    marble.position.set(p[0], 0.4, p[1]); marble.rotation.x += v[1] * dt / R; marble.rotation.z -= v[0] * dt / R; }
  holes.forEach(([, , h]) => (h.visible = true));
  window.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (m) { user = m; lastUser = T; e.preventDefault(); } });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons) return; const r = canvas.getBoundingClientRect(); user = [((e.clientX - r.left) / r.width - 0.5) * 2.4, ((e.clientY - r.top) / r.height - 0.5) * 2.4].map((c) => Math.max(-1, Math.min(1, c))); lastUser = T; });
  reset(); if (mode === 'poster') { for (let k = 0; k < 240; k++) { T += 1 / 60; step(1 / 60); } }
  return sim({ st, P, step(dt) { if (mode === 'poster') return; T += dt; const h = Math.min(dt, 0.03); step(h / 2); step(h / 2); holes.forEach(([, , m]) => (m.visible = !!P.holes)); },
    action(a) { if (a === 'restart') reset(); if (a === 'steep') P.maxTilt = 14; if (a === 'gentle') P.maxTilt = 5; if (a === 'noholes') P.holes = 0; if (a === 'holes') P.holes = 1; if (a === 'auto') { P.auto = 1; lastUser = -9; } },
    readouts: () => [['Pilot', T - lastUser < 2 ? 'you' : 'autopilot (follows shortest path)'], ['Escapes · falls', wins + ' · ' + falls], ['Tilt', fmt(tilt[0] * P.maxTilt, 1) + '°, ' + fmt(tilt[1] * P.maxTilt, 1) + '°'], ['Speed', fmt(Math.hypot(...v), 2) + ' m/s (scaled)'], ['Rolling', 'a = 5/7 · g · sin θ']] });
}
