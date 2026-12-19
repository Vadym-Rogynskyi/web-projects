// Air pressure from the International Standard Atmosphere (troposphere):
// p = 101325 (1 − 2.25577e-5 h)^5.25588. Water boils where its vapour
// pressure equals p; vapour pressure from the Antoine equation
// log10(p_mmHg) = 8.07131 − 1730.63 / (233.426 + T), valid 1–100 °C.
let mtn, pot, water, bubbles, lbl, climber, st;
const PLACES = [[0, 'Sea level'], [1609, 'Denver'], [2240, 'Mexico City'], [3640, 'La Paz'], [4810, 'Mont Blanc'], [8849, 'Everest']];

function pAt(h) { return 101325 * Math.pow(1 - 2.25577e-5 * h, 5.25588); }
function boil(p) { const mm = p / 133.322; return 1730.63 / (8.07131 - Math.log10(mm)) - 233.426; }

export default {
  id: 'boiling-altitude',
  intro: 'Climb a mountain and water boils at a lower temperature, because there is less air pressing on it. At the top of Everest a pot boils at about 70 °C — too cool to cook pasta properly. A pressure cooker pushes the boiling point back up.',
  params: [
    { key: 'h', label: 'Altitude (m)', min: 0, max: 8849, step: 1, value: 0, dp: 0 },
    { key: 'cooker', label: 'Pressure cooker extra pressure (kPa)', min: 0, max: 100, step: 1, value: 0, dp: 0 },
    { key: 'auto', label: 'Autopilot climbs the mountain (1) or not (0)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'The climb', values: { auto: 1, cooker: 0 }, desc: 'The climber walks from sea level to the top of Everest.' },
    { name: 'Denver kitchen', values: { auto: 0, h: 1609, cooker: 0 }, desc: 'The Mile High City: water boils near 95 °C, so recipes need longer.' },
    { name: 'Cooker on Everest', values: { auto: 0, h: 8849, cooker: 100 }, desc: 'A standard 100 kPa pressure cooker brings it back above 100 °C.' },
  ],
  metrics: [
    { key: 'p', label: 'Air pressure', unit: 'kPa', dp: 1 },
    { key: 'pct', label: 'Of sea-level pressure', unit: '%', dp: 0 },
    { key: 'Tb', label: 'Boiling point', unit: '°C', dp: 1 },
    { key: 'TbF', label: 'Boiling point', unit: '°F', dp: 0 },
    { key: 'cook', label: 'Pasta cooking time vs sea level', unit: '×', dp: 2 },
    { key: 'where', label: 'Nearest landmark' },
  ],
  chart: { key: 'Tb', label: 'Boiling point' },
  camera: { pos: [0, 6, 22], target: [0, 4, 0] },
  sky: ['#4f86c6', '#cfe2f3'],
  fog: false,
  notes: [
    ['Boiling', 'Water boils when its vapour pressure reaches the pressure of the air above it. Lower air pressure means boiling starts at a lower temperature.'],
    ['Air thins out', 'Pressure falls by about 12% per kilometre near the ground. At Everest’s summit it is about a third of sea level.'],
    ['Cooking', 'Cooking chemistry slows by roughly half for every 10 °C drop, so food at altitude needs much longer, or a pressure cooker.'],
  ],
  fine: 'Standard-atmosphere pressures; real pressure varies with weather by a few per cent.',
  setup(ctx) {
    const T = ctx.THREE; mtn = ctx.mesh(new T.ConeGeometry(9, 8.849, 6, 1), '#7a7466', { flatShading: true }); mtn.position.y = 4.4245;
    const snow = ctx.mesh(new T.ConeGeometry(2.6, 2.6, 6, 1), '#f2f4f8', { flatShading: true }); snow.position.y = 8.849 - 1.3 + 0.02;
    const g = ctx.mesh(new T.PlaneGeometry(60, 30), '#5c8f4e'); g.rotation.x = -Math.PI / 2; g.position.z = -3;
    for (let i = 0; i < 12; i++) { const t = ctx.tree(); t.position.set(-14 + i * 2.6, 0, 6 + (i % 2)); }
    climber = ctx.person('#ff5a6e'); climber.scale.setScalar(0.9);
    pot = ctx.group(); ctx.mesh(new T.CylinderGeometry(0.5, 0.45, 0.5, 24, 1, true), '#8d97ab', { metalness: 0.7, side: T.DoubleSide }, pot);
    water = ctx.mesh(new T.CylinderGeometry(0.47, 0.47, 0.02, 24), '#5ab0ff', {}, pot); water.position.y = 0.15; bubbles = ctx.points(40, 0.06, pot);
    lbl = ctx.label('', '#1b2433', 0.8);
    PLACES.forEach(([h, n]) => { const l = ctx.label(n + ' · ' + boil(pAt(h)).toFixed(0) + ' °C', '#1b2433', 0.42); l.position.set(10.5, h / 1000, 0); });
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P, h = P.auto ? 8849 * (0.5 - 0.5 * Math.cos(ctx.t * 0.25)) : P.h, p = pAt(h), pc = p + P.cooker * 1000, Tb = boil(pc);
    const frac = h / 8849, r = 9 * (1 - frac); climber.position.set(Math.sin(0.4) * r, h / 1000, Math.cos(0.4) * r); pot.position.set(Math.sin(0.4) * r + 0.9, h / 1000, Math.cos(0.4) * r);
    for (let i = 0; i < 40; i++) { const ph = (ctx.t * 0.8 + i / 40) % 1; ctx.setPoint(bubbles, i, Math.cos(i * 2.4) * 0.35 * (i / 40), 0.15 + ph * 0.5, Math.sin(i * 2.4) * 0.35 * (i / 40), '#e9f4ff'); }
    ctx.setLabel(lbl, `${Math.round(h)} m · boils at ${Tb.toFixed(1)} °C`); lbl.position.set(climber.position.x, h / 1000 + 2.2, climber.position.z);
    const where = PLACES.reduce((a, b) => Math.abs(b[0] - h) < Math.abs(a[0] - h) ? b : a)[1];
    return { p: pc / 1000, pct: p / 101325 * 100, Tb, TbF: Tb * 9 / 5 + 32, cook: Math.pow(2, (100 - Tb) / 10), where };
  },
};
