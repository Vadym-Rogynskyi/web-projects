// Compton scattering: a photon of wavelength λ hits a free electron at rest
// and scatters by angle θ: λ' = λ + (h / m_e c)(1 − cos θ), with Compton
// wavelength h/(m_e c) = 2.426 pm. The electron recoils with the energy lost.
// Momentum is balanced in 3D: the electron leaves on the other side.
const LC = 2.42631e-12, HC = 1.23984e-6; // m, eV·m
let inc, out, elec, path, ring, lbl, rand, st, det;

export default {
  id: 'compton-shift',
  intro: 'An X-ray photon bounces off an electron like a billiard ball. It comes out at an angle with a longer wavelength — less energy — and the electron flies off with the difference. Arthur Compton’s 1923 result showed light carries momentum in particles.',
  params: [
    { key: 'lam', label: 'Incoming wavelength (pm)', min: 2, max: 100, step: 0.1, value: 71.1, dp: 1 },
    { key: 'th', label: 'Detector angle θ', min: 0, max: 180, step: 1, value: 90, unit: '°', dp: 0 },
    { key: 'auto', label: 'Autopilot sweeps the detector (1)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Compton 1923', values: { lam: 71.1, th: 90 }, desc: 'Molybdenum K-alpha X-rays at 71.1 pm, shifted by 2.43 pm at 90°.' },
    { name: 'Gamma rays', values: { lam: 2.4, th: 90 }, desc: 'At 2.4 pm (about 500 keV), the shift doubles the wavelength.' },
    { name: 'Back-scatter', values: { lam: 71.1, th: 180, auto: 0 }, desc: 'Straight back: the largest shift, 4.85 pm.' },
  ],
  metrics: [
    { key: 'shift', label: 'Wavelength shift', unit: 'pm', dp: 3 },
    { key: 'lam2', label: 'Scattered wavelength', unit: 'pm', dp: 2 },
    { key: 'E1', label: 'Photon energy in', unit: 'keV', dp: 2 },
    { key: 'E2', label: 'Photon energy out', unit: 'keV', dp: 2 },
    { key: 'Ke', label: 'Electron recoil energy', unit: 'keV', dp: 3 },
    { key: 'phi', label: 'Electron direction', unit: '°', dp: 1 },
  ],
  chart: { key: 'shift', label: 'Wavelength shift' },
  camera: { pos: [0, 6, 8], target: [0, 0, 0] },
  sky: ['#0f1222', '#05060d'],
  notes: [
    ['The formula', 'Δλ = (h/m_ec)(1 − cos θ). The constant h/m_ec = 2.426 pm is the Compton wavelength of the electron, so the shift does not depend on the incoming wavelength.'],
    ['Why X-rays', 'A 2.4 pm shift is 3% of a 71 pm X-ray, easy to see with a crystal spectrometer, but only 0.0005% of visible light.'],
    ['Particles of light', 'The shift follows from treating the photon as a particle with energy hc/λ and momentum h/λ, conserving both in the collision. Compton won the 1927 Nobel Prize for it.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; inc = ctx.line([], '#7cf0c5'); out = ctx.line([], '#ff8a3d'); path = ctx.line([], '#5ab0ff', ctx.scene, { opacity: 0.8 });
    elec = ctx.ball(0.12, '#5ab0ff', ctx.scene, { emissive: '#1d6fd0' }); const target = ctx.box(0.5, 0.5, 0.1, '#8d97ab'); target.material.transparent = true; target.material.opacity = 0.4;
    ring = ctx.line([...Array(73)].map((_, i) => { const a = i / 72 * Math.PI; return [Math.cos(a) * 3.2, 0, -Math.sin(a) * 3.2]; }), '#3a4258');
    det = ctx.group(); ctx.box(0.4, 0.5, 0.5, '#d84a4a', det); lbl = ctx.label('', '#ffffff', 0.3); lbl.position.set(0, 1.5, 0);
    const src = ctx.box(0.6, 0.4, 0.4, '#6b7280'); src.position.set(-4, 0, 0);
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P, th = (P.auto ? 90 - 85 * Math.cos(ctx.t * 0.35) : P.th) * Math.PI / 180, lam = P.lam * 1e-12, lam2 = lam + LC * (1 - Math.cos(th));
    const E1 = HC / lam, E2 = HC / lam2, p1 = 1 / lam, p2 = 1 / lam2; // momenta in units of h
    const pex = p1 - p2 * Math.cos(th), pey = -p2 * Math.sin(th), phi = Math.atan2(-pey, pex); // electron goes to the other side
    const wave = (x0, z0, x1, z1, l, n) => { const pts = [], L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, k = 2 * Math.PI / (l * 1e12 / 25); for (let i = 0; i <= n; i++) { const s = i / n * L, w = 0.12 * Math.sin(k * s - ctx.t * 6); pts.push([x0 + ux * s - uz * w, 0, z0 + uz * s + ux * w]); } return pts; };
    ctx.setLine(inc, wave(-3.7, 0, 0, 0, lam, 200)); ctx.setLine(out, wave(0, 0, Math.cos(th) * 3, -Math.sin(th) * 3, lam2, 200));
    const er = 1.5 + 0.5 * Math.sin(ctx.t * 2); elec.position.set(Math.cos(phi) * er, 0, Math.sin(phi) * er); ctx.setLine(path, [[0, 0, 0], [Math.cos(phi) * 3, 0, Math.sin(phi) * 3]]);
    det.position.set(Math.cos(th) * 3.4, 0, -Math.sin(th) * 3.4); det.rotation.y = th;
    ctx.setLabel(lbl, `θ = ${(th * 180 / Math.PI).toFixed(0)}° · Δλ = ${((lam2 - lam) * 1e12).toFixed(2)} pm`);
    return { shift: (lam2 - lam) * 1e12, lam2: lam2 * 1e12, E1: E1 / 1000, E2: E2 / 1000, Ke: (E1 - E2) / 1000, phi: phi * 180 / Math.PI };
  },
};
