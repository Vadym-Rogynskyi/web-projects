// A ripple tank: the wave equation solved on a 160×160 grid, shown as a 3D water surface. Two dippers make circular
// waves that interfere: bright ridges where crests meet crests, flat calm where crest meets trough. Add a barrier with
// one or two slits to see diffraction and Young's double-slit pattern.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField, hsl } from '../kit/field.js';
export async function create(canvas, { params, mode }) {
  const P = { freq: 1.2, sep: 0.3, setup: 0, amp: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x06080d, cam: { radius: 20, posterRadius: 16, phi: 0.8, theta: 0.0, auto: 0.02 }, hemi: [0xdfe8ff, 0x101828, 1.1], sun: [0xffffff, 1.8, 6, 12, 4] });
  const N = 160; const hf = heightField(N, 16, { rough: 0.15 }); hf.material.metalness = 0.3; st.scene.add(hf);
  let u = new Float32Array(N * N), up = new Float32Array(N * N), wall = new Uint8Array(N * N), T = 0, key = '';
  function setup() { wall.fill(0); u.fill(0); up.fill(0); const s = Math.round(P.setup); if (s > 0) { const y = Math.floor(N * 0.45); for (let x = 0; x < N; x++) { const d = Math.abs(x - N / 2); const open = s === 1 ? d < 4 : Math.abs(d - N * P.sep * 0.25) < 3; if (!open) { wall[y * N + x] = 1; wall[(y + 1) * N + x] = 1; } } } }
  function step(dt) { const c2 = 0.24; const nu = new Float32Array(N * N); const s = Math.round(P.setup), w = P.freq * 6.283;
    if (s === 0) { const d = Math.round(N * P.sep * 0.5); [N / 2 - d, N / 2 + d].forEach((x) => { const i = Math.floor(N * 0.25) * N + Math.floor(x); u[i] = P.amp * Math.sin(w * T) * 2; }); } else { for (let x = 1; x < N - 1; x++) u[3 * N + x] = P.amp * Math.sin(w * T) * 0.8; }
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (wall[i]) { nu[i] = 0; continue; } const lap = u[i - 1] + u[i + 1] + u[i - N] + u[i + N] - 4 * u[i]; nu[i] = (2 * u[i] - up[i] + c2 * lap) * 0.9985; }
    // absorbing edges
    for (let k = 0; k < N; k++) { nu[k] = u[k + N]; nu[(N - 1) * N + k] = u[(N - 2) * N + k]; nu[k * N] = u[k * N + 1]; nu[k * N + N - 1] = u[k * N + N - 2]; }
    up = u; u = nu; T += dt; }
  function draw() { hf.fill((i, j) => { const k = j * N + i; if (wall[k]) return [0.6, 0.5, 0.5, 0.55]; const v = u[k]; return [v * 0.6, ...hsl(0.55 + v * 0.05, 0.7, Math.max(0.12, Math.min(0.85, 0.35 + v * 0.5)))]; }); }
  setup(); if (mode === 'poster') for (let k = 0; k < 260; k++) step(1 / 60); draw();
  return sim({ st, P, step(dt) { const k = Math.round(P.setup) + ':' + P.sep; if (k !== key) { key = k; setup(); } if (mode === 'poster') return; for (let s = 0; s < 3; s++) step(1 / 60); draw(); },
    action(a) { if (a === 'two') P.setup = 0; if (a === 'single') P.setup = 1; if (a === 'double') P.setup = 2; if (a === 'close') P.sep = 0.15; if (a === 'far') P.sep = 0.45; if (a === 'high') P.freq = 2.2; if (a === 'low') P.freq = 0.7; },
    readouts: () => { const lam = 0.49 * 60 / (P.freq * 60) * 16 / N * 2.0; return [['Setup', ['two dippers', 'single slit', 'double slit'][Math.round(P.setup)]], ['Frequency', fmt(P.freq, 2) + ' Hz (scaled)'], ['Source spacing', fmt(P.sep * 16, 1) + ' units'], ['Bright fringes', 'path difference = whole wavelengths'], ['Equation', '∂²u/∂t² = c²∇²u (finite differences)']]; } });
}
