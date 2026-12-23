// Prices that keep themselves fresh: polling for every market, a direct stream for crypto.
import { api, emit, store, on } from './core.js';
import { SECT } from './engine.js';
export const NAMES = { 'ES=F': 'S&P 500 fut', 'NQ=F': 'Nasdaq fut', 'BTC-USD': 'Bitcoin', 'ETH-USD': 'Ethereum', 'GC=F': 'Gold', 'CL=F': 'WTI crude', 'DX-Y.NYB': 'Dollar index', '^TNX': 'US 10-year', '^VIX': 'VIX', 'EURUSD=X': 'EUR/USD', '^GSPC': 'S&P 500', '^NDX': 'Nasdaq 100', SPY: 'S&P 500 ETF', HYG: 'Junk bonds', LQD: 'Corporate bonds', NVDA: 'Nvidia', AAPL: 'Apple', ...SECT, ...store.get('names', {}) };
export const name = s => NAMES[s] || s;
export const learn = (s, n) => { if (NAMES[s]) return; NAMES[s] = n; const x = store.get('names', {}); x[s] = n; store.set('names', x); };
export const watch = store.get('watch', ['ES=F', 'NQ=F', 'BTC-USD', 'GC=F', 'CL=F', 'DX-Y.NYB', '^TNX', '^VIX', 'NVDA', 'AAPL']);
export const setWatch = f => { f(watch); store.set('watch', watch); emit('watch'); poll(); };
const CORE = ['^GSPC', '^NDX', 'SPY', 'HYG', 'LQD', 'ETH-USD', 'EURUSD=X', ...Object.keys(SECT)];
export const extra = new Set; // symbols a screen or an open trade needs
export const Q = {}, D = {}; export let asof = 0;
const all = () => [...new Set([...watch, ...CORE, ...extra, 'ES=F', 'NQ=F', 'GC=F', 'CL=F', '^VIX', '^TNX', 'DX-Y.NYB', 'BTC-USD'])].slice(0, 60).sort();
let busy;
export async function poll() { if (busy) return busy; busy = (async () => { try { const j = await api('q?s=' + all().map(encodeURIComponent).join(','), 9e3); for (const k in j.q) { const v = j.q[k]; if (stream[k]?.live) { v.p = Q[k]?.p ?? v.p; } Q[k] = v; } asof = j.at; emit('quotes'); } catch (e) { emit('quotes'); } })(); await busy; busy = null; }
export async function daily() { const j = await api('q?r=1y&s=' + all().map(encodeURIComponent).join(','), 9e5); for (const k in j.q) D[k] = j.q[k]; emit('daily'); }
export const live = s => { const d = D[s], q = Q[s]; if (!d) return null; const c = d.c.slice(); if (q) c[c.length - 1] = q.p; return { s, n: name(s), c, p: q?.p ?? c.at(-1), prev: q?.prev ?? c.at(-2) }; };
setInterval(() => { if (!document.hidden) poll(); }, 20000); setInterval(() => { if (!document.hidden) daily().catch(() => {}); }, 9e5);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { poll(); if (sock?.readyState !== 1) connect(); } });

