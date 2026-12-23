// Bars for one symbol of any kind Yahoo lists: stocks, ETFs, indices, futures, FX, crypto.
import { get, feed, bad, SYM, r6 } from './_lib.js';
const R = { '1d': '5m', '5d': '15m', '1mo': '60m', '6mo': '1d', '1y': '1d', '2y': '1d', '5y': '1d', '10y': '1d', max: '1wk' };
// Longer runs of short bars, for the bots
const B = { b5: ['5d', '5m'], b15: ['1mo', '15m'], b60: ['6mo', '60m'] };
export default (req, res) => {
  const intra = /[?&]r=(1d|5d|1mo|b5|b15|b60)(&|$)/.test(req.url);
  return feed(intra ? 20 : 300, 900, async ({ s = '', r = '1y' }) => {
    const [rg, iv] = B[r] || [r, R[r]]; if (!SYM.test(s) || !iv) throw bad('Unknown symbol or range');
    let j; try { j = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=${rg}&interval=${iv}`); } catch (e) { if (e.status === 404) throw bad(`No market called ${s}`); throw e; }
    const x = j.chart.result?.[0], q = x?.indicators?.quote?.[0]; if (!x?.timestamp || !q) throw bad(`No prices for ${s}`);
    const m = x.meta, off = m.gmtoffset || 0, daily = !intra, b = { t: [], o: [], h: [], l: [], c: [], v: [] };
    x.timestamp.forEach((t, i) => {
      if (q.close[i] == null || q.open[i] == null) return;
      const k = daily ? new Date((t + off) * 1e3).toISOString().slice(0, 10) : t, n = b.t.length - 1;
      const row = [k, q.open[i], q.high[i], q.low[i], q.close[i], q.volume?.[i] ?? 0];
      if (n >= 0 && b.t[n] === k) { b.h[n] = Math.max(b.h[n], r6(row[2])); b.l[n] = Math.min(b.l[n], r6(row[3])); b.c[n] = r6(row[4]); b.v[n] = Math.max(b.v[n], row[5]); return; }
      b.t.push(k); b.o.push(r6(row[1])); b.h.push(r6(row[2])); b.l.push(r6(row[3])); b.c.push(r6(row[4])); b.v.push(row[5]);
    });
    return { m: { s: m.symbol, n: m.longName || m.shortName || m.symbol, cur: m.currency, type: m.instrumentType, ex: m.fullExchangeName, p: m.regularMarketPrice, prev: m.previousClose ?? null, hi: m.fiftyTwoWeekHigh, lo: m.fiftyTwoWeekLow, at: m.regularMarketTime, off, dp: m.priceHint }, b };
  })(req, res);
};
