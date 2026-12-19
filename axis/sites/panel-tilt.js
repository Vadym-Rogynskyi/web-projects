// Clear-sky energy on a tilted, south-facing panel. Sun position from
// declination δ = 23.44°·sin(360°·(284 + n)/365) and hour angle. Direct
// irradiance uses the Meinel air-mass model 1.353·0.7^(AM^0.678) kW/m²;
// plus a simple diffuse term 0.1 × direct × (1 + cos tilt)/2.
let panel, sun, path, bars, lbls = [], yearCache;
const rad = d => d * Math.PI / 180;

function sunPos(lat, n, h) {
  const d = rad(23.44 * Math.sin(rad(360 * (284 + n) / 365))), H = rad(15 * (h - 12)), L = rad(lat);
  const sinAlt = Math.sin(L) * Math.sin(d) + Math.cos(L) * Math.cos(d) * Math.cos(H), alt = Math.asin(sinAlt);
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(L) - Math.tan(d) * Math.cos(L)); // 0 = south
  return { alt, az };
}
function irr(lat, tilt, n, h) {
  const s = sunPos(lat, n, h); if (s.alt <= 0) return 0;
  const am = 1 / (Math.sin(s.alt) + 0.50572 * (6.07995 + s.alt * 180 / Math.PI) ** -1.6364), dni = 1.353 * 0.7 ** (am ** 0.678);
  const sv = [Math.cos(s.alt) * Math.sin(s.az), Math.sin(s.alt), Math.cos(s.alt) * Math.cos(s.az)], t = rad(tilt), nv = [0, Math.cos(t), Math.sin(t)];
  const cosi = Math.max(0, sv[0] * nv[0] + sv[1] * nv[1] + sv[2] * nv[2]);
  return dni * cosi + 0.1 * dni * (1 + Math.cos(t)) / 2;
}
const daily = (lat, tilt, n) => { let e = 0; for (let h = 4; h <= 20; h += 0.25) e += irr(lat, tilt, n, h) * 0.25; return e; };
const annual = (lat, tilt) => { let e = 0; for (let n = 1; n <= 365; n += 7) e += daily(lat, tilt, n) * 7; return e; };

