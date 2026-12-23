export const $ = i => document.getElementById(i);
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const C = { up: '#35a98a', dn: '#e5654a', acc: '#7f8df5', pale: '#cdd3ff', line: '#2a2f38', mute: '#a0a8b5', ink: '#eceff4', pan: '#16181d', hot: '#ff9b7d' };
export const F = 'Archivo,Arial,sans-serif', MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const store = { get(k, d = null) { try { return JSON.parse(localStorage.getItem('bt.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bt.' + k, JSON.stringify(v)); } catch {} } };
export const num = (v, d = 0) => v == null || !isFinite(v) ? '–' : v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-(?=[0.,]*$)/, '').replace('-', '−');
export const sg = (v, d = 2, u = '') => (Math.abs(v) < .5 * 10 ** -d ? '' : v > 0 ? '+' : '−') + num(Math.abs(v), d) + u;
export const ud = v => v > 0 ? 'u' : v < 0 ? 'd' : '';
export const chg = (v, d = 2) => `<span class="${ud(v)}">${num(Math.abs(v), d)}%</span>`;
export const dpOf = p => p >= 1000 ? 0 : p >= 20 ? 2 : p >= 1 ? 3 : 5;
export const mv = (s, q) => s === '^TNX' ? `<span class="${ud(q.p - q.prev)}">${num(Math.abs(q.p - q.prev) * 100, 0)} bp</span>` : chg((q.p / q.prev - 1) * 100);
export const px = (s, p) => num(p, s === '^TNX' ? 3 : /=X$/.test(s) ? 4 : p >= 10000 ? 0 : p >= 5 ? 2 : 4);
export const day = d => { const [y, m, x] = d.split('-'); return `${+x} ${MON[m - 1]} ${y}`; };
export const clock = (t, o = { hour: 'numeric', minute: '2-digit' }) => new Date(t).toLocaleTimeString([], o);
export const ago = t => { const m = Math.max(0, (Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m | 0}m ago` : m < 1440 ? `${m / 60 | 0}h ago` : `${m / 1440 | 0}d ago`; };
export const list = a => a.join(', ').replace(/, ([^,]*)$/, ' and $1');

/* Event bus and feeds. Each feed remembers when it last answered so a panel can say so. */
const subs = {}; export const on = (k, f) => (subs[k] ??= []).push(f); export const emit = (k, v) => (subs[k] || []).forEach(f => { try { f(v); } catch (e) { console.error(e); } });
const mem = new Map; export const health = {};
export async function api(path, ttl = 6e4) {
  const m = mem.get(path); if (m && Date.now() - m.t < ttl) return m.p;
  const p = (async () => { const n = path.split('?')[0]; try { const r = await fetch('/api/' + path), j = await r.json().catch(() => ({ error: 'The feed did not answer' })); if (!r.ok) throw Error(j.error || 'The feed did not answer'); health[n] = { ok: 1, at: Date.now() }; emit('health'); return j; } catch (e) { mem.delete(path); health[n] = { ok: 0, at: Date.now(), e: e.message }; emit('health'); throw e; } })();
  mem.set(path, { t: Date.now(), p }); return p;
}
export const oops = (id, e, again) => { const el = $(id); if (!el) return; el.innerHTML = `<div class="oops"><p>This feed is not answering. ${esc(e.message || '')}</p><button class="btn">Try again</button></div>`; el.querySelector('button').onclick = again; };

/* ---- tooltip, toast ---- */
const tip = document.createElement('div'); tip.id = 'tip'; document.body.append(tip);
export const showTip = (t, x, y) => { if (!t) { tip.style.opacity = 0; return; } tip.textContent = t; tip.style.opacity = 1; const b = tip.getBoundingClientRect(); tip.style.left = Math.max(6, Math.min(innerWidth - b.width - 6, x + 14)) + 'px'; tip.style.top = (y - b.height - 14 < 6 ? y + 20 : y - b.height - 14) + 'px'; };
for (const e of ['pointermove', 'pointerdown']) document.addEventListener(e, v => { const t = v.target.closest?.('[data-t]'); if (t) showTip(t.dataset.t, v.clientX, v.clientY); else if (!v.target.closest?.('canvas,.hit')) showTip(); });
addEventListener('scroll', () => showTip(), { passive: true });
const tb = document.createElement('div'); tb.id = 'toasts'; tb.setAttribute('role', 'status'); document.body.append(tb);
export const toast = (t, k = '', act) => { const d = document.createElement('div'); d.className = 'toast ' + k; d.textContent = t; if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = () => { act[1](); d.remove(); }; d.append(b); } tb.append(d); while (tb.children.length > 3) tb.firstChild.remove(); setTimeout(() => { d.classList.add('bye'); setTimeout(() => d.remove(), 300); }, act ? 8000 : 5000); };

/* ---- small controls ---- */
export const seg = (id, o, cur, fn) => { const el = $(id); el.innerHTML = Object.entries(o).map(([k, v]) => `<button data-k="${esc(k)}" aria-pressed="${k == cur}">${v}</button>`).join(''); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; for (const x of el.children) x.setAttribute('aria-pressed', x === b); fn(b.dataset.k); }; };
/* Rolls a number to its new value and flashes the direction it moved */
export function roll(el, v, f) { const a = el._v; el._v = v; if (a == null || a === v || calm) { el.textContent = f(v); return; } el.classList.remove('fu', 'fd'); void el.offsetWidth; el.classList.add(v > a ? 'fu' : 'fd'); const t0 = performance.now(); cancelAnimationFrame(el._r); (function s(t) { const k = Math.max(0, Math.min(1, (t - t0) / 500)), q = 1 - (1 - k) ** 3; el.textContent = f(a + (v - a) * q); if (k < 1) el._r = requestAnimationFrame(s); })(t0); }

/* ---- charts ---- */
export const svg = (id, f) => { const el = typeof id === 'string' ? $(id) : id, w = el?.clientWidth, h = +el?.getAttribute('height'); if (w > 40) el.innerHTML = f(w, h, el) || ''; };
export function lines(id, X, ser, { span = 0, fmt = v => num(v, 1), pad = [14, 58, 26, 46], zero, xt, yn = 5, lab = true, band, log, draw = true, marks = [] } = {}) {
  svg(id, (w, h, el) => {
    const [T, R, B, L] = pad, g = log ? Math.log : x => x, all = [...ser.flatMap(s => s.v), ...(band || []).flatMap(b => [...b.lo, ...b.hi])].filter(v => v != null).map(g); let lo = Math.min(...all), hi = Math.max(...all); if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); } if (hi - lo < span) { const m = (hi + lo) / 2; lo = m - span / 2; hi = m + span / 2; } if (lo === hi) { lo -= 1; hi += 1; } const q = (hi - lo) * .05; lo -= q; hi += q;
    const x = i => L + (w - L - R) * (X.length < 2 ? .5 : i / (X.length - 1)), y = v => T + (h - T - B) * (hi - g(v)) / (hi - lo), tk = log ? niceLog(lo, hi, yn) : d3.ticks(lo, hi, yn);
    let o = tk.map(t => `<path d="M${L} ${y(t)}H${w - R}" stroke="${zero && !t ? C.mute : C.line}"/><text x="${L - 7}" y="${y(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('');
    o += (xt || []).map(([i, t]) => `<text x="${x(i)}" y="${h - 6}" text-anchor="${i < X.length * .06 ? 'start' : i > X.length * .94 ? 'end' : 'middle'}">${esc(t)}</text>`).join('');
    for (const b of band || []) o += `<path d="M${b.lo.map((v, i) => `${x(i + (b.at || 0))} ${y(v)}`).join('L')}L${b.hi.map((v, i) => `${x(i + (b.at || 0))} ${y(v)}`).reverse().join('L')}Z" fill="${b.c}" opacity="${b.o || .2}"/>`;
    o += marks.map(([i, t]) => `<path d="M${x(i)} ${T}V${h - B}" stroke="${C.pale}" stroke-dasharray="3 4"/><text class="s" x="${x(i) + 6}" y="${T + 11}">${esc(t)}</text>`).join('');
    const ends = [];
    for (const s of ser) { let d = '', on = 0; const st = Math.max(1, Math.floor(s.v.length / 900)); s.v.forEach((v, i) => { if (i % st && i !== s.v.length - 1) return; if (v == null) { on = 0; return; } d += (on ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); on = 1; }); if (s.area) o += `<path d="${d}V${y(zero ? 0 : Math.exp(lo))}H${L}Z" fill="${s.c}" opacity=".13"/>`; o += `<path class="${draw && !calm ? 'drawn' : ''}" pathLength="1" d="${d}" fill="none" stroke="${s.c}" stroke-width="${s.w || 2}" stroke-linejoin="round"/>`; const k = s.v.findLastIndex(v => v != null); if (k >= 0) ends.push({ s, k, y: y(s.v[k]) }); }
    if (lab) { ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 15); o += ends.map(e => `<circle cx="${x(e.k)}" cy="${y(e.s.v[e.k])}" r="4" fill="${e.s.c}" stroke="${C.pan}" stroke-width="2"/><text x="${x(e.k) + 8}" y="${e.y + 4}" class="s">${esc(e.s.n)}</text>`).join(''); }
    o += `<path class="x" d="" stroke="${C.mute}"/><rect class="hit" x="${L}" y="0" width="${Math.max(0, w - L - R)}" height="${h - B}" fill="#0000"/>`;
    requestAnimationFrame(() => { const r = el.querySelector('.hit'), c = el.querySelector('.x'); if (!r) return; const mv = e => { const bx = el.getBoundingClientRect(), i = Math.max(0, Math.min(X.length - 1, Math.round((e.clientX - bx.left - L) / (w - L - R) * (X.length - 1)))); c.setAttribute('d', `M${x(i)} ${T}V${h - B}`); showTip(X[i] + '\n' + ser.filter(s => s.v[i] != null).map(s => `${s.t || s.n}: ${fmt(s.v[i])}`).join('\n'), e.clientX, e.clientY); }; r.onpointermove = r.onpointerdown = mv; r.onpointerleave = () => { c.setAttribute('d', ''); showTip(); }; });
    return o;
  });
}
const niceLog = (lo, hi, n) => { const o = [], a = Math.exp(lo), b = Math.exp(hi); for (const v of d3.ticks(a, b, n)) if (v > 0) o.push(v); return o; };
export function bars(id, lab, v, { fmt = x => sg(x, 2, '%'), hl = -1, note = [] } = {}) {
  svg(id, (w, h) => {
    const hi = Math.max(0, ...v), lo = Math.min(0, ...v), T = 20, B = lo < 0 ? 40 : 24, y = x => T + (h - T - B) * (hi - x) / ((hi - lo) || 1), st = w / v.length, bw = Math.min(46, st - 3);
    return `<path d="M0 ${y(0)}H${w}" stroke="${C.mute}"/>` + v.map((x, i) => { const cx = st * (i + .5), a = y(Math.max(0, x)), b = y(Math.min(0, x)); return `<rect class="grow" style="animation-delay:${i * 25}ms;transform-origin:0 ${y(0)}px" x="${cx - bw / 2}" y="${a}" width="${bw}" height="${Math.max(1, b - a)}" rx="2" fill="${x < 0 ? C.dn : C.up}" ${hl < 0 || hl === i ? '' : 'opacity=".5"'} data-t="${esc(lab[i] + ': ' + fmt(x) + (note[i] ? '\n' + note[i] : ''))}"/>` + (st > 36 ? `<text x="${cx}" y="${x < 0 ? b + 14 : a - 5}" text-anchor="middle" class="${hl === i ? 's' : ''}">${sg(x, st > 50 ? 2 : 1).replace('+', '')}</text>` : '') + `<text x="${cx}" y="${h - 4}" text-anchor="middle" class="${hl === i ? 's' : ''}">${st > 30 ? lab[i] : lab[i][0]}</text>`; }).join('');
  });
}
export const spark = (c, up, w = 120, h = 34) => { if (!c?.length) return ''; const lo = Math.min(...c), hi = Math.max(...c), st = Math.max(1, Math.floor(c.length / 60)), p = c.filter((_, i) => i % st === 0 || i === c.length - 1), y = v => h - 3 - (h - 6) * (v - lo) / ((hi - lo) || 1), d = p.map((v, i) => `${(i / (p.length - 1 || 1) * w).toFixed(1)} ${y(v).toFixed(1)}`).join('L'), k = up ? C.up : C.dn; return `<svg class="sk" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="M${d}V${h}H0Z" fill="${k}" opacity=".14"/><path d="M${d}" fill="none" stroke="${k}" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`; };
export const ctx = (cv, w, h) => { const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return g; };
export const ramp = t => { const s = [[38, 42, 82], [74, 83, 160], [127, 141, 245], [222, 226, 255]], p = Math.max(0, Math.min(.9999, t)) * 3, i = p | 0, f = p - i; return `rgb(${s[i].map((a, k) => Math.round(a + (s[i + 1][k] - a) * f))})`; };

