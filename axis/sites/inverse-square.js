// A point source of power P spreads its output over spheres of area 4πr², so
// intensity I = P / (4π r²). A 1 m² square at distance r catches I watts; the
// same light at 2r is spread over a square 2r wide, a quarter as bright.
// Optional absorption e^(−αr) (fog) is shown as a second curve.
let src, rays, panels = [], lbls = [], bars, st;

export default {
  id: 'inverse-square',
  intro: 'Light leaving a small bulb spreads out in every direction. The same bundle of rays that covers one square at 1 m covers four squares at 2 m and nine at 3 m, so each square gets a quarter, then a ninth, of the light.',
  params: [
    { key: 'P', label: 'Source power (W of light)', min: 1, max: 200, step: 1, value: 100, dp: 0 },
    { key: 'r', label: 'Your distance (m)', min: 0.5, max: 10, step: 0.05, value: 2, dp: 2 },
    { key: 'fog', label: 'Fog absorption (per metre)', min: 0, max: 0.5, step: 0.01, value: 0, dp: 2 },
  ],
  scenarios: [
    { name: 'Double the distance', values: { r: 2, fog: 0 }, desc: 'At 2 m the light is a quarter of what it is at 1 m.' },
    { name: 'Across the room', values: { r: 5, fog: 0 }, desc: 'At 5 m, 1/25 of the 1 m value.' },
    { name: 'Foggy night', values: { r: 5, fog: 0.3 }, desc: 'Fog absorbs on top of the spreading: the light falls much faster.' },
  ],
  metrics: [
    { key: 'I', label: 'Intensity at your distance', unit: 'W/m²', dp: 3 },
    { key: 'I1', label: 'Intensity at 1 m', unit: 'W/m²', dp: 2 },
    { key: 'ratio', label: 'Fraction of the 1 m value', unit: '%', dp: 2 },
    { key: 'db', label: 'Drop from 1 m', unit: 'dB', dp: 1 },
    { key: 'area', label: 'Sphere area at your distance', unit: 'm²', dp: 1 },
    { key: 'sun', label: 'Sunlight ratio (Earth vs Mars)', unit: '×', dp: 2 },
  ],
  chart: { key: 'I', label: 'Intensity' },
  camera: { pos: [-6, 5, 8], target: [2.5, 0, 0] },
  sky: ['#0c1120', '#05070d'],
  notes: [
    ['Geometry', 'Nothing is lost in empty space; the energy is just spread over a sphere whose area grows as r². That is why I ∝ 1/r².'],
    ['Everywhere', 'The same law governs gravity, electric force, sound from a small source and radiation dose: doubling the distance cuts it to a quarter.'],
    ['Planets', 'Mars is about 1.52 times farther from the Sun than Earth, so it gets 1/1.52² ≈ 43% of the sunlight.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; src = ctx.ball(0.15, '#ffd166', ctx.scene, { emissive: '#ffd166' });
    rays = ctx.line([], '#ffd166', ctx.scene, { segments: true, opacity: 0.35 });
    for (let k = 1; k <= 3; k++) { const g = ctx.group(); for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const m = ctx.mesh(new T.PlaneGeometry(0.98, 0.98), '#ffd166', { side: T.DoubleSide, transparent: true, opacity: 0.6, emissive: '#ffb000' }, g); m.position.set(0, (i - (k - 1) / 2), (j - (k - 1) / 2)); m.rotation.y = Math.PI / 2; } g.position.x = k * 1.5; panels.push(g); const l = ctx.label('', '#e9edf5', 0.35); l.position.set(k * 1.5, k / 2 + 0.6, 0); lbls.push(l); }
    this._you = ctx.person('#5ab0ff'); this._youL = ctx.label('', '#5ab0ff', 0.35);
    bars = ctx.line([], '#7cf0c5'); this._fogC = ctx.line([], '#ff8a3d');
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P, I = r => P.P / (4 * Math.PI * r * r) * Math.exp(-P.fog * r), I1 = I(1);
    const seg = []; for (const [y, z] of [[-0.5, -0.5], [-0.5, 0.5], [0.5, -0.5], [0.5, 0.5]]) seg.push([0, 0, 0], [4.5, y * 3, z * 3]); ctx.setLine(rays, seg);
    panels.forEach((g, k) => { const b = I(k + 1) / I1; g.children.forEach(m => { m.material.opacity = 0.15 + 0.75 * b; }); ctx.setLabel(lbls[k], `${k + 1} m: ${k ? '1/' + (k + 1) ** 2 : 'all'} each`); });
    this._you.position.set(P.r * 1.5, -1.6, 2.2); this._youL.position.set(P.r * 1.5, 0.6, 2.2); ctx.setLabel(this._youL, I(P.r).toFixed(2) + ' W/m²');
    const curve = [], fc = []; for (let r = 0.5; r <= 10; r += 0.1) { curve.push([r * 1.5, -1.6 + Math.min(3, P.P / (4 * Math.PI * r * r) / I1 * 1.2), -2.5]); fc.push([r * 1.5, -1.6 + Math.min(3, I(r) / I1 * 1.2), -2.5]); }
    ctx.setLine(bars, curve); ctx.setLine(this._fogC, P.fog > 0 ? fc : []);
    return { I: I(P.r), I1, ratio: I(P.r) / I1 * 100, db: 10 * Math.log10(I1 / I(P.r)), area: 4 * Math.PI * P.r ** 2, sun: 1.524 ** 2 };
  },
};
