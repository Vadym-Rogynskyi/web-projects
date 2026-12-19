// 2D heat equation ∂T/∂t = α∇²T on a square plate, explicit finite
// differences (FTCS) on a 48×48 grid with the time step kept below the
// stability limit dx²/(4α). A torch moves over the plate adding heat; the
// edges are held at a fixed temperature.
const N = 48, SIZE = 10;
let surf, torch, glow, lbl, T, Tn;
const MAT = { 0: ['Copper', 111], 1: ['Aluminium', 97], 2: ['Steel', 12], 3: ['Glass', 0.34] };

export default {
  id: 'heat-plate',
  intro: 'A torch sweeps over a square metal plate. Height and colour show temperature. Heat spreads out by diffusion and escapes through the cold edges; better conductors smooth the hot spot faster.',
  params: [
    { key: 'mat', label: 'Material (0 Cu, 1 Al, 2 steel, 3 glass)', min: 0, max: 3, step: 1, value: 1, dp: 0 },
    { key: 'power', label: 'Torch power', min: 0, max: 100, step: 1, value: 60, dp: 0 },
    { key: 'edge', label: 'Edge temperature (°C)', min: 0, max: 100, step: 1, value: 20, dp: 0 },
    { key: 'sweep', label: 'Torch sweep speed', min: 0, max: 2, step: 0.05, value: 0.6, dp: 2 },
  ],
  scenarios: [
    { name: 'Aluminium', values: { mat: 1, power: 60, sweep: 0.6 }, desc: 'A good conductor: the heat spreads into a broad, low dome.' },
    { name: 'Steel', values: { mat: 2, power: 60, sweep: 0.6 }, desc: 'Steel conducts about 8× worse: a sharp hot trail follows the torch.' },
    { name: 'Parked torch', values: { mat: 0, power: 80, sweep: 0 }, desc: 'A still torch on copper reaches a steady state where heat in equals heat out.' },
  ],
  metrics: [
    { key: 'max', label: 'Hottest point', unit: '°C', dp: 1 },
    { key: 'mean', label: 'Average plate temperature', unit: '°C', dp: 1 },
    { key: 'grad', label: 'Steepest gradient', unit: '°C/cm', dp: 2 },
    { key: 'alpha', label: 'Diffusivity α', unit: 'mm²/s', dp: 2 },
    { key: 'mat', label: 'Material' },
    { key: 'steps', label: 'Solver steps per second', dp: 0 },
  ],
  chart: { key: 'max', label: 'Hottest point on the plate' },
  camera: { pos: [9, 10, 11], target: [0, 1.5, 0] },
  notes: [
    ['The equation', 'The plate is 10 cm across. Temperature changes at a rate proportional to its curvature: a point hotter than its neighbours cools, a colder one warms. α sets how fast.'],
    ['Numerics', 'Each step, every cell moves toward the average of its four neighbours: T ← T + r(T_N + T_S + T_E + T_W − 4T), with r ≤ 0.25 for stability.'],
    ['Scale', 'Diffusivities are real (copper 111 mm²/s, glass 0.34). Time is compressed differently per material so each one shows visible motion; compare shapes, not clock time.'],
  ],
  fine: 'Time is scaled per material so all four show movement on screen.',
  setup(ctx) {
    surf = ctx.surface(N - 1, N - 1, SIZE, SIZE);
    torch = ctx.mesh(new ctx.THREE.ConeGeometry(0.25, 0.9, 16), '#ffd166'); torch.rotation.x = Math.PI;
    glow = ctx.ball(0.15, '#ff8c5a'); lbl = ctx.label('', '#ffffff', 0.5);
    T = new Float32Array(N * N); Tn = new Float32Array(N * N);
  },
  reset(ctx) { T.fill(ctx.P.edge); },
  rebuild(ctx) { if (!this._init) { T.fill(ctx.P.edge); this._init = true; } },
  update(ctx, dt) {
    const P = ctx.P, m = MAT[Math.round(P.mat)], a = m[1];
    const r = 0.24 * Math.min(1, Math.log10(1 + a) / 2.05 + 0.25), steps = Math.max(1, Math.round(dt * 600));
    const tx = 0.5 + 0.32 * Math.sin(ctx.t * P.sweep), tz = 0.5 + 0.32 * Math.sin(ctx.t * P.sweep * 1.37 + 1);
    const ci = Math.round(tx * (N - 1)), cj = Math.round(tz * (N - 1));
    for (let s = 0; s < steps; s++) {
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const k = j * N + i; Tn[k] = T[k] + r * (T[k - 1] + T[k + 1] + T[k - N] + T[k + N] - 4 * T[k]);
      }
      for (let i = 0; i < N; i++) { Tn[i] = Tn[(N - 1) * N + i] = Tn[i * N] = Tn[i * N + N - 1] = P.edge; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const k = (cj + dj) * N + ci + di; if (k > 0 && k < N * N) Tn[k] += P.power * 0.004 * (di || dj ? 0.5 : 1); }
      [T, Tn] = [Tn, T];
    }
    let mx = -1e9, sum = 0, gmax = 0;
    for (let k = 0; k < N * N; k++) { mx = Math.max(mx, T[k]); sum += T[k]; if (k % N < N - 1) gmax = Math.max(gmax, Math.abs(T[k + 1] - T[k])); }
    const top = Math.max(mx, 120);
    ctx.setSurface(surf, (u, v) => { const k = Math.round(v * (N - 1)) * N + Math.round(u * (N - 1)); return [(T[k] - P.edge) / 25, (T[k] - P.edge) / (top - P.edge + 1e-6)]; });
    const hx = (tx - 0.5) * SIZE, hz = (tz - 0.5) * SIZE, hy = (T[cj * N + ci] - P.edge) / 25;
    torch.position.set(hx, hy + 1.3, hz); glow.position.set(hx, hy + 0.2, hz); glow.visible = P.power > 0;
    ctx.setLabel(lbl, m[0] + ' · peak ' + mx.toFixed(0) + '°C'); lbl.position.set(0, Math.max(3, (mx - P.edge) / 25 + 2), -SIZE / 2);
    return { max: mx, mean: sum / (N * N), grad: gmax / (SIZE / N), alpha: a, mat: m[0], steps: steps / Math.max(dt, 1e-3) };
  },
};
