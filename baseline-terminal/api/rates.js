// US Treasury par curve and real yields, and Cboe's own volatility index files.
import { get, feed, csv, iso } from './_lib.js';
const T = (y, k) => get(`https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${y}/all?type=daily_treasury_${k}&field_tdr_date_value=${y}&page&_format=csv`, 'text').then(csv);
const V = i => get(`https://cdn.cboe.com/api/global/us_indices/daily_prices/${i}_History.csv`, 'text').then(t => new Map(csv(t).slice(-300).map(r => [iso(r[0]), +r[4]])));
const M = ['1 Mo', '3 Mo', '6 Mo', '1 Yr', '2 Yr', '3 Yr', '5 Yr', '7 Yr', '10 Yr', '20 Yr', '30 Yr'];
export default feed(1800, 21600, async () => {
  const y = new Date().getUTCFullYear(), soft = p => p.catch(() => [[]]);
  const [c0, c1, c2, r0, r1, v9, v30, v90] = await Promise.all([soft(T(y, 'yield_curve')), T(y - 1, 'yield_curve'), T(y - 2, 'yield_curve'), soft(T(y, 'real_yield_curve')), soft(T(y - 1, 'real_yield_curve')), V('VIX9D'), V('VIX'), V('VIX3M')]);
  const rows = [c2, c1, c0].flatMap(([h, ...a]) => { const ix = M.map(m => h.indexOf(m)); return a.filter(r => r[0]?.includes('/')).map(r => [iso(r[0]), ...ix.map(i => +r[i] || null)]); }).sort((a, b) => a[0] < b[0] ? -1 : 1);
  const real = [r1, r0].flatMap(([h, ...a]) => { const i = h.indexOf('10 YR'); return i < 0 ? [] : a.filter(r => r[0]?.includes('/')).map(r => [iso(r[0]), +r[i]]); }).sort((a, b) => a[0] < b[0] ? -1 : 1);
  const vix = [...v30.keys()].filter(d => v9.has(d) && v90.has(d)).sort().slice(-252).map(d => [d, v9.get(d), v30.get(d), v90.get(d)]);
  return { m: M.map(m => m.replace(' Mo', 'M').replace(' Yr', 'Y')), curve: rows.filter((_, i) => (rows.length - 1 - i) % 5 === 0), day: rows.slice(-252), real: real.slice(-252), vix };
});
