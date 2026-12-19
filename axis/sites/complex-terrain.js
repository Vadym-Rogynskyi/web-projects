// f(z) = ∏(z − z_k) for roots z_k moving on circles. Height = log|f(z)|
// (clipped), colour = arg f(z) as hue (domain colouring). The number of
// roots inside the unit circle is counted with the argument principle:
// (1/2π) × total change of arg f around |z| = 1.
const G = 90, S = 10, EXT = 2.2;
let surf, rootsM, ring, lbl, roots;

function f(z) { let re = 1, im = 0; for (const [a, b] of roots) { const x = z[0] - a, y = z[1] - b, r = re * x - im * y; im = re * y + im * x; re = r; } return [re, im]; }

export default {
  id: 'complex-terrain',
  intro: 'A complex polynomial drawn as a landscape: height is the size of f(z), colour is its angle. Every zero is a pit where all colours meet. The roots wander, and the ring counts how many are inside it using only the colours along its edge.',
  params: [
    { key: 'deg', label: 'Degree (number of roots)', min: 2, max: 6, step: 1, value: 4, dp: 0 },
    { key: 'spread', label: 'Root orbit radius', min: 0.2, max: 1.8, step: 0.01, value: 1, dp: 2 },
    { key: 'spin', label: 'Root speed', min: 0, max: 1, step: 0.01, value: 0.25, dp: 2 },
    { key: 'clip', label: 'Height clip (log scale)', min: 1, max: 4, step: 0.05, value: 2.2, dp: 2 },
  ],
  scenarios: [
    { name: 'Four roots', values: { deg: 4, spread: 1, spin: 0.25 }, desc: 'Four zeros dance in and out of the unit circle.' },
    { name: 'Tight cluster', values: { deg: 6, spread: 0.45, spin: 0.2 }, desc: 'All six roots inside: the colours wrap six times around the ring.' },
    { name: 'Wide', values: { deg: 3, spread: 1.6, spin: 0.35 }, desc: 'Roots mostly outside the ring: the count drops toward zero.' },
  ],
  metrics: [
    { key: 'inside', label: 'Zeros inside |z| = 1 (argument principle)', dp: 0 },
    { key: 'check', label: 'Zeros inside (direct count)', dp: 0 },
    { key: 'f0', label: '|f(0)|', dp: 3 },
    { key: 'arg0', label: 'arg f(0)', unit: '°', dp: 0 },
    { key: 'minr', label: 'Root closest to the ring', dp: 3 },
    { key: 'deg', label: 'Degree', dp: 0 },
  ],
  chart: { key: 'inside', label: 'Zeros inside the unit circle' },
  camera: { pos: [5, 11, 8], target: [0, -0.5, 0] },
  fog: false,
  notes: [
    ['Domain colouring', 'Each point z is coloured by the angle of f(z), going once around the colour wheel for a full turn. Zeros are points where every colour meets.'],
    ['Argument principle', 'Walking once around a closed loop, the angle of f turns by 2π for every zero inside. The ring adds up that turning at 720 points and divides by 2π.'],
    ['Terrain', 'Height is log|f(z)|, clipped so that the pits at the zeros and the rising walls far away both fit on screen.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    surf = ctx.surface(G, G, S, S);
    rootsM = ctx.inst(new THREE.SphereGeometry(0.12, 16, 12), 6, '#ffffff');
    const pts = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; pts.push([Math.cos(a) * S / (2 * EXT), 0, -Math.sin(a) * S / (2 * EXT)]); }
    ring = ctx.tube(pts, 0.04, '#ffffff'); lbl = ctx.label('', '#ffffff', 0.55); lbl.position.set(0, 4, 0);
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, n = Math.round(P.deg), t = ctx.t * P.spin;
    roots = []; for (let k = 0; k < n; k++) { const r = P.spread * (0.6 + 0.5 * Math.sin(t * (0.7 + k * 0.23) + k)), a = t * (1 + k * 0.31) * (k % 2 ? -1 : 1) + k * 2 * Math.PI / n; roots.push([r * Math.cos(a), r * Math.sin(a)]); }
    const col = new ctx.THREE.Color(), clip = P.clip;
    const cache = [];
    ctx.setSurface(surf, (u, v) => {
      const z = [(u - 0.5) * 2 * EXT, (0.5 - v) * 2 * EXT], w = f(z), m = Math.hypot(...w), h = Math.max(-clip, Math.min(clip, Math.log(m + 1e-9)));
      const hue = (Math.atan2(w[1], w[0]) / (2 * Math.PI) + 1) % 1; const c = new ctx.THREE.Color().setHSL(hue, 0.75, 0.3 + 0.25 * (h + clip) / (2 * clip));
      return [h * 0.7 + clip * 0.7 * 0, c];
    });
    roots.forEach(([a, b], k) => ctx.setInst(rootsM, k, a * S / (2 * EXT), -P.clip * 0.7 + 0.1, -b * S / (2 * EXT)));
    for (let k = n; k < 6; k++) ctx.setInst(rootsM, k, 0, -50, 0, 0, 0, 0);
    let tot = 0, prev = null; const M = 720;
    for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI, w = f([Math.cos(a), Math.sin(a)]), arg = Math.atan2(w[1], w[0]); if (prev !== null) { let d = arg - prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; tot += d; } prev = arg; }
    const inside = Math.round(tot / (2 * Math.PI)), check = roots.filter(r => Math.hypot(...r) < 1).length, f0 = f([0, 0]);
    ctx.setLabel(lbl, inside + ' zero' + (inside === 1 ? '' : 's') + ' inside the ring');
    return { inside, check, f0: Math.hypot(...f0), arg0: Math.atan2(f0[1], f0[0]) * 180 / Math.PI, minr: Math.min(...roots.map(r => Math.abs(Math.hypot(...r) - 1))), deg: n };
  },
};
