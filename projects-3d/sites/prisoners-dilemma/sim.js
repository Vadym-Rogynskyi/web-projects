// The spatial prisoner's dilemma (Nowak & May, 1992). Every cell plays its eight neighbours each round: cooperators (blue)
// and defectors (red). Then each cell copies the best-scoring neighbour. Defecting always pays more in a single game,
// yet clusters of cooperators survive, grow and collapse in kaleidoscopic waves. Column height = last round's score.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { temptation: 1.85, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 48, posterRadius: 40, phi: 0.8, theta: 0.6, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.2], sun: [0xffffff, 1.3, 20, 40, 10] });
  const N = 81, S = 0.5, off = (N - 1) * S / 2; const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(S * 0.9, 1, S * 0.9), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N * N); cells.frustumCulled = false; st.scene.add(cells);
  const pn = panel(2.2, 1.15, 512); st.scene.add(st.cam); st.cam.add(pn); pn.position.set(2.7, 1.65, -7.5);
  let s, ps, sc, gen = 0, hist = []; const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function reset(kind = 'one') { s = new Uint8Array(N * N).fill(1); if (kind === 'one') s[(N >> 1) * N + (N >> 1)] = 0; else for (let k = 0; k < N * N; k++) s[k] = Math.random() < 0.1 ? 0 : 1; ps = s.slice(); sc = new Float32Array(N * N); gen = 0; hist = []; }
  // state 1 = cooperate, 0 = defect
  function step() { const b = P.temptation; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; const me = s[y * N + x]; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = s[((y + dy + N) % N) * N + (x + dx + N) % N]; if (o) t += me ? 1 : b; } sc[y * N + x] = t; } ps = s.slice(); const ns = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let best = y * N + x; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = ((y + dy + N) % N) * N + (x + dx + N) % N; if (sc[q] > sc[best]) best = q; } ns[y * N + x] = s[best]; } s = ns; gen++; const c = s.reduce((a, v) => a + v, 0) / (N * N); hist.push(c); if (hist.length > 200) hist.shift(); }
  function draw() { const mx = 9 * Math.max(1, P.temptation); for (let k = 0; k < N * N; k++) { const h = 0.2 + sc[k] / mx * 4; m4.makeScale(1, h, 1).setPosition((k % N) * S - off, h / 2, Math.floor(k / N) * S - off); cells.setMatrixAt(k, m4); const c = s[k], p = ps[k]; col.setHex(c && p ? 0x3a7aff : !c && !p ? 0xff3a4a : c ? 0x4aff8a : 0xffd23a); cells.setColorAt(k, col); } cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true; }
  function chart() { const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,10,22,0.85)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#5a9aff'; g.lineWidth = 3; g.beginPath(); hist.forEach((v, i) => { const X = 10 + i / 199 * (W - 20), Y = H - 14 - v * (H - 50); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.fillStyle = '#e6ecff'; g.font = '600 20px Inter, sans-serif'; g.fillText('Share of cooperators', 10, 24); pn.refresh(); }
  reset(); if (mode === 'poster') for (let k = 0; k < 60; k++) step(); draw(); chart(); let acc = 0;
  return sim({ st, P, step(dt) { if (mode === 'poster') return; acc += dt * 6 * P.speed; if (acc > 1) { acc = 0; step(); draw(); chart(); if (gen > 600) reset('random'); } },
    action(a) { if (a === 'kaleido') { P.temptation = 1.85; reset('one'); } if (a === 'random') reset('random'); if (a === 'greedy') P.temptation = 2.2; if (a === 'nice') P.temptation = 1.4; if (a === 'fast') P.speed = 3; },
    readouts: () => [['Generation', String(gen)], ['Cooperators', fmt(100 * s.reduce((a, v) => a + v, 0) / (N * N), 1) + '%'], ['Temptation b', fmt(P.temptation, 2)], ['Colours', 'blue C·C, red D·D, green D→C, gold C→D'], ['Rule', 'copy the best neighbour'], ['Grid', N + ' × ' + N + ' (wraps)']] });
}