/* 3D surface on a 2D canvas: sorted back to front, sways slowly, and morphs when its data changes. */
export function surface(id) {
  const cv = $(id); let D, Z0, Z, t0 = 0, yaw = -.62, pit = .52, base = -.62, drag, idle = 0, vis = false, pts = [], last = 0;
  const draw = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!D || w < 40) return; const g = ctx(cv, w, h), { xl, yl, fmt } = D, ny = Z.length, nx = Z[0].length, fl = Z.flat(), lo = Math.min(...fl), hi = Math.max(...fl), s = Math.min((w - 90) / 2.75, h / 2.35), cs = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    const P = (x, y, z) => { const a = x * cs - y * sn, b = x * sn + y * cs; return [(w - 26) / 2 + s * a, h * .6 - s * (z * cp + b * sp), b * cp - z * sp]; }, X = i => i / (nx - 1) * 2 - 1, Yy = j => 1 - j / (ny - 1) * 2, Zz = v => (v - lo) / ((hi - lo) || 1) * .95;
    pts = Z.map((r, j) => r.map((v, i) => P(X(i), Yy(j), Zz(v))));
    const poly = (a, f, k) => { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (k) { g.strokeStyle = k; g.stroke(); } };
    g.lineWidth = 1; poly([P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0)], '#1b1e25', C.line);
    const q = []; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = [pts[j][i], pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]]; q.push([a, a[0][2] + a[1][2] + a[2][2] + a[3][2], (Z[j][i] + Z[j][i + 1] + Z[j + 1][i + 1] + Z[j + 1][i]) / 4]); }
    q.sort((a, b) => b[1] - a[1]); g.lineWidth = .6; for (const [a, , v] of q) poly(a, ramp((v - lo) / ((hi - lo) || 1)), 'rgba(15,17,21,.55)');
    if (D.edge !== false) { g.beginPath(); pts[ny - 1].forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.stroke(); }
    g.font = '13px ' + F; g.fillStyle = C.mute; const front = cs > 0 ? -1 : 1, side = sn < 0 ? 1 : -1, ev = Math.ceil(nx / (w < 460 ? 4 : 6)); g.textAlign = 'center';
    xl.forEach((t, i) => { if (i % ev && i !== nx - 1 || i !== nx - 1 && nx - 1 - i < ev * .7) return; const p = P(X(i), front * 1.13, 0); g.fillText(t, p[0], p[1] + 9); });
    g.textAlign = side * cs > 0 ? 'left' : 'right'; yl.forEach(([j, t]) => { const p = P(side * 1.1, Yy(j), 0); g.fillText(t, Math.min(p[0], g.textAlign === 'left' ? w - g.measureText(t).width - 2 : w), p[1] + 4); });
    g.textAlign = 'left'; g.fillStyle = C.ink; g.fillText('High ' + fmt(hi), 4, 16); g.fillStyle = C.mute; g.fillText('Low ' + fmt(lo), 4, 34);
  };
  const loop = t => { if (!vis) return; requestAnimationFrame(loop); if (t - last < 33) return; last = t; if (Z0) { const k = Math.max(0, Math.min(1, (t - t0) / 800)), e = 1 - (1 - k) ** 3; Z = D.Z.map((r, j) => r.map((v, i) => Z0[j][i] + (v - Z0[j][i]) * e)); if (k >= 1) { Z0 = null; Z = D.Z; } } if (!drag && !calm && t > idle) yaw = base + Math.sin((t - idle) / 5200) * .3; draw(); };
  cv.onpointerdown = e => { drag = [e.clientX, e.clientY, yaw, pit]; cv.setPointerCapture(e.pointerId); }; cv.onpointerup = cv.onpointercancel = () => { drag = null; base = yaw; idle = performance.now() + 5000; }; cv.onpointerleave = () => showTip();
  cv.onpointermove = e => { if (drag) { yaw = drag[2] - (e.clientX - drag[0]) * .009; if (e.pointerType === 'mouse') pit = Math.max(.15, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * .006)); showTip(); return; } pick(e); }; cv.addEventListener('click', e => { idle = performance.now() + 5000; base = yaw; pick(e); });
  const pick = e => { if (!D) return; idle = performance.now() + 2500; base = yaw; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = 700, k; pts.forEach((r, j) => r.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + p[2] * 40; if (d < m) { m = d; k = [j, i]; } })); showTip(k && D.read(...k), e.clientX, e.clientY); };
  return { set(d) { const o = D; D = d; if (!calm && Z && o && Z.length === d.Z.length && Z[0].length === d.Z[0].length) { Z0 = Z; t0 = performance.now(); } else if (!calm) { const lo = Math.min(...d.Z.flat()); Z0 = d.Z.map(r => r.map(() => lo)); t0 = performance.now(); Z = d.Z.map(r => r.map(() => lo + 1e-6)); } else Z = d.Z; if (calm) draw(); }, show() { if (calm) { draw(); return; } if (!vis) { vis = true; requestAnimationFrame(loop); } }, hide() { vis = false; }, draw };
}