/* ---- Coinbase public stream ---- */
const mk = (s, p, t) => ({ s, p, ticks: t, trades: [], book: { b: new Map, a: new Map }, live: 0, seeded: 0 });
export const stream = { 'BTC-USD': mk('BTC-USD', 'BTC-USD', [5, 10, 25]), 'ETH-USD': mk('ETH-USD', 'ETH-USD', [.5, 1, 2]) };
let sock, wait = 1000, last = 0, focus = 'BTC-USD'; export const status = { on: 0, n: 0 };
const add = (x, t) => { x.trades.push(t); if (x.trades.length > 60000) x.trades.splice(0, 10000); };
export function connect() {
  if (sock && sock.readyState < 2) return; try { sock = new WebSocket('wss://ws-feed.exchange.coinbase.com'); } catch { return; } const me = sock;
  me.onopen = () => { wait = 1000; status.on = 1; emit('stream'); me.send(JSON.stringify({ type: 'subscribe', product_ids: Object.keys(stream), channels: ['matches', 'heartbeat'] })); me.send(JSON.stringify({ type: 'subscribe', product_ids: [focus], channels: ['level2_batch'] })); };
  me.onmessage = e => { last = Date.now(); const m = JSON.parse(e.data), x = stream[m.product_id]; if (!x) return;
    if (m.type === 'match') { const t = { t: Date.parse(m.time), k: m.time, p: +m.price, q: +m.size, b: m.side === 'sell', id: m.trade_id }; add(x, t); x.live = 1; status.n++; if (Q[x.s]) { Q[x.s].p = t.p; Q[x.s].t = t.t / 1e3; } emit('trade', [x, t]); }
    else if (m.type === 'snapshot') { const c = x.mid = +m.bids[0][0], near = r => Math.abs(r[0] / c - 1) < .015; x.book.b = new Map(m.bids.filter(near).map(r => [+r[0], +r[1]])); x.book.a = new Map(m.asks.filter(near).map(r => [+r[0], +r[1]])); }
    else if (m.type === 'l2update') for (const [s, p, q] of m.changes) { const k = s === 'buy' ? x.book.b : x.book.a; if (Math.abs(p / x.mid - 1) > .015) continue; +q ? k.set(+p, +q) : k.delete(+p); } };
  me.onclose = () => { if (sock !== me) return; status.on = 0; for (const k in stream) stream[k].live = 0; emit('stream'); if (!document.hidden) setTimeout(connect, wait = Math.min(30000, wait * 2)); }; me.onerror = () => me.close();
}
setInterval(() => { if (sock?.readyState === 1 && Date.now() - last > 20000) sock.close(); }, 5000);
export function setFocus(s) { if (s === focus) return; const o = focus; focus = s; if (sock?.readyState === 1) { sock.send(JSON.stringify({ type: 'unsubscribe', product_ids: [o], channels: ['level2_batch'] })); sock.send(JSON.stringify({ type: 'subscribe', product_ids: [s], channels: ['level2_batch'] })); } stream[o].book = { b: new Map, a: new Map }; }
/* Best bid and ask, and a clean-out of levels the price has left behind */
export const best = x => { let b = -Infinity, a = Infinity; for (const p of x.book.b.keys()) if (p > b) b = p; for (const p of x.book.a.keys()) if (p < a) a = p; if (b >= a) { const l = x.trades.at(-1)?.p; if (l) { for (const p of x.book.b.keys()) if (p > l) x.book.b.delete(p); for (const p of x.book.a.keys()) if (p < l) x.book.a.delete(p); } } const m = (a + b) / 2; if (isFinite(m) && Math.abs(m / x.mid - 1) > .004) { x.mid = m; for (const k of [x.book.b, x.book.a]) for (const p of k.keys()) if (Math.abs(p / m - 1) > .015) k.delete(p); } return [b, a]; };
/* Fill in the minutes before the page opened */
export async function seed(s, pages = 5) { const x = stream[s]; if (x.seeded) return; x.seeded = 1; let after = '', got = []; try { for (let i = 0; i < pages; i++) { const r = await fetch(`https://api.exchange.coinbase.com/products/${x.p}/trades?limit=1000${after && '&after=' + after}`); if (!r.ok) break; const j = await r.json(); if (!j.length) break; got.push(...j); after = j.at(-1).trade_id; } } catch {} if (!got.length) { x.seeded = 0; return; } const first = x.trades[0]?.id ?? Infinity; x.trades.unshift(...got.filter(t => t.trade_id < first).map(t => ({ t: Date.parse(t.time), k: t.time, p: +t.price, q: +t.size, b: t.side === 'sell', id: t.trade_id })).reverse()); emit('seeded', x); }
