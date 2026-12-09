// Game of Life on a Torus — Conway's four rules on a grid whose edges wrap around, drawn on the
// surface of a doughnut, so gliders can sail around forever. Cells grow taller the longer they live.
import { stage, sim, THREE, rand, fmt } from '../kit/stage.js';

const PATTERNS = {
  glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]],
  rpent: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  gun: [[0, 4], [0, 5], [1, 4], [1, 5], [10, 4], [10, 5], [10, 6], [11, 3], [11, 7], [12, 2], [12, 8], [13, 2], [13, 8], [14, 5], [15, 3], [15, 7], [16, 4], [16, 5], [16, 6], [17, 5], [20, 2], [20, 3], [20, 4], [21, 2], [21, 3], [21, 4], [22, 1], [22, 5], [24, 0], [24, 1], [24, 5], [24, 6], [34, 2], [34, 3], [35, 2], [35, 3]],
  acorn: [[1, 0], [3, 1], [0, 2], [1, 2], [4, 2], [5, 2], [6, 2]],
};
export async function create(canvas, { params, mode }) {
  const P = { rate: 10, density: 0.3, ...params };
  const NU = 120, NV = 48; let a = new Uint8Array(NU * NV), b = new Uint8Array(NU * NV); const age = new Uint16Array(NU * NV);
  let gen = 0, births = 0, deaths = 0;
  const seedRandom = () => { const r = rand(Date.now() % 1000); a.fill(0); age.fill(0); for (let i = 0; i < a.length; i++) a[i] = r() < P.density ? 1 : 0; gen = 0; };
  const stamp = (name, ox, oy) => { for (const [x, y] of PATTERNS[name]) a[((oy + y) % NV) * NU + (ox + x) % NU] = 1; };
  function step() {
    births = deaths = 0;
    for (let y = 0; y < NV; y++) for (let x = 0; x < NU; x++) {
      let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += a[((y + dy + NV) % NV) * NU + (x + dx + NU) % NU];
      const i = y * NU + x, alive = a[i];
      b[i] = alive ? (n === 2 || n === 3 ? 1 : 0) : (n === 3 ? 1 : 0);
      if (b[i] && !alive) births++; if (!b[i] && alive) deaths++;
      age[i] = b[i] ? Math.min(60, age[i] + 1) : 0;
    }
    [a, b] = [b, a]; gen++;
  }
  const st = stage(canvas, mode, { clear: 0x050507, starsN: 1200, starsR: 200, cam: { radius: 34, posterRadius: 27, phi: 0.95, theta: 0.4, auto: 0.05 }, hemi: [0xe0f0ff, 0x101018, 0.7], sun: [0xffffff, 1.6, 20, 30, 10] });
  const { scene } = st; const RM = 10, rm = 4;
  const torus = new THREE.Mesh(new THREE.TorusGeometry(RM, rm * 0.98, 48, 120), new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.6, metalness: 0.3 })); torus.rotation.x = Math.PI / 2; scene.add(torus);
  const grid = new THREE.Mesh(new THREE.TorusGeometry(RM, rm * 0.985, NV, NU), new THREE.MeshBasicMaterial({ color: 0x2a3040, wireframe: true, transparent: true, opacity: 0.35 })); grid.rotation.x = Math.PI / 2; scene.add(grid);
  const cell = new THREE.BoxGeometry(1, 1, 1); cell.translate(0, 0, 0.5);
  const cells = new THREE.InstancedMesh(cell, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 }), NU * NV); cells.frustumCulled = false; scene.add(cells);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), nrm = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), c = new THREE.Color();
  function draw() {
    const du = 2 * Math.PI / NU, dv = 2 * Math.PI / NV;
    for (let y = 0; y < NV; y++) for (let x = 0; x < NU; x++) {
      const i = y * NU + x, U = (x + 0.5) * du, V = (y + 0.5) * dv;
      if (!a[i]) { m4.makeScale(0, 0, 0); cells.setMatrixAt(i, m4); continue; }
      nrm.set(Math.cos(U) * Math.cos(V), Math.sin(V), Math.sin(U) * Math.cos(V));
      pos.set((RM + rm * Math.cos(V)) * Math.cos(U), rm * Math.sin(V), (RM + rm * Math.cos(V)) * Math.sin(U));
      q.setFromUnitVectors(z, nrm); const w = (RM + rm * Math.cos(V)) * du * 0.85, hgt = 0.25 + Math.min(age[i], 40) * 0.035;
      sc.set(w, rm * dv * 0.85, hgt); m4.compose(pos, q, sc); cells.setMatrixAt(i, m4);
      c.setHSL(0.55 - Math.min(age[i], 40) / 40 * 0.55, 0.85, 0.55); cells.setColorAt(i, c);
    }
    cells.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
  }
  seedRandom(); stamp('gun', 4, 20);
  for (let k = 0; k < (mode === 'poster' ? 140 : 30); k++) step();
  draw();
  let acc = 0;
  const alive = () => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i]; return n; };
  return sim({
    st, P,
    action(act) {
      if (act === 'random') seedRandom();
      if (act === 'clear') { a.fill(0); age.fill(0); gen = 0; }
      if (act === 'glider') for (let k = 0; k < 6; k++) stamp('glider', (Math.random() * NU) | 0, (Math.random() * NV) | 0);
      if (act === 'gun') { a.fill(0); age.fill(0); stamp('gun', 4, 20); gen = 0; }
      if (act === 'acorn') { a.fill(0); age.fill(0); stamp('acorn', 60, 22); gen = 0; }
      draw();
    },
    step(dt) { if (mode === 'poster') return; acc += dt * P.rate; let changed = false; while (acc >= 1) { step(); acc -= 1; changed = true; } if (changed) draw(); },
    readouts: () => [
      ['Generation', gen.toLocaleString('en-US')],
      ['Live cells', alive().toLocaleString('en-US')],
      ['Births last step', String(births)],
      ['Deaths last step', String(deaths)],
      ['Grid', `${NU} × ${NV} on a torus`],
    ],
  });
}
