// A working Rubik's cube. Each move turns one face layer by 90°; the cube scrambles itself, then solves by playing the
// scramble backwards. Press U D L R F B (Shift for counter-clockwise) to turn faces yourself.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 3, scramble: 20, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0c12, cam: { radius: 9, posterRadius: 7.5, phi: 1.0, theta: 0.7, auto: 0.06 }, hemi: [0xffffff, 0x333344, 1.3], sun: [0xffffff, 1.4, 6, 10, 8] });
  const { scene } = st; const COL = { px: 0xd9262e, nx: 0xff8a1a, py: 0xffffff, ny: 0xffd51a, pz: 0x1aa34a, nz: 0x1a5ad9 };
  const cubies = []; const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const mats = [x === 1 ? COL.px : 0, x === -1 ? COL.nx : 0, y === 1 ? COL.py : 0, y === -1 ? COL.ny : 0, z === 1 ? COL.pz : 0, z === -1 ? COL.nz : 0].map((c) => (c ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 }) : black)); const m = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.94, 0.94), mats); m.position.set(x, y, z); scene.add(m); cubies.push(m); }
  const AX = { U: ['y', 1], D: ['y', -1], R: ['x', 1], L: ['x', -1], F: ['z', 1], B: ['z', -1] }; let queue = [], cur = null, hist = [], phase = 'idle', moves = 0, T = 0, solvedAt = 0;
  const pivot = new THREE.Group(); scene.add(pivot);
  function start(mv) { const [ax, s] = AX[mv[0]], prime = mv.includes("'"); const layer = cubies.filter((c) => Math.round(c.position[ax]) === s); layer.forEach((c) => pivot.attach(c)); cur = { mv, ax, ang: (prime ? 1 : -1) * s * Math.PI / 2, t: 0, layer }; }
  function finish() { pivot.rotation[cur.ax] = cur.ang; pivot.updateMatrixWorld(); cur.layer.forEach((c) => { scene.attach(c); c.position.set(Math.round(c.position.x), Math.round(c.position.y), Math.round(c.position.z)); const e = c.rotation; c.rotation.set(Math.round(e.x / (Math.PI / 2)) * Math.PI / 2, Math.round(e.y / (Math.PI / 2)) * Math.PI / 2, Math.round(e.z / (Math.PI / 2)) * Math.PI / 2); }); pivot.rotation.set(0, 0, 0); moves++; cur = null; }
  const inv = (m) => (m.includes("'") ? m[0] : m + "'");
  function scramble() { const F = 'UDLRFB'; queue = []; let last = ''; for (let i = 0; i < Math.round(P.scramble); i++) { let f; do { f = F[Math.floor(Math.random() * 6)]; } while (f === last); last = f; queue.push(f + (Math.random() < 0.5 ? "'" : '')); } hist = queue.slice(); phase = 'scrambling'; }
  function instant(list) { list.forEach((m) => { start(m); finish(); }); }
  if (mode === 'poster') { scramble(); const q = queue.slice(0, 9); queue = []; instant(q); start('R'); cur.t = 0.5; pivot.rotation[cur.ax] = cur.ang * 0.5; }
  const onKey = (e) => { const f = e.key.toUpperCase(); if ('UDLRFB'.includes(f) && f.length === 1) { queue.push(f + (e.shiftKey ? "'" : '')); hist.push(f + (e.shiftKey ? "'" : '')); phase = 'you'; } };
  if (mode !== 'poster') window.addEventListener('keydown', onKey);
  return sim({ st, P, step(dt) { if (mode === 'poster') return; T += dt; if (!cur && queue.length) start(queue.shift()); if (cur) { cur.t = Math.min(1, cur.t + dt * P.speed); const s = cur.t * cur.t * (3 - 2 * cur.t); pivot.rotation[cur.ax] = cur.ang * s; if (cur.t >= 1) finish(); } else if (phase === 'scrambling') { phase = 'pause'; T = 0; } else if (phase === 'pause' && T > 1.2) { queue = hist.slice().reverse().map(inv); hist = []; phase = 'solving'; } else if (phase === 'solving') { phase = 'solved'; T = 0; solvedAt++; } else if ((phase === 'solved' || phase === 'idle') && T > 2) scramble(); },
    action(a) { if (a === 'scramble') scramble(); if (a === 'solve') { queue = hist.slice().reverse().map(inv); hist = []; phase = 'solving'; } if (a === 'fast') P.speed = 10; if (a === 'slow') P.speed = 1.5; if (a === 'superflip') { queue = "U R R F B R B B R U U L B B R U' D' R R F R' L B B U U F F".split(' ').flatMap((m) => (m === '' ? [] : [m])); hist = queue.slice(); phase = 'scrambling'; } },
    readouts: () => [['Phase', phase], ['Moves made', String(moves)], ['Queue', String(queue.length) + ' moves'], ['Cube states', '43,252,003,274,489,856,000'], ["God's number", '20 moves suffice for any position'], ['Keys', "U D L R F B (Shift = ')"]] });
}
