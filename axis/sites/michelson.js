// Michelson interferometer: a beam splitter sends light down two arms; the
// mirrors return it and the beams recombine. Path difference Δ = 2 (L1 − L2).
// Intensity on axis I = I0 cos²(π Δ / λ). With a slight mirror tilt, circular
// fringes appear; moving one mirror by λ/2 passes one fringe.
let bs, m1, m2, laser, screen, tex, ctx2, beams, lbl, st;

export default {
  id: 'michelson',
  intro: 'A laser beam is split in two, sent down two arms, reflected and recombined. When the two paths differ by a whole number of wavelengths the light adds up; by half a wavelength more, it cancels. Moving one mirror a few hundred nanometres sweeps the fringes across the screen.',
  params: [
    { key: 'lam', label: 'Laser wavelength (nm)', min: 400, max: 700, step: 1, value: 633, dp: 0 },
    { key: 'speed', label: 'Mirror drive speed (nm/s)', min: 0, max: 1000, step: 5, value: 300, dp: 0 },
    { key: 'tilt', label: 'Mirror tilt (fringe density)', min: 0, max: 1, step: 0.01, value: 0.35, dp: 2 },
    { key: 'L', label: 'Arm length (cm)', min: 5, max: 50, step: 0.5, value: 20, dp: 1 },
  ],
  scenarios: [
    { name: 'Red HeNe', values: { lam: 633, speed: 300 }, desc: 'A helium–neon laser: one fringe passes for every 316.5 nm the mirror moves.' },
    { name: 'Green laser', values: { lam: 532, speed: 300 }, desc: 'Shorter wavelength, more fringes per micrometre.' },
    { name: 'Hold still', values: { speed: 0, tilt: 0.6 }, desc: 'A frozen fringe pattern: any vibration or warmth would make it drift.' },
  ],
  metrics: [
    { key: 'disp', label: 'Mirror moved', unit: 'nm', dp: 0 },
    { key: 'fr', label: 'Fringes counted', dp: 1 },
    { key: 'I', label: 'Brightness at centre', unit: '%', dp: 0 },
    { key: 'half', label: 'Mirror move per fringe', unit: 'nm', dp: 1 },
    { key: 'rate', label: 'Fringes per second', dp: 2 },
    { key: 'ligo', label: 'LIGO measures length changes down to', unit: 'm', dp: 0 },
  ],
  chart: { key: 'I', label: 'Centre brightness' },
  camera: { pos: [3, 4, 5], target: [0, 0, 0] },
  sky: ['#0d1120', '#04060c'],
  notes: [
    ['Interference', 'Light reflects back along each arm, so moving a mirror by d changes that path by 2d. A full fringe (bright → dark → bright) is a path change of one wavelength: d = λ/2.'],
    ['History', 'Michelson and Morley used it in 1887 to look for the “ether wind” and found none, a key step toward relativity.'],
    ['Today', 'LIGO’s 4 km arms detect gravitational waves by sensing arm-length changes around 10⁻¹⁹ m, smaller than a proton by a factor of 10,000.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; const table = ctx.box(6, 0.1, 6, '#2a3142'); table.position.y = -0.3;
    bs = ctx.mesh(new T.BoxGeometry(0.5, 0.5, 0.04), '#9fd0ff', { transparent: true, opacity: 0.5 }); bs.rotation.y = Math.PI / 4;
    m1 = ctx.box(0.05, 0.5, 0.5, '#c9ced9'); m2 = ctx.box(0.5, 0.5, 0.05, '#c9ced9'); laser = ctx.box(0.8, 0.25, 0.25, '#d84a4a'); laser.position.set(-2.6, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = 128; ctx2 = c.getContext('2d'); tex = new T.CanvasTexture(c);
    screen = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: tex })); screen.position.set(0, 0, 2.6); ctx.scene.add(screen);
    beams = ctx.line([], '#ff3b3b', ctx.scene, { segments: true, opacity: 0.8 }); lbl = ctx.label('', '#ffffff', 0.22); lbl.position.set(0, 1.2, 0);
  },
  rebuild(ctx) { const P = ctx.P, s = P.L / 10; m1.position.set(s, 0, 0); m2.position.set(0, 0, -s); st = { s }; },
  update(ctx) {
    const P = ctx.P, d = (ctx.t * P.speed) % 5000, lam = P.lam, delta = 2 * d, s = st.s;
    const col = lam < 490 ? [80, 120, 255] : lam < 570 ? [60, 255, 90] : lam < 600 ? [255, 210, 40] : [255, 50, 40];
    const img = ctx2.createImageData(128, 128), k = 0.004 + P.tilt * 0.03;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const r2 = (x - 64) ** 2 + (y - 64) ** 2, ph = Math.PI * (delta / lam) + r2 * k, I = Math.cos(ph) ** 2, i = (y * 128 + x) * 4; img.data[i] = col[0] * I; img.data[i + 1] = col[1] * I; img.data[i + 2] = col[2] * I; img.data[i + 3] = 255; }
    ctx2.putImageData(img, 0, 0); tex.needsUpdate = true;
    m1.position.x = s + d / 5000 * 0.25; // exaggerated
    ctx.setLine(beams, [[-2.2, 0, 0], [0, 0, 0], [0, 0, 0], [m1.position.x, 0, 0], [0, 0.02, 0], [0, 0.02, -s], [0, -0.02, 0], [0, -0.02, 2.6]]);
    const Ic = Math.cos(Math.PI * delta / lam) ** 2; ctx.setLabel(lbl, `mirror +${Math.round(d)} nm · ${(delta / lam).toFixed(1)} fringes`);
    return { disp: d, fr: delta / lam, I: Ic * 100, half: lam / 2, rate: 2 * P.speed / lam, ligo: '1e-19' };
  },
};
