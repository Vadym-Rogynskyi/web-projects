// EV energy per km at steady speed: rolling (Crr m g) + aero (½ ρ CdA v²)
// divided by drivetrain efficiency, plus auxiliary (heating/AC) power ÷ v.
// Cold also cuts usable battery capacity. Defaults resemble a mid-size
// electric sedan (1,850 kg, CdA 0.53 m², 75 kWh).
const G = 9.81, CRR = 0.009, ETA = 0.88;
let car, road, lbl, trees = [], gauge, st;

function whPerKm(P, v, T) {
  const rho = 1.225 * 288 / (273 + T), Frr = CRR * P.m * G, Faero = 0.5 * rho * P.cda * v * v;
  const hvac = Math.abs(T - 21) * (T < 21 ? 0.16 : 0.08) * (P.hp ? 1 : 2.5) + 0.25; // kW: heat pump halves heater energy
  return ((Frr + Faero) / ETA / 3.6 + hvac * 1000 / (v * 3.6)) ; // Wh per km
}

export default {
  id: 'ev-range',
  intro: 'How far an electric car goes depends mostly on speed and weather. Air drag grows with the square of speed, and in winter the cabin heater and a cold battery take a big share. The car drives the curve of range against speed.',
  params: [
    { key: 'kmh', label: 'Cruising speed (km/h)', min: 30, max: 160, step: 1, value: 110, dp: 0 },
    { key: 'T', label: 'Outside temperature (°C)', min: -20, max: 40, step: 1, value: 20, dp: 0 },
    { key: 'cap', label: 'Battery capacity (kWh)', min: 40, max: 110, step: 1, value: 75, dp: 0 },
    { key: 'cda', label: 'Drag area Cd·A (m²)', min: 0.4, max: 1.2, step: 0.01, value: 0.53, dp: 2 },
    { key: 'm', label: 'Mass with driver (kg)', min: 1200, max: 3000, step: 10, value: 1850, dp: 0 },
    { key: 'hp', label: 'Heat pump (1) or resistive heater (0)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Summer highway', values: { kmh: 110, T: 20 }, desc: 'About 16 kWh/100 km: roughly 450 km of range.' },
    { name: 'Winter highway', values: { kmh: 110, T: -10, hp: 0 }, desc: 'Cold battery plus heating: range drops by a third or more.' },
    { name: 'City pace', values: { kmh: 50, T: 20 }, desc: 'At low speed drag is small and range stretches well past 600 km.' },
  ],
  metrics: [
    { key: 'range', label: 'Range at this speed', unit: 'km', dp: 0 },
    { key: 'cons', label: 'Consumption', unit: 'kWh/100 km', dp: 1 },
    { key: 'aero', label: 'Share of energy to air drag', unit: '%', dp: 0 },
    { key: 'hvac', label: 'Share to heating or cooling', unit: '%', dp: 0 },
    { key: 'best', label: 'Speed with the longest range', unit: 'km/h', dp: 0 },
    { key: 'mpge', label: 'Equivalent efficiency', unit: 'MPGe', dp: 0 },
  ],
  chart: { key: 'range', label: 'Range' },
  camera: { pos: [-14, 7, 16], target: [0, 2, 0] },
  sky: ['#78acdc', '#d6e7f4'],
  fog: false,
  notes: [
    ['Forces', 'Rolling resistance is nearly constant (about 1% of weight). Air drag rises with v², so going from 100 to 130 km/h needs about 70% more force to push the air.'],
    ['Cold', 'Below about 10 °C, battery chemistry slows and some capacity is unavailable, and the heater draws several kilowatts. Heat pumps move heat instead of making it, using about half the energy.'],
    ['Slow is not always best', 'At very low speeds the fixed electrical load (computers, climate) adds up per kilometre, so there is a best cruising speed.'],
  ],
  fine: 'A steady-speed model on flat ground; real range also depends on hills, wind, tyres and driving style.',
  setup(ctx) {
    const T = ctx.THREE; road = ctx.group(); const r = ctx.mesh(new T.PlaneGeometry(400, 8), '#3a3f4a', {}, road); r.rotation.x = -Math.PI / 2;
    const g = ctx.mesh(new T.PlaneGeometry(400, 200), '#5c8f4e'); g.rotation.x = -Math.PI / 2; g.position.y = -0.02; this._g = g;
    for (let i = 0; i < 30; i++) { const t = ctx.tree(road); t.position.set(i * 13 - 200, 0, (i % 2 ? 7 : -7)); t.scale.setScalar(1.6); trees.push(t); }
    car = ctx.car('#ffffff'); car.scale.setScalar(1.4); car.rotation.y = 0;
    gauge = ctx.line([], '#ffd166'); this._dot = ctx.ball(0.25, '#ff5a6e'); this._axes = ctx.line([[-6, 6, -8], [10, 6, -8], [-6, 6, -8], [-6, 14, -8]], '#e9edf5', ctx.scene, { segments: true, opacity: 0.6 });
    lbl = ctx.label('', '#1b2433', 0.7);
  },
  rebuild(ctx) {
    const P = ctx.P, capEff = P.cap * (P.T < 10 ? 1 - Math.min(0.25, (10 - P.T) * 0.008) : 1) * 0.95, pts = []; let best = 0, bestR = 0;
    for (let k = 30; k <= 160; k += 2) { const R = capEff * 1000 / whPerKm(P, k / 3.6, P.T); if (R > bestR) { bestR = R; best = k; } pts.push([-6 + (k - 30) / 130 * 16, 6 + R / 900 * 8, -8]); }
    ctx.setLine(gauge, pts); this._g.material.color.set(P.T < 0 ? '#e8eef5' : '#5c8f4e'); st = { capEff, best };
  },
  update(ctx, dt) {
    const P = ctx.P, v = P.kmh / 3.6; road.position.x = -((ctx.t * v * 0.5) % 13);
    const wh = whPerKm(P, v, P.T), R = st.capEff * 1000 / wh, rho = 1.225 * 288 / (273 + P.T), aeroWh = 0.5 * rho * P.cda * v * v / ETA / 3.6, hvacWh = wh - (CRR * P.m * G + 0.5 * rho * P.cda * v * v) / ETA / 3.6;
    this._dot.position.set(-6 + (P.kmh - 30) / 130 * 16, 6 + R / 900 * 8, -8); ctx.setLabel(lbl, `${Math.round(R)} km at ${P.kmh} km/h`); lbl.position.set(0, 4, 0);
    return { range: R, cons: wh / 10, aero: aeroWh / wh * 100, hvac: hvacWh / wh * 100, best: st.best, mpge: 33705 / (wh * 1.609344) };
  },
  reset() {},
};
