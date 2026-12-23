// Shared by every feed: one fetch with a time limit, and one way to answer.
const UA = 'Mozilla/5.0 (compatible; BaselineTerminal/2.0)';
export async function get(url, kind = 'json', ms = 12000) {
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: '*/*' }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw Object.assign(Error(`${new URL(url).hostname} answered ${r.status}`), { status: r.status });
  return kind === 'json' ? r.json() : r.text();
}
// age: seconds the CDN may serve it as fresh. stale: seconds it may serve it while refetching.
export function feed(age, stale, fn) {
  return async (req, res) => {
    try {
      const q = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
      const body = await fn(q);
      res.setHeader('Cache-Control', 'public, max-age=0');
      res.setHeader('CDN-Cache-Control', `max-age=${age}, stale-while-revalidate=${stale}`);
      res.status(200).json({ at: Date.now(), ...body });
    } catch (e) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(e.bad ? 400 : 502).json({ error: String(e.message || e) });
    }
  };
}
export const bad = m => Object.assign(Error(m), { bad: 1 });
export const SYM = /^[A-Za-z0-9^][A-Za-z0-9.=^&-]{0,19}$/;
export const r6 = v => v == null ? null : +v.toPrecision(7);
export const csv = t => t.trim().split(/\r?\n/).map(l => l.split(',').map(x => x.replace(/^"|"$/g, '')));
export const iso = mdy => { const [m, d, y] = mdy.split('/'); return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`; };
