// Heat Diffusion — the heat equation ∂T/∂t = α∇²T on a metal plate. Hot spots spread and flatten; copper spreads
// heat about 9 times faster than steel and 300 times faster than glass. Height and colour both show temperature.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { mat: 0, edges: 0, speed: 1, ...params };
  const MATS = [['Copper', 111], ['Aluminium', 97], ['Steel', 12], ['Glass', 0.34]]; // diffusivity, mm²/s
  const st = stage(canvas, mode, { clear: 0x0a0a10, cam: { radius: 28, posterRadius: 23, phi: 1.0, theta: 0.6, auto: 0.03 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; const N = 96, S = 20;
  let T = new Float32Array(N * N), T2 = new Float32Array(N * N);
  const geo = new THREE.PlaneGeometry(S, S, N - 1, N - 1); geo.rotateX(-Math.PI / 2); const col = new Float32Array(N * N * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const plate = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 })); scene.add(plate);
  const heat = (cx, cy, r, val) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < r * r) T[y * N + x] = val; } };
  function reset() { T.fill(0); heat(30, 40, 8, 1); heat(66, 60, 6, 1); heat(55, 25, 5, -0.6); }
  reset(); const c = new THREE.Color();
  const ramp = (v) => v >= 0 ? c.setRGB(0.15 + 0.85 * Math.min(1, v * 1.5), 0.15 + 0.85 * Math.max(0, v - 0.4), 0.2 + 0.6 * Math.max(0, v - 0.75)) : c.setRGB(0.15, 0.2 - 0.1 * v, 0.25 - 0.75 * v);
  let secs = 0;
  function stepHeat(steps) { const fixed = P.edges >= 0.5; for (let s = 0; s < steps; s++) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (fixed && (x === 0 || y === 0 || x === N - 1 || y === N - 1)) { T2[i] = 0; continue; } const l = T[y * N + Math.max(0, x - 1)], r = T[y * N + Math.min(N - 1, x + 1)], u = T[Math.max(0, y - 1) * N + x], d = T[Math.min(N - 1, y + 1) * N + x]; T2[i] = T[i] + 0.24 * (l + r + u + d - 4 * T[i]); } [T, T2] = [T2, T]; } }
  function draw() { const pa = geo.attributes.position; for (let i = 0; i < N * N; i++) { pa.setY(i, T[i] * 7); ramp(T[i]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } pa.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); }
  if (mode === 'poster') stepHeat(60); draw();
  let acc = 0; const alpha = () => MATS[Math.round(P.mat)][1], dx = 200 / N; // plate is 200 mm across
  return sim({ st, P,
    action(a) { if (a === 'reset') { reset(); secs = 0; } if (a === 'hot') { heat(20 + Math.random() * 56, 20 + Math.random() * 56, 6, 1.2); } if (a === 'cold') { heat(20 + Math.random() * 56, 20 + Math.random() * 56, 6, -1); } },
    step(dt) { if (mode === 'poster') return; const simDt = 0.24 * dx * dx / alpha(); acc += dt * P.speed * 25; let k = 0; while (acc >= 1 && k < 40) { stepHeat(1); secs += simDt; acc--; k++; } draw(); },
    readouts: () => { let mx = -9, mn = 9; for (let i = 0; i < N * N; i++) { mx = Math.max(mx, T[i]); mn = Math.min(mn, T[i]); } return [['Material', MATS[Math.round(P.mat)][0]], ['Thermal diffusivity', fmt(alpha(), 2) + ' mm²/s'], ['Plate', '200 mm square'], ['Time elapsed (real material)', secs > 120 ? fmt(secs / 60, 1) + ' min' : fmt(secs, 1) + ' s'], ['Hottest / coldest', fmt(mx * 100, 0) + ' / ' + fmt(mn * 100, 0) + ' °C above room']]; } });
}
