// House heat loss = UA (T_in − T_out). A heat pump delivers it with
// COP = η_Carnot · T_hot/(T_hot − T_cold) (temperatures in K, η ≈ 0.45,
// condenser ~35 °C for underfloor/large radiators, evaporator 5 K below
// outdoor air). Compared with a gas furnace (95%) and resistance heat (COP 1).
let house, unit, fan, flows = [], lbl, st, snow;

function cop(P, Tout) { const Th = P.flow + 273.15, Tc = Tout - 5 + 273.15; return Math.max(1, Math.min(7, 0.45 * Th / (Th - Tc))); }

export default {
  id: 'heat-pump',
  intro: 'A heat pump warms a house by pulling heat out of cold outdoor air and pumping it inside, like a fridge working in reverse. Each unit of electricity moves two to four units of heat, so it beats a furnace or an electric heater, though less so on the coldest days.',
  params: [
    { key: 'Tout', label: 'Outdoor temperature (°C)', min: -25, max: 15, step: 1, value: 0, dp: 0 },
    { key: 'Tin', label: 'Indoor temperature (°C)', min: 16, max: 24, step: 0.5, value: 20, dp: 1 },
    { key: 'UA', label: 'House heat loss (W per °C)', min: 100, max: 600, step: 10, value: 250, dp: 0 },
    { key: 'flow', label: 'Radiator water temperature (°C)', min: 30, max: 60, step: 1, value: 40, dp: 0 },
    { key: 'kwh', label: 'Electricity price ($/kWh)', min: 0.08, max: 0.4, step: 0.01, value: 0.16, dp: 2 },
    { key: 'gas', label: 'Gas price ($/therm)', min: 0.6, max: 3, step: 0.05, value: 1.4, dp: 2 },
  ],
  scenarios: [
    { name: 'Chilly day', values: { Tout: 0, flow: 40 }, desc: 'At 0 °C the heat pump moves about 3 units of heat per unit of electricity.' },
    { name: 'Deep cold', values: { Tout: -20, flow: 50 }, desc: 'The colder outside, the harder the pump works: COP falls toward 2.' },
    { name: 'Underfloor heat', values: { Tout: 0, flow: 32 }, desc: 'Low-temperature underfloor heating lets the pump run more efficiently.' },
  ],
  metrics: [
    { key: 'heat', label: 'Heat needed', unit: 'kW', dp: 2 },
    { key: 'cop', label: 'Heat pump COP', dp: 2 },
    { key: 'elec', label: 'Electricity used', unit: 'kW', dp: 2 },
    { key: 'hp', label: 'Heat pump cost per day', unit: '$', dp: 2 },
    { key: 'furn', label: 'Gas furnace cost per day', unit: '$', dp: 2 },
    { key: 'res', label: 'Electric heater cost per day', unit: '$', dp: 2 },
  ],
  chart: { key: 'cop', label: 'COP' },
  camera: { pos: [10, 6, 12], target: [0, 2, 0] },
  sky: ['#8fb4d6', '#dbe6ef'],
  fog: false,
  notes: [
    ['Moving heat', 'A compressor squeezes refrigerant so it gets hotter than the indoor water, gives up its heat, expands, gets colder than the outdoor air, and absorbs heat again.'],
    ['COP', 'The ideal (Carnot) limit is T_hot/(T_hot − T_cold) in kelvin. Real machines reach about 40–50% of it. A smaller temperature lift means a higher COP.'],
    ['Costs', 'One therm of gas is 29.3 kWh of heat; a 95% furnace delivers 27.8 kWh from it. Whether the heat pump is cheaper depends on the price ratio of electricity to gas.'],
  ],
  fine: 'Steady-state estimate; defrost cycles and backup heat on very cold days are not included.',
  setup(ctx) {
    const T = ctx.THREE; const g = ctx.mesh(new T.PlaneGeometry(60, 60), '#5c8f4e'); g.rotation.x = -Math.PI / 2; this._g = g;
    house = ctx.group(); ctx.box(6, 3.5, 5, '#e8e2d6', house).position.y = 1.75; const roof = ctx.mesh(new T.ConeGeometry(4.6, 2.2, 4), '#8a4b3a', {}, house); roof.position.y = 4.6; roof.rotation.y = Math.PI / 4;
    const win = ctx.box(1.2, 1, 0.05, '#ffd27a', house); win.position.set(-1.4, 2, 2.52); win.material.emissive = new T.Color('#ffb84a'); const win2 = win.clone(); win2.position.x = 1.4; house.add(win2);
    unit = ctx.box(1.3, 1.1, 0.6, '#c9ced9'); unit.position.set(4.2, 0.55, 1.5); fan = ctx.mesh(new T.CylinderGeometry(0.4, 0.4, 0.05, 6), '#2a3142'); fan.rotation.x = Math.PI / 2; fan.position.set(4.2, 0.6, 1.82);
    for (let i = 0; i < 3; i++) flows.push(ctx.points(30, 0.12));
    snow = ctx.points(200, 0.08); lbl = ctx.label('', '#1b2433', 0.6); lbl.position.set(0, 7.2, 0);
    for (let i = 0; i < 5; i++) { const t = ctx.tree(); t.position.set(-9 + i * 1.5, 0, -6 - (i % 2) * 2); t.scale.setScalar(2); }
  },
  rebuild(ctx) { st = {}; },
  update(ctx) {
    const P = ctx.P, Q = Math.max(0, P.UA * (P.Tin - P.Tout)) / 1000, c = cop(P, P.Tout), E = Q / c;
    fan.rotation.y = ctx.t * 12; this._g.material.color.set(P.Tout < -2 ? '#eef2f7' : '#5c8f4e');
    const cols = ['#5ab0ff', '#ffb000', '#ff5a6e'], paths = [[[8, 1, 3], [4.6, 0.6, 1.8]], [[4.2, 1.1, 1.5], [2.5, 2, 2.6]], [[2.5, 2, 2.6], [0, 2, 0]]];
    flows.forEach((f, k) => { const [a, b] = paths[k], amt = k === 0 ? Q - E : k === 1 ? Q : Q; for (let i = 0; i < 30; i++) { const ph = (ctx.t * 0.5 + i / 30) % 1, on = i < 30 * Math.min(1, amt / 8); ctx.setPoint(f, i, a[0] + (b[0] - a[0]) * ph, a[1] + (b[1] - a[1]) * ph + Math.sin(i) * 0.15, a[2] + (b[2] - a[2]) * ph, on ? cols[k] : '#000000'); } });
    for (let i = 0; i < 200; i++) { const ph = (ctx.t * 0.08 + i / 200) % 1; ctx.setPoint(snow, i, ((i * 37) % 40) - 20, P.Tout < 0 ? 12 - ph * 12 : -5, ((i * 53) % 40) - 20, '#ffffff'); }
    ctx.setLabel(lbl, `${E.toFixed(2)} kW of electricity → ${Q.toFixed(2)} kW of heat`);
    const day = 24, therms = Q * day / (29.3 * 0.95);
    return { heat: Q, cop: c, elec: E, hp: E * day * P.kwh, furn: therms * P.gas, res: Q * day * P.kwh };
  },
};
