// Langton's ant and its cousins. A single ant turns right on a dark cell, left on a light one, flips the colour and
// steps forward. For 10,000 steps it makes chaos, then suddenly builds a "highway" forever. Longer rule strings like
// LLRR or RLLR give symmetric, growing, or fractal patterns. Visited cells rise as columns coloured by state.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { rule: 0, ants: 1, speed: 1, ...params };
  const RULES = ['RL', 'RLR', 'LLRR', 'LRRRRRLLR', 'RRLLLRLLLRRR', 'RLLR'];
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 60, posterRadius: 50, phi: 0.75, theta: 0.5, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.2], sun: [0xffffff, 1.3, 20, 40, 10] });
  const N = 160, S = 0.36; const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(S * 0.92, 1, S * 0.92), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N * N); cells.frustumCulled = false; st.scene.add(cells);
  const antM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.4, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xff3a5a, emissive: 0x801020 }), 8); antM.frustumCulled = false; st.scene.add(antM);
  let grid, ants, steps, rule, used = [], usedSet; const m4 = new THREE.Matrix4(), col = new THREE.Color(), off = N * S / 2;
  function reset() { rule = RULES[Math.round(P.rule) % RULES.length]; grid = new Uint8Array(N * N); steps = 0; used = []; usedSet = new Uint8Array(N * N); ants = []; const na = Math.round(P.ants); for (let a = 0; a < na; a++) ants.push({ x: N / 2 + (na > 1 ? Math.round(Math.cos(a / na * 6.28) * 8) : 0), y: N / 2 + (na > 1 ? Math.round(Math.sin(a / na * 6.28) * 8) : 0), d: a % 4 }); for (let k = 0; k < N * N; k++) { m4.makeScale(1, 0.1, 1).setPosition((k % N) * S - off, 0.05, Math.floor(k / N) * S - off); cells.setMatrixAt(k, m4); cells.setColorAt(k, col.setHex(0x0c1020)); } cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true; }
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  function step() { for (const a of ants) { const k = a.y * N + a.x, s = grid[k]; a.d = (a.d + (rule[s] === 'R' ? 1 : 3)) % 4; grid[k] = (s + 1) % rule.length; if (!usedSet[k]) { usedSet[k] = 1; used.push(k); } dirty.add(k); a.x = (a.x + DX[a.d] + N) % N; a.y = (a.y + DY[a.d] + N) % N; } steps++; }
  const dirty = new Set();
  function draw() { dirty.forEach((k) => { const s = grid[k], h = 0.1 + s / (rule.length - 1 || 1) * 1.6 + (s ? 0.3 : 0); m4.makeScale(1, h, 1).setPosition((k % N) * S - off, h / 2, Math.floor(k / N) * S - off); cells.setMatrixAt(k, m4); cells.setColorAt(k, s ? col.setHSL((s / rule.length) * 0.8 + 0.5, 0.85, 0.55) : col.setHex(0x1a2240)); }); dirty.clear(); cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true; ants.forEach((a, i) => { const k = a.y * N + a.x; m4.makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(-a.d * Math.PI / 2)).setPosition(a.x * S - off, 2.6, a.y * S - off); antM.setMatrixAt(i, m4); }); antM.count = ants.length; antM.instanceMatrix.needsUpdate = true; }
  reset(); if (mode === 'poster') { for (let i = 0; i < 12000; i++) step(); } draw(); let key = [P.rule, P.ants].map(Math.round).join();
  return sim({ st, P, step(dt) { const k2 = [P.rule, P.ants].map(Math.round).join(); if (k2 !== key) { key = k2; reset(); } if (mode === 'poster') return; const n = Math.round(60 * P.speed * P.speed); for (let i = 0; i < n; i++) step(); if (steps > 60000) reset(); draw(); },
    action(a) { if (a === 'classic') { P.rule = 0; P.ants = 1; } if (a === 'symmetric') P.rule = 2; if (a === 'square') P.rule = 3; if (a === 'triangle') P.rule = 4; if (a === 'swarm') P.ants = 4; if (a === 'fast') P.speed = 3; if (a === 'restart') reset(); },
    readouts: () => [['Rule', rule], ['Steps', steps.toLocaleString()], ['Cells visited', used.length.toLocaleString()], ['Ants', String(ants.length)], ['Phase', rule === 'RL' && ants.length === 1 ? (steps < 10000 ? 'chaotic' : 'building the highway') : 'growing'], ['Grid', N + ' × ' + N + ' (wraps)']] });
}
