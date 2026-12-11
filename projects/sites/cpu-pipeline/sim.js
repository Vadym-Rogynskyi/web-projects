// CPU Pipeline — a processor splits each instruction into five stages (fetch, decode, execute, memory, write-back)
// and works on five instructions at once, like an assembly line. Data hazards force stalls (bubbles) and wrong
// branch guesses flush the line. Compare cycles per instruction with and without pipelining.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const ST = ['Fetch', 'Decode', 'Execute', 'Memory', 'Write'], COLS = [0x4ab0ff, 0x8a6aff, 0xff6a9a, 0xffb03a, 0x5affb0, 0xff4a4a, 0x4affe0];
export async function create(canvas, { params, mode }) {
  const P = { piped: 1, hazard: 0.15, branch: 0.12, predict: 0.85, clock: 3, ...params };
  const st = stage(canvas, mode, { clear: 0x06070d, cam: { radius: 30, posterRadius: 25, phi: 1.05, theta: 0.2, target: [0, 1, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.4, 10, 30, 20] });
  const { scene } = st; const SX = 4.4;
  ST.forEach((n, i) => { const pad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 3.8), new THREE.MeshStandardMaterial({ color: 0x1a1d2c, metalness: 0.5, roughness: 0.4 })); pad.position.set((i - 2) * SX, -0.2, 0); scene.add(pad); const t = text(n, { size: 0.7, color: '#c8d0ff' }); t.position.set((i - 2) * SX, -0.2, 2.6); scene.add(t); });
  const belt = new THREE.Mesh(new THREE.BoxGeometry(SX * 5 + 4, 0.1, 1.2), new THREE.MeshStandardMaterial({ color: 0x2a2e40 })); belt.position.set(0, -0.35, -3); scene.add(belt);
  const done = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 400); done.frustumCulled = false; scene.add(done);
  const blocks = []; const pool = (c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.2, transparent: true })); scene.add(m); return m; };
  let slots = [null, null, null, null, null], cyc = 0, fin = 0, id = 0, acc = 0, stalls = 0, flushes = 0, doneN = 0;
  const bubble = pool(0x555555); bubble.visible = false;
  function newInstr() { const r = Math.random(); const kind = r < P.branch ? 'branch' : 'alu'; const dep = Math.random() < P.hazard; const m = pool(COLS[id % COLS.length]); return { id: id++, kind, dep, m, x: -3 * SX, stage: 0 }; }
  function cycle() { cyc++; if (P.piped < 0.5) { // one instruction at a time, 5 cycles each
      let cur = slots.find((s) => s); if (!cur) { cur = newInstr(); slots[0] = cur; return; } const i = slots.indexOf(cur); slots[i] = null; if (i === 4) { retire(cur); } else { slots[i + 1] = cur; cur.stage = i + 1; } return; }
    if (slots[4]) { retire(slots[4]); slots[4] = null; }
    // data hazard: instruction in decode depends on one in execute → stall one cycle
    if (slots[1] && slots[1].dep && slots[2] && !slots[1].waited) { slots[1].waited = true; stalls++; for (let i = 4; i >= 3; i--) { slots[i] = slots[i - 1]; slots[i - 1] = null; if (slots[i]) slots[i].stage = i; } return; }
    for (let i = 4; i >= 1; i--) { slots[i] = slots[i - 1]; if (slots[i]) slots[i].stage = i; slots[i - 1] = null; }
    // branch resolved in execute: if mispredicted, flush fetch+decode
    const e = slots[2]; if (e && e.kind === 'branch' && !e.res) { e.res = true; if (Math.random() > P.predict) { flushes++; [0, 1].forEach((k) => { if (slots[k]) { slots[k].m.visible = false; slots[k] = null; } }); slots[0] = null; return; } }
    slots[0] = newInstr(); }
  function retire(s) { s.m.visible = false; scene.remove(s.m); fin++; doneN++; }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw(dt) { slots.forEach((s, i) => { if (!s) return; const tx = (i - 2) * SX; s.x += (tx - s.x) * Math.min(1, dt * 10); s.m.position.set(s.x, 1.4 + (s.kind === 'branch' ? 0.3 * Math.sin(cyc) : 0), 0); s.m.rotation.y = s.kind === 'branch' ? Math.PI / 4 : 0; s.m.material.opacity = 1; });
    const n = Math.min(400, fin); for (let k = 0; k < n; k++) { m4.makeTranslation(-11 + (k % 30) * 0.78, -0.05 + Math.floor(k / 30) * 0.78, -3); done.setMatrixAt(k, m4); col.setHex(COLS[k % COLS.length]); done.setColorAt(k, col); } done.count = n; done.instanceMatrix.needsUpdate = true; if (done.instanceColor) done.instanceColor.needsUpdate = true; if (fin >= 390) fin = 0; }
  if (mode === 'poster') { for (let k = 0; k < 60; k++) cycle(); draw(1); }
  return sim({ st, P, set(k) { if (k === 'piped') { slots.forEach((s) => s && (scene.remove(s.m))); slots = [null, null, null, null, null]; cyc = 0; doneN = 0; stalls = 0; flushes = 0; } },
    step(dt) { if (mode === 'poster') return; acc += dt * P.clock; while (acc > 1) { acc--; cycle(); } draw(dt); },
    action(a) { if (a === 'pipe') P.piped = 1; if (a === 'nopipe') P.piped = 0; if (a === 'clean') { P.hazard = 0; P.branch = 0; } if (a === 'messy') { P.hazard = 0.4; P.branch = 0.25; P.predict = 0.5; } slots.forEach((s) => s && scene.remove(s.m)); slots = [null, null, null, null, null]; cyc = 0; doneN = 0; stalls = 0; flushes = 0; },
    readouts: () => [['Mode', P.piped > 0.5 ? '5-stage pipeline' : 'one instruction at a time'], ['Clock cycles', String(cyc)], ['Instructions finished', String(doneN)], ['Cycles per instruction', doneN ? fmt(cyc / doneN, 2) : '—'], ['Stalls · flushes', stalls + ' · ' + flushes]] });
}
