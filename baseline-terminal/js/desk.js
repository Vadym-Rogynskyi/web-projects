import { $, esc, C, num, sg, mv as move, px, ud, list, ago, clock, api, on, spark, roll, seg, oops, calm, store, toast } from './core.js';
import { Q, D, live, name, watch, setWatch, asof, status } from './live.js';
import { SECT, mood, scan, rsi } from './engine.js'; import { summary } from './bots.js';
const go = s => { location.hash = 'chart'; dispatchEvent(new CustomEvent('sym', { detail: s })); };
let said = '', ev = [], M;
export const html = `
<div class="top"><h1 id="dk-h">Reading the market…</h1></div>
<div class="hero">
 <div class="pan mood"><h2>Market mood</h2><svg id="dk-g" height="190" role="img" aria-label="Market mood gauge"></svg><div id="dk-p" class="parts"></div></div>
 <div class="pan brief"><div class="top"><h2>Auto brief</h2><p class="m" id="dk-a"></p></div><div id="dk-b" aria-live="polite"><p class="m">Pulling prices…</p></div><div class="act"><button class="btn go" id="dk-say">Read it to me</button><button class="btn" id="dk-auto">Start autopilot</button></div></div>
</div>
<div class="tiles" id="dk-t"></div>
<div class="grid wide">
 <div class="pan"><div class="top"><h2>What the scanner found</h2><p class="m" id="dk-sm"></p></div><div id="dk-s"></div></div>
 <div class="pan"><h2>S&P 500 sectors today</h2><div class="heat" id="dk-x"></div></div>
</div>
<div class="grid wide">
 <div class="pan"><h2>Headlines</h2><ul class="news" id="dk-n"></ul></div>
 <div class="pan"><h2>Coming up</h2><div id="dk-e"></div></div>
</div>`;
export const all = () => [...new Set([...watch, ...Object.keys(SECT), '^GSPC', '^NDX', 'GC=F', 'CL=F', 'BTC-USD'])].map(live).filter(x => x && x.c.length > 210);
export const signals = () => { const out = []; for (const x of all()) { if (x.s === '^TNX' || x.s === '^VIX') continue; out.push(...scan(x)); } const seen = new Set; return out.sort((a, b) => b.w - a.w).filter(x => { const k = x.k + ({ 'ES=F': '^GSPC', 'NQ=F': '^NDX' }[x.s] || x.s); return seen.has(k) ? 0 : seen.add(k); }); };
const m = s => { const q = Q[s]; return q ? (q.p / q.prev - 1) * 100 : null; };
function brief() {
  const a = [], sp = m('^GSPC'), nd = m('^NDX'), es = m('ES=F'), shut = Q['^GSPC'] && Date.now() / 1e3 - Q['^GSPC'].t > 5400; if (sp == null) return null;
  const mv = (v, u, d, f = 'is flat') => Math.abs(v) < .1 ? f : v > 0 ? u : d, was = shut ? 'closed' : 'is';
  const S = Object.keys(SECT).map(k => [SECT[k], m(k)]).filter(x => x[1] != null).sort((x, y) => y[1] - x[1]), best = S[0], worst = S.at(-1), upn = S.filter(x => x[1] > 0).length;
  a.push(`The S&P 500 ${was} ${Math.abs(sp) < .1 ? 'flat' : sp > 0 ? `up ${num(sp, 1)}%` : `down ${num(-sp, 1)}%`} and the Nasdaq 100 ${was} ${nd > 0 ? 'up' : 'down'} ${num(Math.abs(nd), 1)}%.` + (shut && es != null ? ` S&P futures are ${es > 0 ? 'up' : 'down'} ${num(Math.abs(es), 1)}% since the last settlement.` : ''));
  if (best) a.push(`${upn} of ${S.length} sectors ${shut ? 'rose' : 'are higher'}. The strongest is ${best[0].toLowerCase()} at ${sg(best[1], 1, '%') || 'flat'}, the weakest ${worst[0].toLowerCase()} at ${sg(worst[1], 1, '%') || 'flat'}.`);
  const t = Q['^TNX'], v = Q['^VIX']; if (t && v) { const bp = (t.p - t.prev) * 100; a.push(`The 10-year yield is ${num(t.p, 2)}%, ${Math.abs(bp) < .5 ? 'unchanged' : `${bp > 0 ? 'up' : 'down'} ${num(Math.abs(bp), 0)} basis point${Math.abs(bp) < 1.5 ? '' : 's'}`}. The VIX is ${num(v.p, 1)}, ${mv(m('^VIX'), 'higher', 'lower', 'unchanged')} on the day.`); }
  const o = m('CL=F'), g = m('GC=F'), d = m('DX-Y.NYB'), b = m('BTC-USD'); a.push(`Crude ${mv(o, 'gains', 'drops')} ${Math.abs(o) < .1 ? '' : num(Math.abs(o), 1) + '%'}, gold ${mv(g, 'adds', 'slips')} ${Math.abs(g) < .1 ? '' : num(Math.abs(g), 1) + '%'}, the dollar ${mv(d, 'firms', 'eases')} and bitcoin trades at $${num(Q['BTC-USD'].p)}, ${sg(b, 1, '%')} since midnight UTC.`.replace(/ ,/g, ','));
  const s = signals()[0]; if (s) a.push(`Strongest signal: ${s.n}, ${s.k.toLowerCase()}. ${s.t[0].toUpperCase() + s.t.slice(1)}.`);
  const bt = summary(); if (bt) a.push(`Your ${bt.n === 1 ? 'bot is' : bt.n + ' bots are'} ${Math.abs(bt.v) < .005 ? 'level' : `${bt.v > 0 ? 'up' : 'down'} ${num(Math.abs(bt.v), 2)}%`}, with ${bt.w || 'none'} in a trade.`);
  const n = ev.find(e => e.t > Date.now() && e.i === 'High'); if (n) a.push(`Next big release: ${n.c} ${n.n}, ${new Date(n.t).toLocaleString([], { weekday: 'long', hour: 'numeric', minute: '2-digit' })}.`);
  const h = `${Math.abs(sp) < .1 ? 'Stocks are flat' : `Stocks ${shut ? (sp > 0 ? 'rose' : 'fell') : (sp > 0 ? 'rise' : 'fall')} ${num(Math.abs(sp), 1)}%`}, ${best && best[1] > 0 ? `led by ${best[0].toLowerCase()}` : 'with every sector lower'}`;
  return { h, a };
}
function draw() {
  const b = brief(); if (b) { if ($('dk-h').textContent !== b.h) $('dk-h').textContent = b.h; const t = b.a.map(x => `<p>${esc(x)}</p>`).join(''); if (t !== said) { said = t; $('dk-b').innerHTML = t; } $('dk-a').textContent = 'Written ' + clock(asof); }
  const T = $('dk-t'); if (T.dataset.k !== watch.join()) { T.dataset.k = watch.join(); T.innerHTML = watch.map((s, i) => `<button class="tile" data-s="${esc(s)}" style="animation-delay:${i * 40}ms"><span class="n">${esc(name(s))}</span><b></b><span class="c"></span><span class="g"></span></button>`).join(''); }
  for (const e of T.children) { const q = Q[e.dataset.s]; if (!q) continue; const v = (q.p / q.prev - 1) * 100; roll(e.querySelector('b'), q.p, x => px(e.dataset.s, x)); e.querySelector('.c').innerHTML = move(e.dataset.s, q); e.querySelector('.g').innerHTML = spark(q.c, v >= 0); }
  const S = Object.keys(SECT).map(k => [k, m(k)]).filter(x => x[1] != null).sort((x, y) => y[1] - x[1]); $('dk-x').innerHTML = S.map(([k, v]) => `<button data-s="${k}" style="background:rgba(${v < 0 ? '229,101,74' : '53,169,138'},${(.14 + .7 * Math.min(1, Math.abs(v) / 2)).toFixed(2)})"><span>${SECT[k]}</span><b>${sg(v, 2, '%')}</b></button>`).join('');
}
function deep() {
  const L = {}; for (const k in D) { const x = live(k); if (x) L[k] = x; } M = mood(L); if (M.v != null) gauge();
  const s = signals(); $('dk-sm').textContent = `${all().length} markets checked`; $('dk-s').innerHTML = s.length ? s.slice(0, 7).map((x, i) => `<button class="sig" data-s="${esc(x.s)}" style="animation-delay:${i * 60}ms"><i class="${x.up ? 'u' : 'd'}"></i><span><b>${esc(x.n)}</b> ${esc(x.k)}<span class="m">${esc(x.t[0].toUpperCase() + x.t.slice(1))}</span></span></button>`).join('') : '<p class="m">Nothing unusual right now. The rules look for big moves, stretched RSI, one-year extremes, average crossovers and volatility jumps.</p>'; draw();
}
function gauge() { const el = $('dk-g'), w = el.clientWidth, h = 190; if (w < 40) return; const cx = w / 2, cy = 150, r = Math.min(120, w / 2 - 20), at = v => { const a = Math.PI * (1 - v / 100); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; }, seg = (a, b, c) => { const p = at(a + .8), q = at(b - .8); return `<path d="M${p}A${r} ${r} 0 0 1 ${q}" stroke="${c}" stroke-width="15" fill="none"/>`; }, first = !el.dataset.v; el.innerHTML = [[0, 20, '#e5654a'], [20, 40, '#94503f'], [40, 60, '#4b5160'], [60, 80, '#2f7362'], [80, 100, '#35a98a']].map(x => seg(...x)).join('') + `<g class="needle" style="transform-origin:${cx}px ${cy}px;transform:rotate(${first && !calm ? -90 : el.dataset.v * 1.8 - 90}deg)"><path d="M${cx - 4} ${cy}L${cx} ${cy - r + 14}L${cx + 4} ${cy}Z" fill="#fff"/></g><circle cx="${cx}" cy="${cy}" r="7" fill="#fff"/><text x="${cx}" y="${cy + 34}" text-anchor="middle" class="s" style="font-size:18px">${Math.round(M.v)}, ${M.w.toLowerCase()}</text>`; el.dataset.v = M.v; requestAnimationFrame(() => requestAnimationFrame(() => el.querySelector('.needle').style.transform = `rotate(${M.v * 1.8 - 90}deg)`));
  $('dk-p').innerHTML = M.parts.map(([n, v, t]) => `<div data-t="${esc(t)}\n${Math.round(v)} of 100"><span>${n}</span><u><i style="width:${v}%"></i></u></div>`).join(''); }
