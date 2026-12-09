// Rule 30 — a row of cells, each on or off. Every step, a cell's new state depends only on itself and its two
// neighbours: 8 cases, so 256 possible rules. Rule 30 turns a single cell into apparent randomness; Rule 110 can
// compute anything. Each generation is stacked below the last, building a 3D sculpture of time.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { rule: 30, speed: 8, random: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x06060c, cam: { radius: 70, posterRadius: 52, phi: 1.2, theta: 0.5, target: [0, -18, 0], auto: 0.03 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 20, 40, 30], fog: [0x06060c, 80, 160] });
  const { scene } = st; const W = 101, H = 60;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ roughness: 0.4 }), W * H); mesh.frustumCulled = false; scene.add(mesh);
  let rows = [], gen = 0; const m4 = new THREE.Matrix4(), c = new THREE.Color();
  function reset() { const r = new Uint8Array(W); if (P.random >= 0.5) for (let i = 0; i < W; i++) r[i] = Math.random() < 0.5 ? 1 : 0; else r[W >> 1] = 1; rows = [r]; gen = 0; draw(); }
  function next() { const R = Math.round(P.rule), a = rows[rows.length - 1], b = new Uint8Array(W); for (let i = 0; i < W; i++) { const k = (a[(i + W - 1) % W] << 2) | (a[i] << 1) | a[(i + 1) % W]; b[i] = (R >> k) & 1; } rows.push(b); if (rows.length > H) rows.shift(); gen++; }
  function draw() { let k = 0; rows.forEach((r, j) => { const age = rows.length - 1 - j; for (let i = 0; i < W; i++) if (r[i]) { m4.makeTranslation(i - W / 2, -j, Math.sin(i * 0.3 + j * 0.2) * 0); mesh.setMatrixAt(k, m4); c.setHSL(0.55 + 0.4 * (j / H), 0.75, 0.35 + 0.35 * (1 - age / H)); mesh.setColorAt(k, c); k++; } }); mesh.count = k; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  reset(); if (mode === 'poster') { for (let i = 0; i < H - 1; i++) next(); draw(); }
  let acc = 0;
  const centre = () => rows.map((r) => r[W >> 1]).join('').slice(-24);
  return sim({ st, P, set(k) { if (k !== 'speed') reset(); },
    action(a) { const m = { r30: 30, r90: 90, r110: 110, r184: 184 }[a]; if (m) { P.rule = m; reset(); } if (a === 'reset') reset(); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; let ch = false; while (acc >= 1) { next(); acc--; ch = true; } if (ch) draw(); },
    readouts: () => { const R = Math.round(P.rule); return [['Rule', String(R) + ' = ' + R.toString(2).padStart(8, '0')], ['Generation', String(gen)], ['Live cells (last row)', String(rows[rows.length - 1].reduce((s, x) => s + x, 0))], ['Centre column (recent)', centre()], ['Start', P.random >= 0.5 ? 'random row' : 'single cell']]; } });
}
