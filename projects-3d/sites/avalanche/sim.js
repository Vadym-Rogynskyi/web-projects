// Snow avalanches as self-organised criticality. Snow falls on a mountain slope; wherever the snowpack on a cell
// outweighs its neighbour downhill by more than the weak layer can hold, it slides, loading the next cell, which may slide
// too. Most slides are tiny, a few are huge: the size histogram follows a power law, like real avalanche records.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField } from '../kit/field.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { snowfall: 1, stability: 1, slope: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x9fb4cc, fog: [0x9fb4cc, 40, 90], cam: { radius: 42, posterRadius: 36, phi: 1.12, theta: 1.25, auto: 0.02, target: [0, 3, 0] }, hemi: [0xffffff, 0x6a7890, 1.4], sun: [0xfff2e0, 1.6, -10, 20, 12] });
  const N = 64, SZ = 30; const hf = heightField(N, SZ, { rough: 0.85 }); st.scene.add(hf);
  const base = new Float32Array(N * N), snow = new Float32Array(N * N), moved = new Float32Array(N * N);
  const nz = (x, y) => Math.sin(x * 3.1 + 1.2) * Math.cos(y * 2.3) * 0.5 + Math.sin(x * 7.3 + y * 5.1) * 0.18;
  function terrain() { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / (N - 1) * 2 - 1, v = j / (N - 1) * 2 - 1; base[j * N + i] = 0.55 * ((1 - v) * 7 * P.slope + Math.max(0, 1 - Math.abs(u) * 1.2) * 2 * (1 - v) + nz(u, v) * 3.2 + Math.abs(Math.sin(u * 9)) * 1.2 - Math.abs(u) * 1.5); } }
  function reset() { terrain(); for (let k = 0; k < N * N; k++) snow[k] = Math.random() * 0.25 + (Math.sin(k * 0.37) > 0.3 ? 0.35 : 0.05); moved.fill(0); sizes.length = 0; biggest = 0; last = 0; count = 0; }
  const sizes = []; let biggest = 0, last = 0, count = 0, active = 0, acc = 0, cur = 0;
  const pn = panel(2.2, 1.15, 512); st.scene.add(st.cam); st.cam.add(pn); pn.position.set(2.7, 1.65, -7.5);
  const H = (k) => base[k] + snow[k];
  function relax() { let any = 0; const lim = 0.55 * P.stability; for (let j = 0; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (snow[k] < 0.05) continue; let best = -1, bd = 0; for (const d of [N, N - 1, N + 1]) { const q = k + d, diff = H(k) - H(q); if (diff > bd) { bd = diff; best = q; } } if (best >= 0 && bd > lim + 0.35) { const m = Math.min(snow[k], (bd - lim) * 0.5 + 0.2); snow[k] -= m; snow[best] += m; moved[k] = 1; moved[best] = 1; cur += m; any++; } }
    for (let i = 0; i < N; i++) snow[(N - 1) * N + i] *= 0.9; return any; }
  function step(dt) { if (!active) { const r = 0.006 * P.snowfall * dt * 60; for (let n = 0; n < 6; n++) { const k = Math.floor(Math.random() * N * (N - 1)); snow[k] += r * 6 * Math.random(); } }
    const a = relax(); if (a) active = 1; else if (active) { active = 0; if (cur > 0.05) { last = cur; sizes.push(cur); if (sizes.length > 400) sizes.shift(); biggest = Math.max(biggest, cur); count++; } cur = 0; }
    for (let k = 0; k < N * N; k++) moved[k] *= 0.96; }
  function draw() { hf.fill((i, j) => { const k = j * N + i, s = Math.min(1, Math.max(0, snow[k] - 0.05) * 2.2), m = moved[k]; const rock = [0.22, 0.21, 0.22]; const sn = [0.92 - m * 0.1, 0.95 - m * 0.3, 1.0 - m * 0.55]; return [H(k), rock[0] + (sn[0] - rock[0]) * s, rock[1] + (sn[1] - rock[1]) * s, rock[2] + (sn[2] - rock[2]) * s]; }); }
  function chart() { const g = pn.ctx, W = pn.cw, Hh = pn.ch; g.clearRect(0, 0, W, Hh); g.fillStyle = 'rgba(10,16,30,0.85)'; g.fillRect(0, 0, W, Hh); const bins = new Array(12).fill(0); sizes.forEach((s) => { const b = Math.max(0, Math.min(11, Math.floor(Math.log2(s * 20)))); bins[b]++; }); const mx = Math.max(1, ...bins); bins.forEach((n, b) => { const hh = n ? Math.log(1 + n) / Math.log(1 + mx) * (Hh - 50) : 0; g.fillStyle = '#9ad0ff'; g.fillRect(14 + b * (W - 28) / 12, Hh - 12 - hh, (W - 28) / 12 - 4, hh); }); g.fillStyle = '#e6eeff'; g.font = '600 20px Inter, sans-serif'; g.fillText('Avalanche sizes (log–log): many small, few huge', 10, 24); pn.refresh(); }
  reset(); if (mode === 'poster') { for (let k = 0; k < 1500; k++) step(1 / 30); } draw(); chart(); let ct = 0, key = P.slope;
  return sim({ st, P, step(dt) { if (P.slope !== key) { key = P.slope; terrain(); } if (mode === 'poster') return; const n = Math.max(1, Math.round(2 * P.speed)); for (let k = 0; k < n; k++) step(1 / 30); draw(); ct += dt; if (ct > 0.5) { ct = 0; chart(); } },
    action(a) { if (a === 'storm') P.snowfall = 4; if (a === 'calm') P.snowfall = 1; if (a === 'trigger') { const i = 10 + Math.floor(Math.random() * (N - 20)); for (let d = -3; d <= 3; d++) snow[8 * N + i + d] += 1.5; } if (a === 'weak') P.stability = 0.5; if (a === 'reset') reset(); },
    readouts: () => [['State', active ? 'AVALANCHE running' : 'loading'], ['Last slide', fmt(last, 2) + ' units of snow'], ['Largest so far', fmt(biggest, 2)], ['Avalanches', String(count)], ['Snowfall', fmt(P.snowfall, 1) + '×'], ['Idea', 'self-organised criticality']] });
}
