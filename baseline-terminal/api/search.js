import { get, feed, bad } from './_lib.js';
export default feed(3600, 86400, async ({ q = '' }) => {
  q = q.trim().slice(0, 40); if (!q) throw bad('Type something to search');
  const j = await get(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=9&newsCount=0`);
  return { r: (j.quotes || []).filter(x => x.symbol && x.quoteType !== 'OPTION').map(x => ({ s: x.symbol, n: x.longname || x.shortname || x.symbol, k: x.typeDisp || x.quoteType, x: x.exchDisp || '' })) };
});
