// Suspension bridge main cable under a uniform deck load hangs in a
// parabola y = 4f·x(L − x)/L². Horizontal tension H = wL²/(8f); the largest
// tension, at the towers, is √(H² + (wL/2)²). Traffic varies the live load.
const NH = 40, KS = 1 / 60; // 1 m → 1/60 scene units
let cable, hangers, towers = [], deck, cars, lbls = [], rand, traffic = [];

export default {
  id: 'cable-span',
  intro: 'A suspension bridge with traffic flowing across. The main cable is drawn in its true parabola; hanger colour shows how hard each one is working. Shallower sag means much higher cable tension.',
  params: [
    { key: 'L', label: 'Main span (m)', min: 200, max: 2000, step: 10, value: 1000, dp: 0 },
    { key: 'sag', label: 'Sag-to-span ratio', min: 0.06, max: 0.16, step: 0.002, value: 0.1, dp: 3 },
    { key: 'dead', label: 'Deck self-weight (kN/m, both cables)', min: 80, max: 400, step: 5, value: 200, dp: 0 },
    { key: 'live', label: 'Traffic load at rush hour (kN/m)', min: 0, max: 80, step: 1, value: 40, dp: 0 },
    { key: 'fy', label: 'Allowable cable stress (MPa)', min: 500, max: 900, step: 10, value: 700, dp: 0 },
  ],
  scenarios: [
    { name: 'Typical', values: { L: 1000, sag: 0.1 }, desc: 'A 1 km span with the classic sag ratio of about 1/10.' },
    { name: 'Flat & long', values: { L: 1900, sag: 0.08 }, desc: 'A very long span with a flatter cable: tensions soar.' },
    { name: 'Deep sag', values: { L: 600, sag: 0.15 }, desc: 'A deep sag needs taller towers but a lighter cable.' },
  ],
  metrics: [
    { key: 'H', label: 'Horizontal cable tension (per cable)', unit: 'MN', dp: 1 },
    { key: 'T', label: 'Tension at the towers', unit: 'MN', dp: 1 },
    { key: 'area', label: 'Steel area needed (per cable)', unit: 'm²', dp: 3 },
    { key: 'dia', label: 'Equivalent cable diameter', unit: 'm', dp: 2 },
    { key: 'len', label: 'Cable length', unit: 'm', dp: 0 },
    { key: 'w', label: 'Load now (both cables)', unit: 'kN/m', dp: 0 },
  ],
  chart: { key: 'T', label: 'Tension at the towers as traffic changes' },
  camera: { pos: [0, 10, 30], target: [0, 4, 0] },
  notes: [
    ['Parabola', 'A cable carrying a load spread evenly along the deck takes the shape of a parabola, y = 4f·x(L − x)/L², where f is the sag.'],
    ['Tension', 'Horizontal tension H = wL²/(8f) is the same everywhere. At the towers the cable also carries half the deck weight vertically, so T = √(H² + (wL/2)²).'],
    ['Sizing', 'Steel area = tension ÷ allowable stress. Two cables share the deck. Halving the sag doubles H, so engineers balance cable size against tower height.'],
  ],
  fine: 'Statics of the main cable only; real design adds wind, temperature and dynamic checks.',
  setup(ctx) {
    const { THREE } = ctx;
    cable = [ctx.line([], '#ff8fb1'), ctx.line([], '#ff8fb1')];
    hangers = ctx.inst(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), NH * 2, '#ffffff');
    for (let i = 0; i < 4; i++) towers.push(ctx.box(0.6, 1, 0.6, '#c9ced9'));
    deck = ctx.box(1, 0.3, 2.4, '#3a4864');
    cars = ctx.instProps(ctx.carGeometry('#ffffff'), 60);
    lbls = [ctx.label('', '#ffffff', 0.6), ctx.label('', '#ff8fb1', 0.5)];
    const water = ctx.mesh(new THREE.PlaneGeometry(80, 40), '#10263d'); water.rotation.x = -Math.PI / 2; water.position.y = -2;
    rand = ctx.rng(61); traffic = Array.from({ length: 60 }, () => ({ x: rand(), lane: rand() < 0.5 ? -0.5 : 0.5, v: 0.03 + rand() * 0.02 }));
  },
  rebuild() {},
  update(ctx, dt) {
    const P = ctx.P, rush = 0.5 + 0.5 * Math.sin(ctx.t * 0.25), live = P.live * rush, w = P.dead + live;
    const L = P.L, f = P.sag * L, H = w / 2 * L * L / (8 * f) / 1000, V = w / 2 * L / 2 / 1000, T = Math.hypot(H, V);
    const span = L * KS, sagS = f * KS, deckY = 1.2, topY = deckY + sagS + 0.6;
    const y = x => topY - 4 * sagS * (x / span + 0.5) * (0.5 - x / span);
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 80; i++) { const x = (i / 80 - 0.5) * span; pts.push([x, y(x), s * 1.1]); } pts.unshift([-span / 2 - span * 0.25, deckY, s * 1.1]); pts.push([span / 2 + span * 0.25, deckY, s * 1.1]); ctx.setLine(cable[s < 0 ? 0 : 1], pts); }
    for (let i = 0; i < NH; i++) for (const [k, s] of [[0, -1], [1, 1]]) {
      const x = ((i + 0.5) / NH - 0.5) * span, h = y(x) - deckY, near = traffic.filter(c => Math.abs((c.x - 0.5) * span * 1.5 - x) < span / NH).length;
      ctx.setInst(hangers, i * 2 + k, x, deckY + h / 2, s * 1.1, 1, h, 1, ctx.ramp(0.35 + near * 0.15 + rush * 0.2));
    }
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz], i) => { towers[i].scale.set(1, topY + 2, 1); towers[i].position.set(sx * span / 2, (topY + 2) / 2 - 2, sz * 1.1); });
    deck.scale.set(span * 1.5, 1, 1); deck.position.y = deckY - 0.15;
    const ncar = Math.round(20 + 40 * rush);
    traffic.forEach((c, i) => { c.x = (c.x + c.v * dt * (c.lane > 0 ? 1 : -1) + 1) % 1; if (i < ncar) ctx.setInst(cars, i, (c.x - 0.5) * span * 1.5, deckY, c.lane, 0.12, 0.12, 0.12, ['#ffd166', '#ff8fb1', '#8fb4ff', '#e9edf5'][i % 4], c.lane > 0 ? null : new ctx.THREE.Quaternion().setFromAxisAngle(new ctx.THREE.Vector3(0, 1, 0), Math.PI)); else ctx.setInst(cars, i, 0, -9, 0, 0, 0, 0); });
    ctx.setLabel(lbls[0], `Tower tension ${T.toFixed(0)} MN per cable`); lbls[0].position.set(0, topY + 2.5, 0);
    ctx.setLabel(lbls[1], `sag ${f.toFixed(0)} m`); lbls[1].position.set(0, deckY + 0.9, 2.2);
    const area = T * 1e6 / (P.fy * 1e6);
    return { H, T, area, dia: Math.sqrt(4 * area / Math.PI), len: L * (1 + 8 / 3 * P.sag * P.sag), w };
  },
};
