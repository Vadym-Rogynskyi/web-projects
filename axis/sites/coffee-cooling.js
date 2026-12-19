// Newton's law of cooling, dT/dt = −k (T − T_room). Milk (5 °C) mixed in
// changes the temperature by mixing: T = (m_c T_c + m_m T_m)/(m_c + m_m)
// (equal specific heats assumed). Mug A gets milk now, mug B at drink time.
// Because a hotter cup loses heat faster, milk-first ends warmer.
let mugs = [], liquid = [], steam = [], lbls = [], st;

function temps(P, t) {
  const k = P.k / 60; // per s
  const mix = T => (P.coffee * T + P.milk * 5) / (P.coffee + P.milk);
  const A0 = mix(P.T0), A = P.room + (A0 - P.room) * Math.exp(-k * P.mix * t / P.wait); // larger mass → slower; scaled by mass ratio
  const B0 = P.room + (P.T0 - P.room) * Math.exp(-k * t);
  return { A, B: t >= P.wait * 60 ? mix(P.room + (P.T0 - P.room) * Math.exp(-k * P.wait * 60)) : B0 };
}

export default {
  id: 'coffee-cooling',
  intro: 'Two identical mugs of coffee. Milk goes into the left one right away and into the right one just before drinking. Which is warmer when you take a sip? Newton’s law of cooling says the hotter cup loses heat faster, so adding milk early wins.',
  params: [
    { key: 'T0', label: 'Fresh coffee temperature (°C)', min: 70, max: 95, step: 1, value: 85, dp: 0 },
    { key: 'room', label: 'Room temperature (°C)', min: 0, max: 35, step: 1, value: 21, dp: 0 },
    { key: 'k', label: 'Cooling constant k (per minute)', min: 0.01, max: 0.1, step: 0.001, value: 0.04, dp: 3 },
    { key: 'wait', label: 'Minutes until you drink', min: 1, max: 30, step: 0.5, value: 10, dp: 1 },
    { key: 'coffee', label: 'Coffee (ml)', min: 150, max: 400, step: 10, value: 250, dp: 0 },
    { key: 'milk', label: 'Cold milk (ml)', min: 0, max: 120, step: 5, value: 50, dp: 0 },
  ],
  scenarios: [
    { name: 'Morning mug', values: { T0: 85, room: 21, k: 0.04, wait: 10, milk: 50 }, desc: 'Milk first is about 3 °C warmer after ten minutes.' },
    { name: 'Long meeting', values: { T0: 85, room: 21, k: 0.04, wait: 25, milk: 50 }, desc: 'The longer you wait, the more milk-first leads.' },
    { name: 'Cold office', values: { T0: 85, room: 12, k: 0.06, wait: 10, milk: 60 }, desc: 'A cold room and a thin mug cool both cups fast.' },
  ],
  metrics: [
    { key: 'A', label: 'Milk first, at the sip', unit: '°C', dp: 1 },
    { key: 'B', label: 'Milk last, at the sip', unit: '°C', dp: 1 },
    { key: 'diff', label: 'Milk-first advantage', unit: '°C', dp: 2 },
    { key: 'half', label: 'Time to cool halfway to room', unit: 'min', dp: 1 },
    { key: 'Anow', label: 'Left mug now', unit: '°C', dp: 1 },
    { key: 'Bnow', label: 'Right mug now', unit: '°C', dp: 1 },
  ],
  chart: { key: 'Anow', label: 'Left mug temperature' },
  camera: { pos: [0, 1.6, 3.2], target: [0, 0.4, 0] },
  sky: ['#2a2018', '#120c08'],
  notes: [
    ['Newton’s law', 'Heat leaves at a rate roughly proportional to the temperature difference with the room. So the cup’s excess temperature decays exponentially, halving every ln2/k minutes.'],
    ['Why milk first wins', 'Cold milk drops the temperature at once, and a cooler cup loses heat more slowly afterward. The milk-last cup spends the waiting time hotter, losing more heat.'],
    ['Mass', 'Adding milk also adds mass, which slows cooling a little more. The model treats milk and coffee as having the same heat capacity.'],
  ],
  fine: 'A simple exponential model; evaporation from the surface makes real coffee cool faster at first.',
  setup(ctx) {
    const T = ctx.THREE; const table = ctx.box(4, 0.08, 2, '#6b4a2e'); table.position.y = -0.04;
    [-0.8, 0.8].forEach((x, i) => {
      const m = ctx.mesh(new T.CylinderGeometry(0.42, 0.38, 0.9, 32, 1, true), '#f4f1ea', { side: T.DoubleSide }); m.position.set(x, 0.45, 0);
      const h = ctx.mesh(new T.TorusGeometry(0.2, 0.05, 8, 20, Math.PI), '#f4f1ea'); h.position.set(x + 0.42, 0.45, 0); h.rotation.z = -Math.PI / 2;
      const b = ctx.mesh(new T.CylinderGeometry(0.38, 0.38, 0.04, 32), '#f4f1ea'); b.position.set(x, 0.02, 0);
      const l = ctx.mesh(new T.CylinderGeometry(0.4, 0.4, 0.02, 32), '#4a2a14'); l.position.set(x, 0.78, 0); liquid.push(l);
      const s = ctx.points(30, 0.05); steam.push(s); const lb = ctx.label('', '#ffffff', 0.18); lb.position.set(x, 1.5, 0); lbls.push(lb);
      const t = ctx.label(i ? 'Milk last' : 'Milk first', '#c9b8a6', 0.14); t.position.set(x, -0.2, 0.6);
    });
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P, T = P.wait * 60, sec = (ctx.t * 40) % (T + 120), k = P.k / 60, mass = (P.coffee + P.milk) / P.coffee;
    const mix = x => (P.coffee * x + P.milk * 5) / (P.coffee + P.milk);
    const A = s => P.room + (mix(P.T0) - P.room) * Math.exp(-k / mass * s);
    const B = s => s < T ? P.room + (P.T0 - P.room) * Math.exp(-k * s) : P.room + (mix(P.room + (P.T0 - P.room) * Math.exp(-k * T)) - P.room) * Math.exp(-k / mass * (s - T));
    const a = A(sec), b = B(sec), now = [a, b];
    liquid.forEach((l, i) => { const milky = i === 0 || sec >= T; l.material.color.set(milky ? '#a06a3e' : '#4a2a14'); ctx.setLabel(lbls[i], now[i].toFixed(1) + ' °C'); });
    steam.forEach((s, i) => { const hot = Math.max(0, (now[i] - 40) / 50); for (let j = 0; j < 30; j++) { const ph = (ctx.t * 0.4 + j / 30) % 1; ctx.setPoint(s, j, (i ? 0.8 : -0.8) + Math.sin(j * 7 + ctx.t) * 0.15, 0.85 + ph * 0.8, Math.cos(j * 3) * 0.15, ph < hot ? '#d8dde6' : '#1a1410'); } });
    return { A: A(T), B: B(T), diff: A(T) - B(T), half: Math.log(2) / P.k, Anow: a, Bnow: b };
  },
};
