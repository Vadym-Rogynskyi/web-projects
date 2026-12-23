// Moving Parts: the lab under each machine. Controls on one side, live charts on the other.
import { $, el, makeUI, clamp } from './stage.js';
const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
export const fmt = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const nice = (a, b, n) => { const s = (b - a) / n, p = 10 ** Math.floor(Math.log10(s)), k = s / p, st = (k < 1.5 ? 1 : k < 3 ? 2 : k < 7 ? 5 : 10) * p, o = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6; v += st) o.push(Math.abs(v) < st * 1e-9 ? 0 : v); return o; };
export function createLab() {
  const root = $('#lab'), ctl = $('.lab-ctl', root), rd = $('.lab-read', root), charts = $('.lab-charts', root), ui = makeUI(ctl, rd), all = []; let live = null, seen = false, last = 0;
  const font = css('--text') || 'system-ui';
  /* chart(title, note, height, draw): draw gets a plotting helper sized to the box, and runs again on resize, hover and refresh() */
  ui.chart = (title, note, H, draw, o = {}) => {
    const f = el('figure', 'chart' + (o.wide ? ' wide' : '')), cap = el('figcaption', '', `<b>${title}</b><span>${note}</span>`), c = el('canvas'); f.append(cap, c); charts.append(f); c.setAttribute('role', 'img'); c.setAttribute('aria-label', title + '. ' + note); const g = c.getContext('2d'); let hover = null, box = null;
    const P = { g, ink: css('--ink') || '#111', soft: css('--soft') || '#555', rule: css('--line'), hot: css('--hot'),
      axes({ x: [x0, x1], y: [y0, y1], xl = '', yl = '', xf = v => fmt(v, 0), yf = v => fmt(v, 0), xn = Math.max(3, Math.min(7, P.w / 90)), yn = 4, xt, yt, left = 48, bottom = 40, top = 12, right = 14, grid = true }) { if (P.w < 430 && top >= 26) top += 18;
        box = { l: left, t: top, r: P.w - right, b: P.h - bottom, x0, x1, y0, y1 }; const X = v => box.l + (v - x0) / (x1 - x0) * (box.r - box.l), Y = v => box.b - (v - y0) / (y1 - y0) * (box.b - box.t); g.font = `13px ${font}`; g.lineWidth = 1; g.strokeStyle = P.rule; g.fillStyle = P.soft; g.textBaseline = 'middle';
        (yt || nice(y0, y1, yn)).forEach(v => { if (grid) { g.beginPath(); g.moveTo(box.l, Y(v)); g.lineTo(box.r, Y(v)); g.stroke(); } g.textAlign = 'right'; g.fillText(yf(v), box.l - 7, Y(v)); }); g.textAlign = 'center'; (xt || nice(x0, x1, xn)).forEach(v => g.fillText(xf(v), X(v), box.b + 13)); if (xl) g.fillText(xl, (box.l + box.r) / 2, P.h - 8); if (yl) { g.save(); g.translate(9, (box.t + box.b) / 2); g.rotate(-Math.PI / 2); g.fillText(yl, 0, 0); g.restore(); }
        return Object.assign(P, { X, Y, box }); },
      line(pts, color, w = 2.5, dash) { g.save(); if (box) { g.beginPath(); g.rect(box.l - 1, box.t - 3, box.r - box.l + 2, box.b - box.t + 6); g.clip(); } g.strokeStyle = color; g.lineWidth = w; g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(P.X(x), P.Y(y)) : g.moveTo(P.X(x), P.Y(y))); g.stroke(); g.restore(); },
      area(pts, color, base = 0) { g.fillStyle = color; g.beginPath(); g.moveTo(P.X(pts[0][0]), P.Y(base)); pts.forEach(([x, y]) => g.lineTo(P.X(x), P.Y(y))); g.lineTo(P.X(pts[pts.length - 1][0]), P.Y(base)); g.fill(); },
      band(lo, hi, color) { g.fillStyle = color; g.beginPath(); lo.forEach(([x, y], i) => i ? g.lineTo(P.X(x), P.Y(y)) : g.moveTo(P.X(x), P.Y(y))); [...hi].reverse().forEach(([x, y]) => g.lineTo(P.X(x), P.Y(y))); g.fill(); },
      dot(x, y, color, r = 5) { g.fillStyle = color; g.beginPath(); g.arc(P.X(x), P.Y(y), r, 0, 7); g.fill(); },
      vline(x, color, w = 2) { g.fillStyle = color; g.fillRect(P.X(x) - w / 2, box.t, w, box.b - box.t); },
      text(t, x, y, color = P.ink, align = 'left', size = 13, weight = 500) { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); },
      legend(items, x = box ? box.l + 6 : 0, y = 10) { g.font = `500 13px ${font}`; let cx = x; items.forEach(([t, c]) => { const w = g.measureText(t).width + 30; if (cx + w > P.w && cx > x) { cx = x; y += 18; } g.fillStyle = c; g.fillRect(cx, y - 5, 14, 10); g.fillStyle = P.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, cx + 19, y); cx += w; }); },
      tip(lines, px, py) { g.font = `500 13px ${font}`; const w = Math.max(...lines.map(t => g.measureText(t).width)) + 16, h = lines.length * 18 + 8, x = clamp(px + 12, 2, P.w - w - 2), y = clamp(py - h - 8, 2, P.h - h - 2); g.fillStyle = P.ink; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); g.fillStyle = css('--tip') || '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; lines.forEach((t, i) => g.fillText(t, x + 8, y + 13 + i * 18)); },
      get hover() { return hover && box && hover.x >= box.l && hover.x <= box.r ? { ...hover, vx: box.x0 + (hover.x - box.l) / (box.r - box.l) * (box.x1 - box.x0), vy: box.y0 + (box.b - hover.y) / (box.b - box.t) * (box.y1 - box.y0) } : null; }, get raw() { return hover; } };
    const run = () => { const w = c.clientWidth; if (!w) return; const k = Math.min(2, devicePixelRatio || 1), h = typeof H === 'function' ? H(w) : H; if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } c.style.height = h + 'px'; P.w = w; P.h = h; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); box = null; draw(P); };
    const mv = ev => { const r = c.getBoundingClientRect(); hover = { x: ev.clientX - r.left, y: ev.clientY - r.top }; run(); o.move && o.move(hover, P, ev); }; c.addEventListener('pointermove', mv); c.addEventListener('pointerdown', ev => { mv(ev); o.down && o.down(hover, P, ev); }); c.addEventListener('pointerleave', () => { hover = null; run(); });
    new ResizeObserver(run).observe(f); all.push(run); return run;
  };
  ui.node = n => { ctl.append(n); return n; }; ui.panel = (title, note, wide) => { const f = el('figure', 'chart' + (wide ? ' wide' : '')); f.append(el('figcaption', '', `<b>${title}</b><span>${note}</span>`)); charts.append(f); return f; };
  ui.refresh = () => all.forEach(f => f()); ui.onLive = f => { live = f; };
  new IntersectionObserver(([x]) => { seen = x.isIntersecting; last = 0; if (seen) { ui.refresh(); requestAnimationFrame(loop); } }, { rootMargin: '80px' }).observe(root); let running = false;
  function loop(t) { if (running) return; running = true; const go = now => { if (!seen) { running = false; return; } if (!document.hidden && live) live(last ? Math.min(.05, (now - last) / 1000) : .016); last = now; requestAnimationFrame(go); }; go(t); }
  document.fonts.ready.then(ui.refresh); window.__lab = ui; ui.tick = dt => live && live(dt); return ui;
}
