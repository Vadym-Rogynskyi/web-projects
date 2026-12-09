// Waggle — a honeybee dance decoder. Dance angle = flower bearing − sun azimuth; waggle time grows with distance.
import { solar } from '../kit/sun.js';
const LAT = 35.73, LON = -81.34; // Hickory, NC

export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1, t0 = 0;
  // simulated day: hour of day for today's date, auto-advancing
  const today = new Date(); let hour = mode === 'poster' ? 10.5 : P.hour;
  let sun = { az: 180, alt: 30 }, danceT = 0, runs = 0;
  const followers = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2, r: 0, jitter: Math.random() * 9 }));
  const recruits = Array.from({ length: 14 }, () => ({ p: Math.random(), off: (Math.random() - 0.5) * 0.06, sp: 0.06 + Math.random() * 0.05 }));
  const comb = document.createElement('canvas'), cx2 = comb.getContext('2d');
  function paintComb(w, h) {
    comb.width = w; comb.height = h; const r = 18, hx = r * Math.sqrt(3);
    cx2.fillStyle = '#c98a1a'; cx2.fillRect(0, 0, w, h);
    for (let row = -1; row < h / (r * 1.5) + 1; row++) for (let col = -1; col < w / hx + 1; col++) {
      const cx = col * hx + (row % 2 ? hx / 2 : 0), cy = row * r * 1.5;
      cx2.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; cx2.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5)); } cx2.closePath();
      const capped = Math.random() < 0.35; const g = cx2.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, r);
      g.addColorStop(0, capped ? '#f3cf78' : '#ffd36a'); g.addColorStop(1, capped ? '#d9a441' : '#a8650c'); cx2.fillStyle = g; cx2.fill();
      cx2.strokeStyle = 'rgba(120,70,8,.55)'; cx2.lineWidth = 2; cx2.stroke();
    }
  }
  function bee(px, py, ang, s, wag, alpha = 1) {
    x.save(); x.translate(px, py); x.rotate(ang); x.globalAlpha = alpha;
    x.fillStyle = 'rgba(230,240,255,.55)'; x.beginPath(); x.ellipse(-2 * s, -6 * s, 7 * s, 3.5 * s, -0.5 + Math.sin(wag * 40) * 0.2, 0, 7); x.ellipse(-2 * s, 6 * s, 7 * s, 3.5 * s, 0.5 - Math.sin(wag * 40) * 0.2, 0, 7); x.fill();
    x.fillStyle = '#2a1a06'; x.beginPath(); x.ellipse(-6 * s, 0, 9 * s, 5.5 * s, 0, 0, 7); x.fill();
    x.fillStyle = '#f2b51c'; for (let i = 0; i < 3; i++) { x.fillRect((-13 + i * 5) * s, -5 * s, 2.4 * s, 10 * s); }
    x.fillStyle = '#3b2608'; x.beginPath(); x.arc(5 * s, 0, 4.5 * s, 0, 7); x.fill(); x.beginPath(); x.arc(10 * s, 0, 3.2 * s, 0, 7); x.fill();
    x.restore(); x.globalAlpha = 1;
  }
  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; paintComb(Math.ceil(w / 2) + 40, h + 40); },
    set(k, v) { P[k] = v; if (k === 'hour') hour = v; },
    action(a) { if (a === 'now') { const n = new Date(); hour = n.getHours() + n.getMinutes() / 60; } if (a === 'random') { P.bearing = Math.round(Math.random() * 360); P.distance = Math.round(200 + Math.random() * 3000); } },
    pointer(px, py, down, kind) {
      if (down && px > 0.5) { // click the map to place the flower patch
        const mx = 0.75 * W, my = 0.52 * H, dx = px * W - mx, dy = py * H - my;
        P.bearing = ((Math.atan2(dx, -dy) * 180 / Math.PI) + 360) % 360; P.distance = Math.min(4000, Math.max(30, Math.hypot(dx, dy) / (Math.min(W / 2, H) * 0.42) * 4000));
      }
    },
    frame(t, dt) {
      hour += dt * P.lapse / 60; if (hour > 19.5) hour = 6.5;
      const d = new Date(today); d.setHours(Math.floor(hour), (hour % 1) * 60, 0, 0);
      sun = solar(d, LAT, LON);
      const danceAngle = ((P.bearing - sun.az) % 360 + 360) % 360; // clockwise from straight up
      const round = P.distance < 100;
      const waggleDur = Math.max(0.25, P.distance / 1000); // ~1 s per km (varies by colony)
      danceT += dt;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      // ---- left: the comb ----
      const LW = W / 2; x.save(); x.beginPath(); x.rect(0, 0, LW, H); x.clip();
      x.drawImage(comb, -20, -20);
      const vg = x.createRadialGradient(LW / 2, H / 2, 40, LW / 2, H / 2, Math.max(LW, H) * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,20,0,.55)'); x.fillStyle = vg; x.fillRect(0, 0, LW, H);
      const cx = LW / 2, cy = H / 2, s = Math.min(LW, H) / 330;
      // gravity reference
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.setLineDash([6, 6]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, cy + 150 * s); x.lineTo(cx, cy - 160 * s); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#fff'; x.font = `600 ${12 * Math.max(1, s)}px DM Mono, monospace`; x.textAlign = 'center'; x.fillText('UP = TOWARD THE SUN', cx, cy - 168 * s);
      // dance path
      let bx, by, bang, wag = 0;
      const L = 110 * s, th = danceAngle * Math.PI / 180;
      const ux = Math.sin(th), uy = -Math.cos(th);
      if (round) {
        const a = danceT * 3.2 * (Math.floor(danceT / 2) % 2 ? -1 : 1); bx = cx + Math.cos(a) * 40 * s; by = cy + Math.sin(a) * 40 * s; bang = a + Math.PI / 2;
      } else {
        const ret = 1.4, cyc = waggleDur + ret, ph = danceT % (cyc * 2), side = ph > cyc ? -1 : 1, q = ph % cyc;
        if (q < waggleDur) { // waggle run: straight line with side-to-side shake
          const f = q / waggleDur, z = Math.sin(q * 2 * Math.PI * 13) * 7 * s;
          bx = cx + ux * (-L / 2 + L * f) + -uy * z; by = cy + uy * (-L / 2 + L * f) + ux * z; bang = th - Math.PI / 2; wag = q;
          if (q < dt * 1.5) runs++;
        } else { // return loop alternating sides
          const f = (q - waggleDur) / ret, a = Math.PI * f;
          const ox = cx + ux * 0, oy = cy + uy * 0; const rr = L / 2;
          const lx = Math.cos(a) * rr, ly = Math.sin(a) * rr * 0.75 * side;
          bx = ox + ux * lx + -uy * ly; by = oy + uy * lx + ux * ly; bang = th - Math.PI / 2 + Math.PI + a * side * -1;
        }
        // ghost of the waggle run
        x.strokeStyle = 'rgba(255,248,220,.55)'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(cx - ux * L / 2, cy - uy * L / 2); x.lineTo(cx + ux * L / 2, cy + uy * L / 2); x.stroke();
        x.beginPath(); x.arc(cx, cy, 160 * s, -Math.PI / 2, -Math.PI / 2 + th, th < 0); x.strokeStyle = '#fff6d6'; x.lineWidth = 2; x.stroke();
      }
      for (const f of followers) { const a = f.a + Math.sin(t * 0.7 + f.jitter) * 0.2, r = 60 * s + Math.sin(t + f.jitter) * 6; const fx = bx + Math.cos(a) * r, fy = by + Math.sin(a) * r; bee(fx, fy, Math.atan2(by - fy, bx - fx), s * 0.95, t + f.jitter, 0.9); }
      bee(bx, by, bang, s * 1.15, wag);
      x.restore();
      // ---- right: the meadow map ----
      x.save(); x.beginPath(); x.rect(LW, 0, W - LW, H); x.clip();
      const mg = x.createLinearGradient(LW, 0, W, H); mg.addColorStop(0, '#dfe8c2'); mg.addColorStop(1, '#c4d39c'); x.fillStyle = mg; x.fillRect(LW, 0, W - LW, H);
      const mx = 0.75 * W, my = 0.52 * H, Rm = Math.min(LW, H) * 0.42;
      for (let r = 1; r <= 4; r++) { x.beginPath(); x.arc(mx, my, Rm * r / 4, 0, 7); x.strokeStyle = 'rgba(60,80,30,.22)'; x.lineWidth = 1; x.stroke(); x.fillStyle = 'rgba(60,80,30,.6)'; x.font = '11px DM Mono, monospace'; x.fillText(r + ' km', mx + Rm * r / 4 - 16, my - 4); }
      x.fillStyle = 'rgba(60,80,30,.7)'; x.font = '600 13px DM Mono, monospace'; x.textAlign = 'center'; x.fillText('N', mx, my - Rm - 10);
      // sun direction
      const sa = sun.az * Math.PI / 180, sx = mx + Math.sin(sa) * (Rm + 2), sy = my - Math.cos(sa) * (Rm + 2);
      x.setLineDash([4, 6]); x.strokeStyle = 'rgba(217,119,6,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(mx, my); x.lineTo(sx, sy); x.stroke(); x.setLineDash([]);
      const sg = x.createRadialGradient(sx, sy, 0, sx, sy, 26); sg.addColorStop(0, sun.alt > 0 ? '#fff4b0' : '#999'); sg.addColorStop(0.4, sun.alt > 0 ? '#ffb703' : '#777'); sg.addColorStop(1, 'rgba(255,183,3,0)'); x.fillStyle = sg; x.beginPath(); x.arc(sx, sy, 26, 0, 7); x.fill();
      // flower patch
      const fa = P.bearing * Math.PI / 180, fd = Math.min(1, P.distance / 4000) * Rm, fx = mx + Math.sin(fa) * fd, fy = my - Math.cos(fa) * fd;
      for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 4 + (i % 5) * 3; x.fillStyle = ['#e84393', '#a55eea', '#ff7675', '#fdcb6e'][i % 4]; x.beginPath(); x.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, 4.5, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(42,26,6,.55)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(mx, my); x.lineTo(fx, fy); x.stroke();
      for (const r of recruits) { r.p = (r.p + dt * r.sp) % 1; const px = mx + (fx - mx) * r.p - Math.cos(fa) * r.off * Rm, py = my + (fy - my) * r.p - Math.sin(fa) * r.off * Rm; bee(px, py, fa - Math.PI / 2, 0.45, t * 3 + r.off * 50); }
      // hive
      x.fillStyle = '#8a5a12'; x.beginPath(); x.roundRect(mx - 14, my - 12, 28, 24, 5); x.fill(); x.fillStyle = '#f2c14e'; x.fillRect(mx - 12, my - 4, 24, 3); x.fillRect(mx - 12, my + 3, 24, 3);
      x.restore();
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(LW - 1, 0, 2, H);
    },
    readouts: () => {
      const da = ((P.bearing - sun.az) % 360 + 360) % 360;
      const hh = Math.floor(hour), mm = Math.floor((hour % 1) * 60);
      return [['Time of day', `${(hh % 12) || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'a.m.' : 'p.m.'}`], ['Sun azimuth', sun.az.toFixed(0) + '°'],
        ['Flower bearing', P.bearing.toFixed(0) + '°'], ['Dance angle', P.distance < 100 ? 'Round dance' : (da > 180 ? da - 360 : da).toFixed(0) + '° from up'],
        ['Distance', P.distance >= 1000 ? (P.distance / 1000).toFixed(2) + ' km' : Math.round(P.distance) + ' m'], ['Waggle run', P.distance < 100 ? '—' : Math.max(0.25, P.distance / 1000).toFixed(2) + ' s']];
    },
  };
}
