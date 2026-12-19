// Hard-sphere gas in a 3D box (model units, Boltzmann constant k = 1,
// mass = 1). Elastic collisions between particles and with walls. Pressure
// is measured from momentum delivered to the walls and compared with the
// ideal-gas law P = NkT/V. A speed histogram is compared with Maxwell–Boltzmann.
const NMAX = 300, NB = 24;
let pts, box, hist, curve, lbl, rand, p, v, imp, impT, n;

export default {
  id: 'gas-box',
  intro: 'Molecules bounce around a box and off each other. The bars on the right are how fast they are moving; the curve is the Maxwell–Boltzmann prediction. Pressure is measured from the hits on the walls.',
  params: [
    { key: 'n', label: 'Molecules', min: 50, max: NMAX, step: 10, value: 220, dp: 0 },
    { key: 'T', label: 'Temperature (model units)', min: 0.5, max: 6, step: 0.1, value: 2, dp: 1 },
    { key: 'L', label: 'Box width (volume control)', min: 4, max: 10, step: 0.1, value: 7, dp: 1 },
    { key: 'r', label: 'Molecule radius', min: 0.05, max: 0.25, step: 0.005, value: 0.12, dp: 3 },
  ],
  scenarios: [
    { name: 'Room', values: { T: 2, L: 7, n: 220 }, desc: 'A dilute gas: measured pressure tracks NkT/V closely.' },
    { name: 'Hot', values: { T: 5.5, L: 7, n: 220 }, desc: 'Faster molecules hit harder and more often: pressure rises with T.' },
    { name: 'Squeezed', values: { T: 2, L: 4.5, n: 300 }, desc: 'A small box: collisions are frequent and the gas starts to deviate.' },
  ],
  metrics: [
    { key: 'Pm', label: 'Measured pressure', dp: 3 },
    { key: 'Pi', label: 'Ideal gas NkT/V', dp: 3 },
    { key: 'ratio', label: 'PV ÷ NkT', dp: 3 },
    { key: 'vrms', label: 'rms speed', dp: 3 },
    { key: 'vmean', label: 'Mean speed', dp: 3 },
    { key: 'Tm', label: 'Measured temperature', dp: 3 },
  ],
  chart: { key: 'ratio', label: 'PV ÷ NkT (1 = ideal gas)' },
  camera: { pos: [10, 8, 14], target: [2, 2, 0] },
  notes: [
    ['Kinetic theory', 'Temperature is average kinetic energy: ½m⟨v²⟩ = (3/2)kT. Pressure is the rate of momentum delivered to the walls per unit area.'],
    ['Collisions', 'Pairs of molecules that touch exchange momentum along the line between their centres. This is what spreads speeds into the Maxwell–Boltzmann shape.'],
    ['Real gases', 'When molecules take up a noticeable share of the box, PV/NkT rises above 1: the volume they occupy is not free space. Pressure readings are averaged over the last few seconds.'],
  ],
  setup(ctx) {
    pts = ctx.inst(new ctx.THREE.SphereGeometry(1, 10, 8), NMAX, '#ffffff');
    box = ctx.mesh(new ctx.THREE.BoxGeometry(1, 1, 1), '#8fb4ff', { wireframe: true, transparent: true, opacity: 0.35 });
    hist = ctx.inst(new ctx.THREE.BoxGeometry(0.22, 1, 0.5), NB, ctx.acc); curve = ctx.line([], '#ffd166');
    lbl = ctx.label('speed →', '#8d97ab', 0.45);
    p = new Float32Array(NMAX * 3); v = new Float32Array(NMAX * 3);
  },
  rebuild(ctx) {
    const P = ctx.P; n = Math.round(P.n); rand = ctx.rng(59); const L = P.L, s = Math.sqrt(P.T);
    for (let i = 0; i < NMAX * 3; i++) { p[i] = (rand() - 0.5) * (L - 0.6); v[i] = rand.normal() * s; }
    imp = []; impT = 0;
  },
  update(ctx, dt) {
    const P = ctx.P, L = P.L, h = L / 2, rr = P.r, steps = Math.max(1, Math.round(dt * 120)), sdt = Math.min(dt, 0.05) / steps;
    let hit = 0;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < n * 3; i++) { p[i] += v[i] * sdt; const lim = h - rr; if (p[i] > lim) { p[i] = 2 * lim - p[i]; hit += 2 * Math.abs(v[i]); v[i] = -Math.abs(v[i]); } else if (p[i] < -lim) { p[i] = -2 * lim - p[i]; hit += 2 * Math.abs(v[i]); v[i] = Math.abs(v[i]); } }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const dx = p[j * 3] - p[i * 3], dy = p[j * 3 + 1] - p[i * 3 + 1], dz = p[j * 3 + 2] - p[i * 3 + 2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 4 * rr * rr && d2 > 1e-9) {
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, rv = (v[j * 3] - v[i * 3]) * nx + (v[j * 3 + 1] - v[i * 3 + 1]) * ny + (v[j * 3 + 2] - v[i * 3 + 2]) * nz;
          if (rv < 0) { v[i * 3] += rv * nx; v[i * 3 + 1] += rv * ny; v[i * 3 + 2] += rv * nz; v[j * 3] -= rv * nx; v[j * 3 + 1] -= rv * ny; v[j * 3 + 2] -= rv * nz; }
        }
      }
    }
    // gently steer the kinetic temperature to the set point (thermostat)
    let ke = 0; for (let i = 0; i < n * 3; i++) ke += v[i] * v[i];
    const Tm = ke / (3 * n), f = Math.sqrt(1 + 0.02 * (P.T / Tm - 1)); for (let i = 0; i < n * 3; i++) v[i] *= f;
    imp.push([dt, hit]); impT += dt; while (impT > 3 && imp.length > 1) impT -= imp.shift()[0];
    const area = 6 * L * L, Pm = imp.reduce((a, x) => a + x[1], 0) / Math.max(impT, 1e-3) / area, Vol = L ** 3, Pi = n * Tm / Vol;
    box.scale.setScalar(L); box.position.set(0, h, 0);
    const sp = []; let sum = 0;
    for (let i = 0; i < NMAX; i++) {
      if (i >= n) { ctx.setInst(pts, i, 0, -50, 0, 0, 0, 0); continue; }
      const s = Math.hypot(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); sp.push(s); sum += s;
      ctx.setInst(pts, i, p[i * 3], p[i * 3 + 1] + h, p[i * 3 + 2], rr, rr, rr, ctx.ramp(s / (3 * Math.sqrt(P.T))));
    }
    const vmax = 4 * Math.sqrt(P.T), bins = new Array(NB).fill(0); sp.forEach(s => { const k = Math.floor(s / vmax * NB); if (k < NB) bins[k]++; });
    const x0 = h + 1.5, W = 7, bw = vmax / NB, H = 5 / (n * bw * Math.sqrt(2 / Math.PI) * 2 / Math.sqrt(P.T) / Math.E * 1.1);
    bins.forEach((c, k) => { const y = c * H; ctx.setInst(hist, k, x0 + (k + 0.5) * W / NB, y / 2, 0, 1, y, 1); });
    const cv = []; for (let k = 0; k <= 60; k++) { const s = k / 60 * vmax, f2 = Math.sqrt(2 / Math.PI) * (s * s) / (P.T ** 1.5) * Math.exp(-s * s / (2 * P.T)); cv.push([x0 + k / 60 * W, f2 * n * bw * H, 0.3]); }
    ctx.setLine(curve, cv); lbl.position.set(x0 + W / 2, -0.4, 0.8);
    return { Pm, Pi, ratio: Pm / Pi, vrms: Math.sqrt(3 * Tm), vmean: sum / n, Tm };
  },
};
