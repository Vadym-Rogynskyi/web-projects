import { get, feed } from './_lib.js';
export default feed(1800, 7200, async () => ({
  e: (await get('https://nfs.faireconomy.media/ff_calendar_thisweek.json')).map(e => ({ t: Date.parse(e.date), c: e.country, n: e.title, i: e.impact, f: e.forecast || '', p: e.previous || '' })).filter(e => e.t)
}));