export default {
  id: 'panel-tilt',
  intro: 'A south-facing solar panel through the year (northern hemisphere). The sun runs its daily arc as the days fly by. Bars on the right show a whole year of clear-sky energy for every tilt from flat to vertical.',
  params: [
    { key: 'lat', label: 'Latitude (°N)', min: 0, max: 65, step: 0.5, value: 35.7, dp: 1 },
    { key: 'tilt', label: 'Panel tilt', min: 0, max: 90, step: 1, value: 30, unit: '°', dp: 0 },
    { key: 'speed', label: 'Days per second', min: 1, max: 30, step: 1, value: 8, dp: 0 },
  ],
  scenarios: [
    { name: 'Hickory, NC', values: { lat: 35.7, tilt: 30 }, desc: 'Latitude 35.7°N: the best fixed tilt is a little below the latitude.' },
    { name: 'Flat roof', values: { lat: 35.7, tilt: 0 }, desc: 'A flat panel does well in summer and poorly in winter.' },
    { name: 'Oslo', values: { lat: 59.9, tilt: 50 }, desc: 'Far north the sun stays low, so steeper panels catch more.' },
  ],
  metrics: [
    { key: 'today', label: 'Energy today (clear sky)', unit: 'kWh/m²', dp: 2 },
    { key: 'year', label: 'Year at this tilt', unit: 'kWh/m²', dp: 0 },
    { key: 'best', label: 'Best fixed tilt', unit: '°', dp: 0 },
    { key: 'pct', label: 'Share of best-tilt energy', unit: '%', dp: 1 },
    { key: 'noon', label: 'Sun height at noon', unit: '°', dp: 1 },
    { key: 'date', label: 'Date' },
  ],
  chart: { key: 'today', label: 'Daily clear-sky energy' },
  clock: 'days',
  camera: { pos: [14, 10, 15], target: [3, 2, -1] },
  notes: [
    ['Sun position', 'Declination swings ±23.44° over the year. With the latitude and the hour angle (15° per hour from noon) it gives the sun’s height and compass direction.'],
    ['Irradiance', 'Direct sunlight weakens through more air when the sun is low (air mass). The panel receives it times the cosine of the angle between the sun and the panel’s face, plus a small diffuse share.'],
    ['Best tilt', 'Annual energy is computed for every tilt from 0° to 90° in 5° steps. The best fixed tilt is usually a bit less than the latitude. Clouds are ignored, so real totals are lower.'],
  ],
  fine: 'Clear-sky estimate in solar time. Real output depends on weather, temperature and panel efficiency (typically ~20% of these kWh/m²).',
  setup(ctx) {
    const { THREE } = ctx;
    const g = ctx.mesh(new THREE.CircleGeometry(9, 48), '#13201a', { roughness: 1 }); g.rotation.x = -Math.PI / 2;
    panel = ctx.group(); panel.position.set(0, 0.6, 0);
    const pm = ctx.mesh(new THREE.BoxGeometry(4, 0.1, 2.6), '#2a4aa8', { metalness: 0.4, roughness: 0.3 }, panel); pm.position.z = 0;
    sun = ctx.ball(0.45, '#ffd166'); sun.material.emissive = new THREE.Color('#ffb000');
    path = ctx.line([], '#ffd166', ctx.scene, { opacity: 0.5 });
    bars = ctx.inst(new THREE.BoxGeometry(0.35, 1, 0.35), 19, ctx.acc);
    lbls = [ctx.label('S', '#8d97ab', 0.5), ctx.label('N', '#8d97ab', 0.5), ctx.label('', '#ffffff', 0.5), ctx.label('tilt 0° → 90°', '#8d97ab', 0.4)];
    lbls[0].position.set(0, 0.3, 8.5); lbls[1].position.set(0, 0.3, -8.5);
  },
  rebuild(ctx) {
    const P = ctx.P; const ys = []; for (let k = 0; k <= 18; k++) ys.push(annual(P.lat, k * 5));
    const mx = Math.max(...ys); this._best = ys.indexOf(mx) * 5; this._max = mx; this._ys = ys; this._year = annual(P.lat, P.tilt);
    ys.forEach((y, k) => { const h = y / mx * 4; ctx.setInst(bars, k, -4 + k * 0.45, h / 2, -10, 1, h, 1, Math.abs(k * 5 - P.tilt) < 2.6 ? '#ffffff' : k * 5 === this._best ? '#ffd166' : ctx.acc); });
    lbls[3].position.set(0, -0.4, -10);
  },
  update(ctx) {
    const P = ctx.P, n = Math.floor(ctx.t * P.speed) % 365 + 1, h = 4 + ((ctx.t * P.speed) % 1) * 16;
    panel.rotation.x = rad(P.tilt) * 1; panel.rotation.set(rad(P.tilt), 0, 0);
    const R = 7, s = sunPos(P.lat, n, h), arc = [];
    for (let hh = 4; hh <= 20; hh += 0.25) { const q = sunPos(P.lat, n, hh); if (q.alt > 0) arc.push([R * Math.cos(q.alt) * Math.sin(q.az), R * Math.sin(q.alt), R * Math.cos(q.alt) * Math.cos(q.az)]); }
    ctx.setLine(path, arc); sun.visible = s.alt > 0; sun.position.set(R * Math.cos(s.alt) * Math.sin(s.az), R * Math.sin(s.alt), R * Math.cos(s.alt) * Math.cos(s.az));
    const d = new Date(2026, 0, n), date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    ctx.setLabel(lbls[2], date + ' · ' + Math.floor(h) + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0')); lbls[2].position.set(0, 8.5, 0);
    return { today: daily(P.lat, P.tilt, n), year: this._year, best: this._best, pct: this._year / this._max * 100, noon: sunPos(P.lat, n, 12).alt * 180 / Math.PI, date };
  },
};
