// Falling sand: every grain follows three rules — fall straight down, else slide diagonally, else stay. Water also
// flows sideways, fire rises and burns wood, plants grow into water. Paint with the mouse; an automatic brush keeps
// pouring when you're not drawing. The grid is shown on a tilted 3D slab.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { material: 1, brush: 4, speed: 2, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0c0b0a, cam: { radius: 15, posterRadius: 12.5, phi: 1.25, theta: 0.0, auto: 0.0 }, hemi: [0xffffff, 0x333, 1.2], sun: [0xffffff, 1, 5, 10, 10] });
  const W = 200, H = 130, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); const img = g.createImageData(W, H);
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(16, 16 * H / W), new THREE.MeshBasicMaterial({ map: tex })); st.scene.add(slab); const frame = new THREE.Mesh(new THREE.BoxGeometry(16.6, 16 * H / W + 0.6, 0.4), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.8 })); frame.position.z = -0.25; st.scene.add(frame);
  const E = 0, SAND = 1, WATER = 2, WALL = 3, WOOD = 4, FIRE = 5, PLANT = 6, SMOKE = 7; const NAMES = ['empty', 'sand', 'water', 'stone', 'wood', 'fire', 'plant', 'smoke'];
  const COLS = [[14, 13, 18], [230, 190, 110], [60, 130, 230], [120, 120, 130], [140, 90, 50], [255, 120, 30], [80, 200, 90], [90, 90, 100]];
  let c = new Uint8Array(W * H), life = new Uint8Array(W * H), frame_ = 0, counts = new Array(8).fill(0);
  const at = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? WALL : c[y * W + x]); const set = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) { c[y * W + x] = v; life[y * W + x] = v === FIRE ? 30 + Math.random() * 30 : v === SMOKE ? 40 : 0; } };
  const swap = (a, b) => { const t = c[a]; c[a] = c[b]; c[b] = t; const l = life[a]; life[a] = life[b]; life[b] = l; };
  function scene0() { c.fill(0); for (let x = 20; x < 90; x++) set(x, 70 + Math.floor((x - 20) * 0.25), WALL); for (let x = 110; x < 180; x++) set(x, 95 - Math.floor((x - 110) * 0.2), WALL); for (let x = 60; x < 140; x++) for (let y = 120; y < 128; y++) set(x, y, WOOD); for (let x = 150; x < 160; x++) for (let y = 105; y < 125; y++) set(x, y, PLANT); }
  function stepSim() { frame_++; const dir = frame_ % 2 ? 1 : -1;
    for (let y = H - 1; y >= 0; y--) for (let i = 0; i < W; i++) { const x = dir > 0 ? i : W - 1 - i, k = y * W + x, v = c[k]; if (v === E || v === WALL || v === WOOD) continue; const r = Math.random() < 0.5 ? 1 : -1;
      if (v === SAND) { if (at(x, y + 1) === E || at(x, y + 1) === WATER) swap(k, k + W); else if (at(x + r, y + 1) === E || at(x + r, y + 1) === WATER) swap(k, k + W + r); }
      else if (v === WATER) { if (at(x, y + 1) === E) swap(k, k + W); else if (at(x + r, y + 1) === E) swap(k, k + W + r); else if (at(x + r, y) === E) swap(k, k + r); else if (at(x - r, y) === E) swap(k, k - r); }
      else if (v === FIRE) { if (--life[k] <= 0) { c[k] = Math.random() < 0.3 ? SMOKE : E; life[k] = 30; continue; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(x + dx, y + dy); if ((n === WOOD || n === PLANT) && Math.random() < 0.08) set(x + dx, y + dy, FIRE); if (n === WATER) { c[k] = SMOKE; life[k] = 30; } } if (at(x + r, y - 1) === E && Math.random() < 0.6) swap(k, k - W + r); }
      else if (v === SMOKE) { if (--life[k] <= 0) { c[k] = E; continue; } if (at(x + r, y - 1) === E) swap(k, k - W + r); else if (at(x + r, y) === E) swap(k, k + r); }
      else if (v === PLANT) { if (Math.random() < 0.02) { const dx = r, dy = Math.random() < 0.5 ? -1 : 0; if (at(x + dx, y + dy) === WATER) set(x + dx, y + dy, PLANT); } } }
  }
  function paint(px, py, m, rad) { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (dx * dx + dy * dy <= rad * rad && Math.random() < (m === WALL || m === WOOD ? 1 : 0.5)) { const x = px + dx, y = py + dy; if (at(x, y) === E || m === E) set(x, y, m); } }
  function draw() { counts.fill(0); const d = img.data; for (let k = 0; k < W * H; k++) { const v = c[k]; counts[v]++; const cc = COLS[v], j = (k % 7) * 3; d[k * 4] = cc[0] + (v ? j : 0); d[k * 4 + 1] = cc[1] + (v ? j : 0); d[k * 4 + 2] = cc[2] + (v === FIRE ? 0 : v ? j : 0); d[k * 4 + 3] = 255; } g.putImageData(img, 0, 0); tex.needsUpdate = true; }
  let mouse = null, down = false, lastUser = -9, T = 0; const ray = new THREE.Raycaster();
  const toCell = (e) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, st.cam); const h = ray.intersectObject(slab)[0]; return h ? [Math.floor(h.uv.x * W), Math.floor((1 - h.uv.y) * H)] : null; };
  canvas.addEventListener('pointerdown', (e) => { if (e.shiftKey || e.button === 2) return; down = true; mouse = toCell(e); if (mouse) e.stopImmediatePropagation(); }, true); canvas.addEventListener('pointermove', (e) => { if (down) mouse = toCell(e); }); window.addEventListener('pointerup', () => (down = false));
  scene0(); if (mode === 'poster') { for (let k = 0; k < 500; k++) { if (k % 2 === 0) { paint(40 + (k % 60), 5, SAND, 3); paint(130 + (k % 30), 5, WATER, 3); } if (k === 300) paint(80, 118, FIRE, 4); stepSim(); } } draw();
  return sim({ st, P, step(dt) { if (mode === 'poster') return; T += dt; if (down && mouse) { paint(mouse[0], mouse[1], Math.round(P.material), Math.round(P.brush)); lastUser = T; } else if (P.auto && T - lastUser > 3) { const ph = Math.floor(T / 5) % 4; const x = Math.floor(W / 2 + Math.sin(T * 0.7) * W * 0.4); paint(x, 4, [SAND, WATER, SAND, FIRE][ph], ph === 3 ? 2 : 3); if (ph === 3 && Math.random() < 0.05) paint(100 + Math.floor(Math.random() * 30), 116, FIRE, 2); if (counts[SAND] + counts[WATER] > W * H * 0.45) scene0(); } for (let k = 0; k < Math.round(P.speed); k++) stepSim(); draw(); },
    action(a) { const M = { sand: SAND, water: WATER, stone: WALL, wood: WOOD, fire: FIRE, plant: PLANT, erase: E }; if (a in M) P.material = M[a]; if (a === 'clear') scene0(); },
    readouts: () => [['Brush', NAMES[Math.round(P.material)] + ' (drag on the slab)'], ['Sand · water', counts[SAND] + ' · ' + counts[WATER]], ['Fire · smoke', counts[FIRE] + ' · ' + counts[SMOKE]], ['Plants · wood', counts[PLANT] + ' · ' + counts[WOOD]], ['Grid', W + ' × ' + H + ' cells'], ['Orbit', 'Shift-drag to rotate the view']] });
}
