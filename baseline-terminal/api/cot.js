// CFTC Commitments of Traders, legacy futures-only: large speculators, three years.
import { get, feed } from './_lib.js';
const N = { '209742': 'Nasdaq 100', '13874A': 'S&P 500', '088691': 'Gold', '084691': 'Silver', '067651': 'WTI crude', '099741': 'Euro', '096742': 'Pound', '097741': 'Yen', '098662': 'Dollar index', '133741': 'Bitcoin', '043602': '10-year note', '020601': 'Treasury bond' };
export default feed(21600, 86400, async () => {
  const from = new Date(Date.now() - 3.02 * 365.25 * 864e5).toISOString().slice(0, 10);
  const p = new URLSearchParams({ $select: 'report_date_as_yyyy_mm_dd,cftc_contract_market_code,noncomm_positions_long_all,noncomm_positions_short_all', $where: `report_date_as_yyyy_mm_dd > '${from}' AND cftc_contract_market_code in (${Object.keys(N).map(k => `'${k}'`)})`, $order: 'report_date_as_yyyy_mm_dd', $limit: '3000' });
  const g = {}; let date = '';
  for (const r of await get('https://publicreporting.cftc.gov/resource/6dca-aqww.json?' + p, 'json', 25000)) { const d = r.report_date_as_yyyy_mm_dd.slice(0, 10); (g[r.cftc_contract_market_code] ??= []).push([d, r.noncomm_positions_long_all - r.noncomm_positions_short_all]); if (d > date) date = d; }
  const back = new Date(Date.parse(date) - 28 * 864e5).toISOString().slice(0, 10);
  return { date, c: Object.entries(g).map(([k, v]) => { const n = v.map(x => x[1]), lo = Math.min(...n), hi = Math.max(...n), ix = x => Math.round(100 * (x - lo) / (hi - lo || 1)), was = v.filter(x => x[0] <= back).at(-1) || v[0]; return { n: N[k], net: n.at(-1), i: ix(n.at(-1)), p: ix(was[1]), h: n.filter((_, i) => (n.length - 1 - i) % 4 === 0) }; }).sort((a, b) => b.i - a.i) };
});
