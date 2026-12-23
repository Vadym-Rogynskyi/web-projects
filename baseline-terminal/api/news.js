import { get, feed, bad } from './_lib.js';
const T = { top: '(site:reuters.com OR site:cnbc.com OR site:apnews.com OR site:marketwatch.com OR site:bloomberg.com) (stocks OR Fed OR inflation OR oil OR markets) when:1d', USA: 'US economy Federal Reserve when:2d', CHN: 'China economy yuan when:3d', JPN: 'Japan economy yen "Bank of Japan" when:3d', DEU: 'Germany economy DAX when:4d', GBR: 'UK economy "Bank of England" when:3d', FRA: 'France economy CAC when:4d', IND: 'India economy rupee Sensex when:3d', BRA: 'Brazil economy "central bank" when:5d', CAN: 'Canada economy "Bank of Canada" when:4d', AUS: 'Australia economy RBA ASX when:4d', KOR: 'South Korea economy KOSPI when:4d', MEX: 'Mexico economy Banxico peso when:5d', ZAF: 'South Africa economy rand when:5d', SAU: 'Saudi Arabia economy oil Aramco when:4d', TUR: 'Turkey economy lira when:5d', UKR: 'Ukraine economy hryvnia when:5d', CHE: 'Switzerland economy "Swiss National Bank" when:6d', POL: 'Poland economy zloty when:6d', IDN: 'Indonesia economy rupiah when:5d', ARG: 'Argentina economy peso when:5d', NGA: 'Nigeria economy naira when:5d', EGY: 'Egypt economy pound when:6d', ITA: 'Italy economy BTP when:5d', ESP: 'Spain economy IBEX when:6d' };
const un = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
const tag = (x, t) => un(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] || '');
export default feed(240, 1800, async ({ c, q }) => {
  const term = c ? T[c] : q && q.replace(/[^\w\s.&-]/g, ' ').trim().slice(0, 60) + ' stock when:7d'; if (!term) throw bad('Unknown news topic');
  const x = await get(`https://news.google.com/rss/search?q=${encodeURIComponent(term)}&hl=en-US&gl=US&ceid=US:en`, 'text');
  const seen = new Set, n = [];
  for (const m of x.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const src = tag(m[1], 'source'); let t = tag(m[1], 'title'); if (src && t.endsWith(' - ' + src)) t = t.slice(0, -src.length - 3);
    const k = t.toLowerCase().slice(0, 40), u = tag(m[1], 'link'); if (!t || seen.has(k) || !u.startsWith('https://')) continue;
    seen.add(k); n.push({ t, u, s: src, at: Date.parse(tag(m[1], 'pubDate')) || null });
  }
  return { n: n.sort((a, b) => b.at - a.at).slice(0, 14) };
});