function events() { const up = ev.filter(e => e.t > Date.now() - 6e5 && e.i !== 'Low' && e.i !== 'Holiday').slice(0, 7); $('dk-e').innerHTML = up.length ? up.map(e => { const d = e.t - Date.now(), t = d < 0 ? 'now' : d < 36e5 ? `${d / 6e4 | 0}m ${(d / 1e3 | 0) % 60}s` : d < 864e5 ? `${d / 36e5 | 0}h ${(d / 6e4 | 0) % 60}m` : `${d / 864e5 | 0}d ${(d / 36e5 | 0) % 24}h`; return `<div class="ev ${e.i === 'High' ? 'hi' : ''}"><b>${t}</b><span>${esc(e.c)} ${esc(e.n)}<span class="m">${new Date(e.t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}${e.f ? `, forecast ${esc(e.f)}` : ''}${e.p ? `, prior ${esc(e.p)}` : ''}</span></span></div>`; }).join('') : '<p class="m">No more medium or high impact releases this week.</p>'; }
const news = () => api('news?c=top', 24e4).then(j => { $('dk-n').innerHTML = j.n.slice(0, 7).map(a => `<li><a href="${esc(a.u)}" target="_blank" rel="noopener">${esc(a.t)}</a><span class="m">${esc(a.s)}, ${ago(a.at)}</span></li>`).join(''); }).catch(e => oops('dk-n', e, news));
const cal = () => api('cal', 18e5).then(j => { ev = j.e.sort((a, b) => a.t - b.t); events(); draw(); }).catch(e => oops('dk-e', e, cal));
export const next = () => ev;
export function init() {
  for (const i of ['dk-t', 'dk-x', 'dk-s']) $(i).onclick = e => { const b = e.target.closest('[data-s]'); if (b) go(b.dataset.s); };
  $('dk-auto').onclick = () => dispatchEvent(new Event('autopilot'));
  const say = $('dk-say'); if (!('speechSynthesis' in window)) say.hidden = true; say.onclick = () => { const S = speechSynthesis; if (S.speaking) { S.cancel(); say.textContent = 'Read it to me'; return; } const b = brief(); if (!b) return; const u = new SpeechSynthesisUtterance(b.a.join(' ').replace(/S&P/g, 'S and P').replace(/−/g, 'minus ').replace(/\+/g, 'plus ')); u.lang = 'en-US'; u.onend = u.onerror = () => say.textContent = 'Read it to me'; say.textContent = 'Stop reading'; S.speak(u); };
  on('quotes', draw); on('daily', deep); on('watch', () => { draw(); }); news(); cal(); setInterval(() => { if (!document.hidden && !$('v-desk').hidden) events(); }, 1000); setInterval(() => { if (!document.hidden) { news(); cal(); } }, 3e5);
}
export const show = () => { draw(); if (Object.keys(D).length) deep(); };
export const tour = () => brief()?.a[0];
