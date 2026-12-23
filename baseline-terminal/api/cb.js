// Backup for browsers that cannot hold the Coinbase stream open: recent trades and the book near the price.
import { get, feed, bad } from './_lib.js';
const C = 'https://api.exchange.coinbase.com/products/';
export default feed(1, 2, async ({ p = 'BTC-USD', deep }) => {
  if (!['BTC-USD', 'ETH-USD'].includes(p)) throw bad('Only BTC-USD and ETH-USD');
  const book = get(`${C}${p}/book?level=2`), t = []; let after = '';
  for (let i = 0; i < (deep ? 5 : 1); i++) { const j = await get(`${C}${p}/trades?limit=${deep ? 1000 : 300}${after}`); if (!j.length) break; t.push(...j); after = '&after=' + j.at(-1).trade_id; }
  const b = await book, mid = (+b.bids[0][0] + +b.asks[0][0]) / 2, near = a => { const o = []; for (const [x, q] of a) { if (Math.abs(x / mid - 1) > .006) break; o.push([+x, +q]); } return o.slice(0, 3000); };
  return { t: t.map(x => [x.trade_id, x.time, +x.price, +x.size, x.side === 'sell' ? 1 : 0]), b: near(b.bids), a: near(b.asks) };
});
