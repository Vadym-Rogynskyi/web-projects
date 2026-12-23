// Many symbols at once. r=1d gives today's path in 5-minute steps, r=1y gives a year of daily closes.
import { get, feed, bad, SYM, r6 } from './_lib.js';
const R = { '1d': '5m', '1y': '1d', '2y': '1d' };
export default (req, res) => {
  const daily = /[?&]r=[12]y/.test(req.url);
  return feed(daily ? 600 : 15, daily ? 3600 : 60, async ({ s = '', r = '1d' }) => {
    const list = [...new Set(s.split(',').filter(Boolean))];
    if (!list.length || list.length > 60 || !list.every(x => SYM.test(x)) || !R[r]) throw bad('Ask for 1 to 60 valid symbols');
    const parts = []; for (let i = 0; i < list.length; i += 20) parts.push(list.slice(i, i + 20));
    const out = {};
    for (const d of await Promise.all(parts.map(p => get(`https://query1.finance.yahoo.com/v8/finance/spark?symbols=${p.map(encodeURIComponent).join(',')}&range=${r}&interval=${R[r]}`))))
      for (const [k, x] of Object.entries(d)) {
        const c = [], t = []; (x.close || []).forEach((v, i) => { if (v != null) { c.push(r6(v)); t.push(x.timestamp[i]); } });
        if (!c.length) continue;
        const prev = r === '1d' ? x.previousClose ?? x.chartPreviousClose : c.at(-2), p = r === '1d' ? r6(x.fulldayPrice ?? c.at(-1)) : c.at(-1);
        out[k] = { p, prev: r6(prev), t: t.at(-1), c, ...(daily ? { d: t } : { t0: x.start, t1: x.end }) };
      }
    return { q: out };
  })(req, res);
};
