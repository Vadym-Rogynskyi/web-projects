// Superbugs — bacteria spread across a giant Petri dish divided into bands with ten times more
// antibiotic each step toward the centre. They stall at each wall until a resistant mutant appears,
// then flood the next band. Evolution you can watch.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { mutation: 1, growth: 1, ...params };
  const W = 180, H = 60; let res = new Int8Array(W * H).fill(-1), nxt = new Int8Array(W * H); // resistance level of the cell's population, −1 = empty
  const band = (x) => { const d = Math.min(x, W - 1 - x); return Math.min(4, Math.floor(d / (W / 10))); }; // 0 at the edges … 4 in the middle
  function reset() { res.fill(-1); for (let y = 0; y < H; y++) { res[y * W] = 0; res[y * W + W - 1] = 0; } gen = 0; }
  let gen = 0, mutants = 0;
  function step() {
    nxt.set(res);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (res[i] >= 0) continue;
      // colonise from a neighbour if that population can survive this band's drug level
      const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
      for (const j of nb) { if (j < 0 || res[j] < 0) continue; let r = res[j]; if (Math.random() < 0.0001 * P.mutation) { r = Math.min(4, r + 1); mutants++; } if (r >= band(x) && Math.random() < 0.3) { nxt[i] = r; break; } }
    }
    [res, nxt] = [nxt, res]; gen++;
  }
  const st = stage(canvas, mode, { clear: 0x0c0d10, cam: { radius: 120, posterRadius: 95, phi: 0.8, theta: 0.15, auto: 0.01 }, hemi: [0xffffff, 0x202028, 0.9], sun: [0xffffff, 1.6, 20, 60, 30] });
  const { scene } = st;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(W * 0.6 + 4, 2, H * 0.6 + 4), new THREE.MeshPhysicalMaterial({ color: 0xdfe8f0, transmission: 0.6, transparent: true, opacity: 0.5, roughness: 0.1 })); tray.position.y = -1.2; scene.add(tray);
  const tex = new Uint8Array(W * H * 4), dt = new THREE.DataTexture(tex, W, H, THREE.RGBAFormat); dt.magFilter = THREE.NearestFilter; dt.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(W * 0.6, H * 0.6, W - 1, H - 1); geo.rotateX(-Math.PI / 2); { const uv = geo.attributes.uv.array; for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i]; }
  const plate = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: dt, roughness: 0.6 })); scene.add(plate);
  const BAND = [[24, 24, 28], [44, 26, 46], [70, 24, 68], [96, 20, 90], [120, 16, 112]], BUG = [[255, 255, 255], [255, 220, 120], [255, 150, 60], [255, 80, 80], [210, 60, 255]];
  for (let b = 1; b <= 4; b++) for (const side of [-1, 1]) { const x = side * (W / 2 - b * W / 10) * 0.6; const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, H * 0.6), new THREE.MeshBasicMaterial({ color: 0x8090a0, transparent: true, opacity: 0.25 })); wall.position.set(x, 0.6, 0); scene.add(wall); }
  function draw() {
    const p = geo.attributes.position.array;
    for (let i = 0; i < W * H; i++) { const x = i % W, r = res[i], o = i * 4, b = BAND[band(x)]; const c = r >= 0 ? BUG[r] : b; tex[o] = c[0]; tex[o + 1] = c[1]; tex[o + 2] = c[2]; tex[o + 3] = 255; }
    for (let k = 0; k < W * H; k++) { const gy = (k / W) | 0, gx = k % W; p[k * 3 + 1] = res[(H - 1 - gy) * W + gx] >= 0 ? 0.5 : 0; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); dt.needsUpdate = true;
  }
  reset(); for (let k = 0; k < (mode === "poster" ? 1100 : 200); k++) step(); draw();
  return sim({
    st, P,
    action(a) { if (a === 'reset') { reset(); mutants = 0; draw(); } },
    step(dt) { if (mode === 'poster') return; for (let k = 0; k < Math.round(4 * P.growth); k++) step(); draw(); },
    readouts: () => { let max = -1, filled = 0; for (let i = 0; i < W * H; i++) { if (res[i] > max) max = res[i]; if (res[i] >= 0) filled++; } return [
      ['Generations', gen.toLocaleString('en-US')],
      ['Highest resistance', max < 0 ? '—' : `survives ${['no drug', '1×', '10×', '100×', '1,000×'][max]}`],
      ['Plate covered', fmt(filled / (W * H) * 100, 0) + '%'],
      ['Resistance mutations', mutants.toLocaleString('en-US')],
    ]; },
  });
}
