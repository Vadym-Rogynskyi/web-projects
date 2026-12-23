// Implied volatility surface from Deribit's public option book.
import { get, feed, bad } from './_lib.js';
const MO = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], K = Array.from({ length: 13 }, (_, i) => +(0.7 + i * 0.05).toFixed(2));
export default feed(60, 600, async ({ c = 'BTC' }) => {
  if (!['BTC', 'ETH'].includes(c)) throw bad('Only BTC and ETH');
  const D = 'https://www.deribit.com/api/v2/public/', now = Date.now();
  const [b, v] = await Promise.all([get(`${D}get_book_summary_by_currency?currency=${c}&kind=option`), get(`${D}get_volatility_index_data?currency=${c}&start_timestamp=${now - 180 * 864e5}&end_timestamp=${now}&resolution=1D`)]);
  const g = new Map; let call = 0, put = 0;
  for (const o of b.result) {
    const m = o.instrument_name.match(/^\w+-(\d+)([A-Z]{3})(\d\d)-(\d+)-([CP])$/); if (!m) continue;
    const T = Date.UTC(2000 + +m[3], MO.indexOf(m[2]), +m[1], 8), e = g.get(T) || { T, n: `${m[1]} ${m[2][0]}${m[2].slice(1).toLowerCase()} ${m[3]}`, f: o.underlying_price, k: new Map, c: 0, p: 0, oi: new Map };
    g.set(T, e); const s = +m[4], oi = o.open_interest || 0, x = e.oi.get(s) || [0, 0]; m[5] === 'C' ? (e.c += oi, call += oi, x[0] += oi) : (e.p += oi, put += oi, x[1] += oi); e.oi.set(s, x);
    if ((m[5] === 'C') === (s >= o.underlying_price) && o.mark_iv > 0) e.k.set(s / o.underlying_price, o.mark_iv);
  }
  const exp = [...g.values()].sort((a, b) => a.T - b.T).filter(e => e.T - now > 864e5 && e.k.size > 5).map(e => {
    const a = [...e.k].sort((x, y) => x[0] - y[0]), at = k => { if (k <= a[0][0]) return a[0][1]; if (k >= a.at(-1)[0]) return a.at(-1)[1]; const i = a.findIndex(x => x[0] >= k), [x0, y0] = a[i - 1], [x1, y1] = a[i]; return y0 + (y1 - y0) * (k - x0) / (x1 - x0); };
    let pain = null, best = Infinity; for (const s of e.oi.keys()) { let t = 0; for (const [q, [cc, pp]] of e.oi) t += cc * Math.max(0, s - q) + pp * Math.max(0, q - s); if (t < best) { best = t; pain = s; } }
    return { n: e.n, d: Math.round((e.T - now) / 864e4) / 10, f: Math.round(e.f), iv: K.map(k => +at(k).toFixed(2)), oi: Math.round(e.c + e.p), pc: +(e.p / (e.c || 1)).toFixed(2), pain };
  });
  return { c, k: K, exp, oi: Math.round(call + put), pc: +(put / (call || 1)).toFixed(2), dvol: (v.result?.data || []).map(x => [x[0], x[4]]) };
});
