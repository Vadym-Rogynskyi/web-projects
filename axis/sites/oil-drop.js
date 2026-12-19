// Millikan's oil drop. A drop of radius r falls at terminal speed
// v = 2 r² ρ g / (9 η). Between plates with field E = V/d, it hovers when
// q E = m g, so q = m g d / V. The autopilot finds the hovering voltage for
// many drops; the charges land on whole multiples of e = 1.602×10⁻¹⁹ C.
const E0 = 1.602e-19, ETA = 1.82e-5, RHO = 886, G = 9.81, N = 40;
let drops, plates = [], lbl, hist, rand, list, st;

export default {
  id: 'oil-drop',
  intro: 'Tiny oil drops drift between two metal plates. Each one picked up a few extra electrons from a spray. Adjust the voltage until a drop hovers, measure it, repeat: the charges always come out as whole multiples of one smallest charge, the electron’s.',
  params: [
    { key: 'V', label: 'Plate voltage (V)', min: 0, max: 6000, step: 10, value: 0, dp: 0 },
    { key: 'd', label: 'Plate gap (mm)', min: 5, max: 20, step: 0.5, value: 16, dp: 1 },
    { key: 'noise', label: 'Measurement error', min: 0, max: 8, step: 0.5, value: 2, unit: '%', dp: 1 },
    { key: 'auto', label: 'Autopilot balances each drop (1) or you set V (0)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Careful lab', values: { noise: 2, auto: 1 }, desc: 'Small error: the histogram shows sharp peaks at 1e, 2e, 3e…' },
    { name: 'Sloppy lab', values: { noise: 7, auto: 1 }, desc: 'With 7% error the peaks blur together for higher charges.' },
    { name: 'Manual', values: { auto: 0, V: 1500 }, desc: 'Set the voltage yourself: drops with the right charge-to-mass ratio hover.' },
  ],
  metrics: [
    { key: 'e', label: 'Smallest charge found', unit: '×10⁻¹⁹ C', dp: 3 },
    { key: 'err', label: 'Error vs accepted e', unit: '%', dp: 2 },
    { key: 'last', label: 'Last drop charge', unit: 'e', dp: 2 },
    { key: 'Vb', label: 'Last balancing voltage', unit: 'V', dp: 0 },
    { key: 'r', label: 'Last drop radius', unit: 'µm', dp: 2 },
    { key: 'n', label: 'Drops measured', dp: 0 },
  ],
  chart: { key: 'e', label: 'Estimated electron charge' },
  camera: { pos: [0, 1.5, 6], target: [1, 0.2, 0] },
  sky: ['#141c2e', '#070a12'],
  notes: [
    ['Terminal speed', 'Falling freely, a drop reaches speed v = 2r²ρg/(9η) within milliseconds (Stokes’ law). Timing the fall gives its radius, hence its mass.'],
    ['Balance', 'With the field on, the electric force qV/d can balance the weight mg. Then q = mgd/V.'],
    ['Quantised', 'Millikan (1909–1913) found every charge was a whole multiple of about 1.59×10⁻¹⁹ C. Today’s value of e is exactly 1.602176634×10⁻¹⁹ C.'],
  ],
  fine: 'Buoyancy of air and the Cunningham correction for tiny drops are ignored.',
  setup(ctx) {
    const T = ctx.THREE; for (const y of [1.2, -1.2]) { const p = ctx.mesh(new T.CylinderGeometry(1.4, 1.4, 0.08, 48), '#b8c0cf', { metalness: 0.7 }); p.position.y = y; plates.push(p); }
    drops = ctx.points(N, 0.06); hist = ctx.inst(new T.BoxGeometry(0.18, 1, 0.18), 8, '#7cf0c5');
    for (let k = 1; k <= 8; k++) { const l = ctx.label(k + 'e', '#8d97ab', 0.14); l.position.set(2.2 + k * 0.25, -1.45, 0); }
    lbl = ctx.label('', '#ffffff', 0.18); lbl.position.set(0, 1.7, 0);
  },
  rebuild(ctx) { rand = ctx.rng(13); list = [...Array(N)].map(() => ({ x: (rand() - 0.5) * 2, z: (rand() - 0.5) * 2, y: rand() * 2 - 1, r: (0.6 + rand() * 0.8) * 1e-6, n: 1 + Math.floor(-Math.log(rand() || 1e-9) * 1.8) })); st = { meas: [], k: 0, cnt: new Array(8).fill(0), last: null, t: 0 }; },
  update(ctx, dt) {
    const P = ctx.P, d = P.d / 1000, Eunit = 1;
    st.t += dt; const focus = list[st.k % N];
    list.forEach((o, i) => {
      const m = 4 / 3 * Math.PI * o.r ** 3 * RHO, q = o.n * E0, V = P.auto && o === focus ? m * G * d / q : P.V;
      const vt = 2 * o.r ** 2 * RHO * G / (9 * ETA), vf = vt * (q * V / d - m * G) / (m * G); // net speed, + up
      o.y += vf * dt * 4000; if (o.y < -1.1) o.y = 1.1; if (o.y > 1.1) o.y = -1.1;
      ctx.setPoint(drops, i, o.x, o.y, o.z, o === focus ? '#ffd166' : '#9fb4d8');
    });
    if (P.auto && st.t > 0.6) {
      st.t = 0; const o = focus, m = 4 / 3 * Math.PI * o.r ** 3 * RHO, Vb = m * G * d / (o.n * E0) * (1 + P.noise / 100 * rand.normal());
      const q = m * G * d / Vb / E0; st.meas.push(q); st.last = { q, Vb, r: o.r }; const b = Math.round(q); if (b >= 1 && b <= 8) st.cnt[b - 1]++;
      st.k++; o.n = 1 + Math.floor(-Math.log(rand() || 1e-9) * 1.8); o.r = (0.6 + rand() * 0.8) * 1e-6;
    }
    const mx = Math.max(1, ...st.cnt); st.cnt.forEach((c, i) => ctx.setInst(hist, i, 2.45 + i * 0.25, -1.3 + c / mx * 1.2, 0, 1, Math.max(0.01, c / mx * 2.4), 1)); hist.instanceMatrix.needsUpdate = true;
    // estimate e: best divisor in 1.4–1.8 that makes all charges near whole numbers
    let best = 1.602, bs = Infinity; for (let e = 1.40; e <= 1.80; e += 0.001) { let s = 0; for (const q of st.meas) { const x = q * 1.602 / e; s += (x - Math.round(x)) ** 2; } if (s < bs) { bs = s; best = e; } }
    const L = st.last; ctx.setLabel(lbl, L ? `drop ${st.k}: ${L.q.toFixed(2)} e at ${Math.round(L.Vb)} V` : 'Balancing…');
    return { e: st.meas.length ? best : 1.602, err: (best / 1.602 - 1) * 100, last: L ? L.q : 0, Vb: L ? L.Vb : 0, r: L ? L.r * 1e6 : 0, n: st.meas.length };
  },
};
