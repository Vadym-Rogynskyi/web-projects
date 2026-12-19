// A source moving at Mach M emits a wavefront every period. Each front is
// a sphere centred where it was emitted, growing at the speed of sound.
// Observed frequency f' = f / (1 − M cos θ) for a stationary listener.
const MAXF = 42, SEG = 64;
let fronts = [], src, cone, lbls = [], emitted = [];

export default {
  id: 'doppler-cone',
  intro: 'A sound source flies left to right, emitting a ring of sound at regular beats. Ahead of it the rings crowd together (higher pitch); behind they spread out. Past Mach 1 they pile into a shock cone.',
  params: [
    { key: 'mach', label: 'Speed (Mach number)', min: 0, max: 2.5, step: 0.01, value: 0.6, dp: 2 },
    { key: 'f', label: 'Emitted frequency (Hz)', min: 100, max: 1000, step: 10, value: 440, dp: 0 },
    { key: 'c', label: 'Speed of sound (m/s)', min: 300, max: 360, step: 1, value: 343, dp: 0 },
  ],
  scenarios: [
    { name: 'Subsonic', values: { mach: 0.5 }, desc: 'Fronts bunch up ahead and stretch behind: the ambulance effect.' },
    { name: 'Mach 1', values: { mach: 1 }, desc: 'The source keeps pace with its own sound: every front touches at the nose.' },
    { name: 'Supersonic', values: { mach: 1.9 }, desc: 'Fronts trail behind in a cone; the boom arrives along its edge.' },
  ],
  metrics: [
    { key: 'v', label: 'Source speed', unit: 'm/s', dp: 0 },
    { key: 'ahead', label: 'Pitch heard ahead', unit: 'Hz', dp: 0 },
    { key: 'behind', label: 'Pitch heard behind', unit: 'Hz', dp: 0 },
    { key: 'side', label: 'Pitch heard at 90°', unit: 'Hz', dp: 0 },
    { key: 'cone', label: 'Mach cone half-angle', unit: '°', dp: 1 },
    { key: 'lam', label: 'Wavelength ahead', unit: 'm', dp: 3 },
  ],
  chart: { key: 'ahead', label: 'Pitch heard ahead' },
  camera: { pos: [0, 19, 19], target: [0, 0, 0] },
  notes: [
    ['Moving source', 'Each front is emitted from where the source was at that moment. Fronts ahead are closer together, so the wavelength is shorter and the pitch is higher: f′ = f/(1 − M cos θ).'],
    ['Mach 1', 'At the speed of sound the formula for straight ahead divides by zero: every front arrives at once. That pile-up is the sound barrier.'],
    ['Mach cone', 'Faster than sound, fronts form a cone of half-angle sin⁻¹(1/M). A listener hears the sonic boom when the cone sweeps past.'],
  ],
  setup(ctx) {
    for (let i = 0; i < MAXF; i++) fronts.push(ctx.line([], ctx.acc, ctx.scene, { opacity: 1 }));
    src = ctx.mesh(new ctx.THREE.ConeGeometry(0.35, 1.4, 16), '#ffffff'); src.rotation.z = -Math.PI / 2;
    cone = ctx.line([], '#ff5a6e', ctx.scene, { segments: true });
    lbls = [ctx.label('higher pitch', '#ffd166', 0.5), ctx.label('lower pitch', '#8fb4ff', 0.5)];
    ctx.floor(40, 40, -0.5);
  },
  rebuild() { emitted = []; },
  update(ctx) {
    const P = ctx.P, c = 2.2, v = P.mach * c, T = 0.45, span = 26, t = ctx.t + 6;
    const x = t2 => ((v * t2) % span + span) % span - span / 2;
    const k = Math.floor(t / T);
    if (!emitted.length || emitted.at(-1).k < k) emitted.push({ k, t: k * T, x: x(k * T), wrap: Math.floor(v * k * T / span) });
    while (emitted.length > MAXF) emitted.shift();
    const wnow = Math.floor(v * t / span);
    for (let i = 0; i < MAXF; i++) {
      const e = emitted[i], l = fronts[i];
      if (!e || e.wrap !== wnow) { ctx.setLine(l, []); continue; }
      const r = c * (t - e.t), pts = [];
      for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2; pts.push([e.x + r * Math.cos(a), 0, r * Math.sin(a)]); }
      ctx.setLine(l, pts); l.material.opacity = Math.max(0.08, 1 - r / 16);
    }
    const sx = x(t); src.position.set(sx, 0, 0);
    if (P.mach > 1) { const a = Math.asin(1 / P.mach), L = 14; ctx.setLine(cone, [[sx, 0, 0], [sx - L * Math.cos(a), 0, L * Math.sin(a)], [sx, 0, 0], [sx - L * Math.cos(a), 0, -L * Math.sin(a)]]); }
    else ctx.setLine(cone, []);
    lbls[0].position.set(sx + 4, 1.2, 0); lbls[1].position.set(sx - 5, 1.2, 0);
    const vv = P.mach * P.c, f = P.f, M = P.mach;
    return { v: vv, ahead: M < 1 ? f / (1 - M) : Infinity, behind: f / (1 + M), side: f, cone: M > 1 ? Math.asin(1 / M) * 180 / Math.PI : 'No cone below Mach 1', lam: M < 1 ? (P.c - vv) / f : 0 };
  },
};
