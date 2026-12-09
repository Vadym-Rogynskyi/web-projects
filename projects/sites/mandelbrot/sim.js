// Mandelbrot Set — iterate z → z² + c from z = 0; c belongs to the set if z never escapes. Height and colour show
// how many steps it takes to escape (smoothed), turning the famous boundary into a mountain range you can fly over.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { iter: 120, zoom: 0, spot: 0, height: 1, ...params };
  const SPOTS = [['Whole set', -0.6, 0, 3.2], ['Seahorse valley', -0.745, 0.11, 0.06], ['Elephant valley', 0.282, 0.01, 0.04], ['Mini Mandelbrot', -1.7685, 0.0019, 0.012]];
  const st = stage(canvas, mode, { clear: 0x05040a, cam: { radius: 26, posterRadius: 20, phi: 0.85, theta: 0.3, auto: 0.02 }, hemi: [0xffffff, 0x101020, 0.8], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; const N = mode === 'embed' ? 160 : 220, S = 20;
  const geo = new THREE.PlaneGeometry(S, S, N - 1, N - 1); geo.rotateX(-Math.PI / 2); const col = new Float32Array(N * N * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, flatShading: false })); scene.add(mesh);
  let cx, cy, w, inside = 0; const c = new THREE.Color();
  function target() { const s = SPOTS[Math.round(P.spot)]; return [s[1], s[2], s[3]]; }
  function compute() {
    const pa = geo.attributes.position, M = Math.round(P.iter); inside = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x0 = cx + (i / (N - 1) - 0.5) * w, y0 = cy + (0.5 - j / (N - 1)) * w; let x = 0, y = 0, k = 0;
      while (k < M && x * x + y * y < 256) { const t = x * x - y * y + x0; y = 2 * x * y + y0; x = t; k++; }
      const idx = j * N + i; let h, sm;
      if (k >= M) { h = 0; inside++; c.setRGB(0.02, 0.02, 0.05); } else { sm = k + 1 - Math.log2(Math.log2(x * x + y * y) / 2); const f = sm / M; h = Math.pow(1 - f, 6) * 0 + Math.min(1, Math.log(1 + sm) / Math.log(1 + M)); c.setHSL((0.62 + sm * 0.015) % 1, 0.75, 0.25 + 0.45 * h); }
      pa.setY(idx, (k >= M ? 3.2 : h * 3.2) * P.height); col[idx * 3] = c.r; col[idx * 3 + 1] = c.g; col[idx * 3 + 2] = c.b;
    }
    pa.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  [cx, cy, w] = target(); if (mode === 'poster') { P.spot = 1; [cx, cy, w] = target(); } compute();
  let acc = 0, goal = target();
  return sim({ st, P,
    set(k) { if (k === 'spot') goal = target(); else compute(); },
    action(a) { const m = { whole: 0, seahorse: 1, elephant: 2, mini: 3 }[a]; if (m !== undefined) { P.spot = m; goal = target(); } },
    step(dt) { if (mode === 'poster') return; acc += dt; if (acc < 0.12) return; acc = 0; const d = Math.abs(Math.log(w / goal[2])) + Math.abs(cx - goal[0]) / w + Math.abs(cy - goal[1]) / w; if (d > 0.01) { const k = 0.25; cx += (goal[0] - cx) * k; cy += (goal[1] - cy) * k; w = Math.exp(Math.log(w) + (Math.log(goal[2]) - Math.log(w)) * k); compute(); } },
    readouts: () => [['View', SPOTS[Math.round(P.spot)][0]], ['Centre', fmt(cx, 4) + (cy >= 0 ? ' + ' : ' − ') + fmt(Math.abs(cy), 4) + 'i'], ['Zoom', fmt(3.2 / w, 0) + '×'], ['Iterations', String(Math.round(P.iter))], ['Points in the set', fmt(inside / (N * N) * 100, 1) + '% of view']] });
}
