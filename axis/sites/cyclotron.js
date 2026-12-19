// Cyclotron: in field B a particle of charge q, mass m circles at the
// cyclotron frequency f = qB/(2πm), independent of speed (non-relativistic),
// radius r = mv/(qB). Each gap crossing adds qV of energy. Shown for protons
// or deuterons; the orbit is drawn to scale inside the dees.
const QE = 1.602e-19, MP = 1.6726e-27;
let path, part, dees = [], lbl, st, gapField;

export default {
  id: 'cyclotron',
  intro: 'A proton spirals outward between two hollow D-shaped electrodes. A magnetic field bends it into circles; every time it crosses the gap, an alternating voltage kicks it faster. Because the circling rate does not depend on speed, one fixed frequency keeps the kicks in step.',
  params: [
    { key: 'B', label: 'Magnetic field B (tesla)', min: 0.5, max: 2.5, step: 0.01, value: 1.5, dp: 2 },
    { key: 'V', label: 'Gap voltage (kV)', min: 5, max: 100, step: 1, value: 50, dp: 0 },
    { key: 'R', label: 'Dee radius (m)', min: 0.2, max: 1.0, step: 0.01, value: 0.5, dp: 2 },
    { key: 'A', label: 'Particle: proton (1) or deuteron (2)', min: 1, max: 2, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Teaching cyclotron', values: { B: 1.5, V: 50, R: 0.5, A: 1 }, desc: 'A 1 m machine with 1.5 T: protons leave at about 27 MeV.' },
    { name: 'Lawrence 1932', values: { B: 1.3, V: 4, R: 0.14, A: 1 }, desc: 'Lawrence and Livingston’s 11-inch cyclotron reached about 1.2 MeV.' },
    { name: 'Deuterons', values: { B: 1.5, V: 50, R: 0.5, A: 2 }, desc: 'Twice the mass: half the frequency, about half the exit energy.' },
  ],
  metrics: [
    { key: 'f', label: 'Cyclotron frequency', unit: 'MHz', dp: 2 },
    { key: 'E', label: 'Exit energy', unit: 'MeV', dp: 2 },
    { key: 'turns', label: 'Turns to exit', dp: 0 },
    { key: 'v', label: 'Exit speed', unit: '% of c', dp: 1 },
    { key: 'Enow', label: 'Energy now', unit: 'MeV', dp: 3 },
    { key: 'gamma', label: 'Relativistic mass gain at exit', unit: '%', dp: 2 },
  ],
  chart: { key: 'Enow', label: 'Particle energy' },
  camera: { pos: [0, 6.5, 5], target: [0, 0, 0.3] },
  sky: ['#141c30', '#070b14'],
  notes: [
    ['Frequency', 'The magnetic force qvB supplies the centripetal force mv²/r, so r = mv/(qB) and one turn takes 2πm/(qB) whatever the speed. Protons in 1.5 T circle at about 22.9 MHz.'],
    ['Energy', 'At the edge of the dees r = R, so the exit energy is (qBR)²/(2m) — set by the magnet and size, not the voltage. A higher voltage only means fewer turns.'],
    ['Limits', 'At a few per cent of light speed, the particle’s mass grows and it falls out of step. Larger machines vary the frequency (synchrocyclotrons) or the field.'],
  ],
  setup(ctx) {
    const T = ctx.THREE;
    for (const s of [0, 1]) { const d = ctx.mesh(new T.CylinderGeometry(3, 3, 0.4, 48, 1, false, s * Math.PI + Math.PI / 2, Math.PI), '#7a8aa8', { metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.18 }); d.position.x = s ? 0.15 : -0.15; dees.push(d); }
    const mag = ctx.mesh(new T.CylinderGeometry(3.4, 3.4, 0.3, 48), '#304a7a', { metalness: 0.4 }); mag.position.y = -0.6;
    const mag2 = ctx.mesh(new T.CylinderGeometry(3.4, 3.4, 0.3, 48), '#304a7a', { metalness: 0.4, transparent: true, opacity: 0.15 }); mag2.position.y = 0.6;
    path = ctx.line([], '#ffd166'); part = ctx.ball(0.07, '#ff5a6e', ctx.scene, { emissive: '#ff5a6e' }); gapField = ctx.line([], '#7cf0c5', ctx.scene, { segments: true });
    lbl = ctx.label('', '#ffffff', 0.4); lbl.position.set(0, 1.6, 0);
  },
  rebuild(ctx) {
    const P = ctx.P, m = P.A * MP, w = QE * P.B / m, Emax = (QE * P.B * P.R) ** 2 / (2 * m), dE = QE * P.V * 1000, turns = Math.ceil(Emax / (2 * dE));
    st = { m, w, Emax, dE, turns, k: 0, ph: 0 };
  },
  update(ctx, dt) {
    const P = ctx.P, S = 3 / P.R; // scene units per metre
    const showTurns = Math.min(st.turns, 40), kicks = showTurns * 2; st.ph += dt * 1.6; const total = kicks + 3; if (st.ph > total) st.ph = 0;
    const n = Math.floor(st.ph), frac = st.ph - n, pts = [];
    const eAt = j => Math.min(st.Emax, (j + 1) * st.dE * st.turns * 2 / kicks); // scale energy steps so the drawn spiral reaches the edge
    for (let j = 0; j <= Math.min(n, kicks); j++) { const E = eAt(j), r = Math.sqrt(2 * st.m * E) / (QE * P.B) * S, upto = j === n ? frac : 1; for (let a = 0; a <= upto * Math.PI + 1e-6; a += Math.PI / 24) { const ang = j * Math.PI + a; pts.push([Math.sin(ang) * r + (j % 2 ? -0.15 : 0.15), 0.02, Math.cos(ang) * r]); } }
    ctx.setLine(path, pts); const last = pts.at(-1) || [0, 0, 0]; part.position.set(...last);
    const sgn = n % 2 ? 1 : -1; ctx.setLine(gapField, [-2, -1, 0, 1, 2].flatMap(z => [[-0.12 * sgn, 0.05, z], [0.12 * sgn, 0.05, z]]));
    const Enow = eAt(Math.min(n, kicks)) / QE / 1e6, Ee = st.Emax / QE / 1e6, mc2 = st.m * 9e16 / QE / 1e6, gam = 1 + Ee / mc2;
    ctx.setLabel(lbl, n >= kicks ? 'Extracted · ' + Ee.toFixed(1) + ' MeV' : Enow.toFixed(2) + ' MeV');
    return { f: st.w / (2 * Math.PI) / 1e6, E: Ee, turns: st.turns, v: Math.sqrt(1 - 1 / gam ** 2) * 100, Enow, gamma: (gam - 1) * 100 };
  },
};
