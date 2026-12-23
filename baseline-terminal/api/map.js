// The most traded US stocks, the day's biggest movers and the largest coins, in one shape.
import { get, feed, bad, r6 } from './_lib.js';
const G = { active: 'most_actives', up: 'day_gainers', down: 'day_losers', crypto: 'all_cryptocurrencies_us' };
export default feed(45, 300, async ({ g = 'active' }) => {
  if (!G[g]) throw bad('Unknown group');
  const j = await get(`https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved?scrIds=${G[g]}&count=100&start=0`), a = j.finance?.result?.[0]?.quotes || [];
  if (!a.length) throw Error('Yahoo sent an empty list');
  return { m: a.filter(x => x.regularMarketPrice > 0 && x.regularMarketPreviousClose > 0).map(x => ({ s: x.symbol, n: x.shortName || x.longName || x.symbol, p: r6(x.regularMarketPrice), prev: r6(x.regularMarketPreviousClose), cap: x.marketCap || 0, vol: Math.round((g === 'crypto' ? x.volume24Hr || x.regularMarketVolume || 0 : (x.regularMarketVolume || 0) * x.regularMarketPrice)), hi: r6(x.fiftyTwoWeekHigh ?? null), lo: r6(x.fiftyTwoWeekLow ?? null) })) };
});
