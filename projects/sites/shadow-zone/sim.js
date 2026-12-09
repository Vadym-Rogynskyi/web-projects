// Shadow Zone — seismic rays traced through a layered Earth (simplified PREM-like velocities).
// Rays bend with the velocity gradient and refract at the core boundaries (Snell's law);
// S waves stop at the liquid outer core. The shadow zones emerge from the physics.
const RE = 6371, RCMB = 3480, RICB = 1221;
const vP = (r) => r > RCMB ? 8.0 + 3.0 * (1 - Math.exp(-(RE - r) / 350)) + 2.7 * (RE - r) / (RE - RCMB) : r > RICB ? 10.3 - (10.3 - 8.0) * (r - RICB) / (RCMB - RICB) : 11.2 - 0.2 * r / RICB;
const vS = (r) => r > RCMB ? 4.5 + 1.6 * (1 - Math.exp(-(RE - r) / 350)) + 1.2 * (RE - r) / (RE - RCMB) : r > RICB ? 0 : 3.6;
const layer = (r) => r > RCMB ? 0 : r > RICB ? 1 : 2;

function trace(theta0, type) { // takeoff angle from vertical (rad), returns path [{x,y,t}]
  const v = type === 'P' ? vP : vS;
  let x = 0, y = RE - 1, dx = Math.sin(theta0), dy = -Math.cos(theta0), t = 0;
  const path = [{ x, y, t }], ds = 12; let core = false, inner = false;
  for (let i = 0; i < 4000; i++) {
    const r = Math.hypot(x, y), L = layer(r), vel = v(r);
    if (vel <= 0) break;
    // bend toward lower velocity: dir += ds * (-(∇v)/v)⊥
    const e = 2, gx = (v(Math.hypot(x + e, y)) - v(Math.hypot(x - e, y))) / (2 * e), gy = (v(Math.hypot(x, y + e)) - v(Math.hypot(x, y - e))) / (2 * e);
    if (layer(Math.hypot(x + e, y)) === L && layer(Math.hypot(x, y + e)) === L && layer(Math.hypot(x - e, y)) === L && layer(Math.hypot(x, y - e)) === L) {
      const dot = gx * dx + gy * dy; dx -= ds * (gx - dot * dx) / vel; dy -= ds * (gy - dot * dy) / vel;
      const n = Math.hypot(dx, dy); dx /= n; dy /= n;
    }
    let nx = x + dx * ds, ny = y + dy * ds; const nr = Math.hypot(nx, ny);
    if (nr < RCMB) core = true; if (nr < RICB + 30) inner = true;
    if (nr >= RE) { const f = (RE - r) / (nr - r); path.push({ x: x + dx * ds * f, y: y + dy * ds * f, t: t + ds * f / vel, out: true, core, inner }); return path; }
    const NL = layer(nr);
    if (NL !== L) { // refract at boundary
      const v2 = v((nr + r) / 2 + (NL > L ? -20 : 20));
      if (v2 <= 0) { path.push({ x: nx, y: ny, t: t + ds / vel, stop: true }); return path; }
      const nxr = nx / nr, nyr = ny / nr; // outward normal
      let cosi = -(dx * nxr + dy * nyr); const nrm = cosi < 0 ? [-nxr, -nyr] : [nxr, nyr]; cosi = Math.abs(cosi);
      const eta = v2 / vel, sin2t = eta * eta * (1 - cosi * cosi);
      if (sin2t > 1) { dx += 2 * cosi * nrm[0]; dy += 2 * cosi * nrm[1]; } // total internal reflection
      else { const cost = Math.sqrt(1 - sin2t); dx = eta * dx + (eta * cosi - cost) * nrm[0]; dy = eta * dy + (eta * cosi - cost) * nrm[1]; }
      const n = Math.hypot(dx, dy); dx /= n; dy /= n; nx = x + dx * ds; ny = y + dy * ds;
    }
    t += ds / vel; x = nx; y = ny; path.push({ x, y, t });
  }
  return path;
}

export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1, rays = [], clock = mode === 'poster' ? 99999 : 0, epi = 0, quakes = 1;
  function build() {
    rays = [];
    const n = Math.round(P.rays);
    for (let i = 1; i <= n; i++) { const a = (i / (n + 1)) * Math.PI * 0.5; for (const type of ['P', 'S']) { if (type === 'S' && !P.showS) continue; const p = trace(a, type); const end = p[p.length - 1]; rays.push({ type, p, end, dist: end.out ? (Math.atan2(end.x, end.y) * 180 / Math.PI) : null }); } }
  }
  build();
  const angDist = (r) => r.dist === null ? null : Math.abs(r.dist);
  let pArr = 0, sArr = 0, pShadow = [0, 0], sShadowFrom = 0;
  let lehmann = 0;
  function stats() { // dense sweep of takeoff angles, used only for the readouts
    const mantle = [], outer = [], S_ = []; lehmann = 0;
    const deg = (e) => Math.abs(Math.atan2(e.x, e.y) * 180 / Math.PI);
    for (let i = 1; i < 400; i++) { const a = (i / 400) * Math.PI * 0.5;
      const p = trace(a, 'P'), e = p[p.length - 1];
      if (e.out) { if (!e.core) mantle.push(deg(e)); else if (!e.inner) outer.push(deg(e)); }
      const q = trace(a, 'S'), f = q[q.length - 1]; if (f.out) S_.push(deg(f)); }
    pShadow = [Math.max(...mantle), Math.min(...outer)]; sShadowFrom = S_.length ? Math.max(...S_) : 0;
    for (let i = 1; i < 400; i++) { const e = trace((i / 400) * Math.PI * 0.5, 'P').pop(); if (e.out && e.inner && deg(e) > pShadow[0] && deg(e) < pShadow[1]) lehmann++; }
  }
  stats();
  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; },
    set(k, v) { P[k] = v; if (k === 'rays' || k === 'showS') build(); },
    action(a) { if (a === 'quake') { clock = 0; quakes++; epi = Math.random() * Math.PI * 2; } },
    pointer(px, py, down, kind) { if (kind === 'down') { const cx = W / 2, cy = H / 2; epi = Math.atan2(px * W - cx, -(py * H - cy)); clock = 0; quakes++; } },
    frame(t, dt) {
      clock += dt * P.speed * 60; // seconds of seismic time
      if (clock > 1500 && mode !== 'poster' && P.loop) { clock = 0; quakes++; epi += 0.9; }
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.fillStyle = '#0a0806'; x.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2, S = Math.min(W, H) * 0.44 / RE;
      // layers
      const ring = (r, c0, c1) => { const g = x.createRadialGradient(cx, cy, r * S * 0.2, cx, cy, r * S); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * S, 0, 7); x.fill(); };
      ring(RE, '#4a2a17', '#7a4a2a'); ring(RCMB, '#c4621c', '#e68a2e'); ring(RICB, '#ffe08a', '#ffc24b');
      x.strokeStyle = 'rgba(255,255,255,.15)'; x.lineWidth = 1; for (const r of [RE, RCMB, RICB]) { x.beginPath(); x.arc(cx, cy, r * S, 0, 7); x.stroke(); }
      x.save(); x.translate(cx, cy); x.rotate(epi);
      // shadow zone arcs (both sides)
      const arcAt = (a0, a1, col, rr) => { for (const sg of [1, -1]) { x.beginPath(); x.arc(0, 0, rr, -Math.PI / 2 + sg * a0 * Math.PI / 180, -Math.PI / 2 + sg * a1 * Math.PI / 180, sg < 0); x.strokeStyle = col; x.lineWidth = 7; x.stroke(); } };
      if (P.showS) arcAt(sShadowFrom, 180, 'rgba(90,170,255,.55)', RE * S + 16);
      arcAt(pShadow[0], pShadow[1], 'rgba(255,90,70,.8)', RE * S + 8);
      // rays (mirrored both sides), drawn up to current clock
      for (const ray of rays) {
        const col = ray.type === 'P' ? 'rgba(255,120,80,' : 'rgba(110,190,255,';
        for (const sg of [1, -1]) {
          x.beginPath(); let started = false, last = null;
          for (const q of ray.p) { if (q.t > clock) break; const px = sg * q.x * S, py = -q.y * S; if (!started) { x.moveTo(px, py); started = true; } else x.lineTo(px, py); last = [px, py, q]; }
          x.strokeStyle = col + '.55)'; x.lineWidth = 1.3; x.stroke();
          if (last && last[2] !== ray.p[ray.p.length - 1]) { x.beginPath(); x.arc(last[0], last[1], 3, 0, 7); x.fillStyle = col + '1)'; x.fill(); }
          if (last && last[2] === ray.end && ray.end.out) { x.beginPath(); x.arc(last[0], last[1], 4, 0, 7); x.fillStyle = col + '.95)'; x.fill(); }
        }
      }
      // epicentre
      const pulse = (t * 2) % 1; x.beginPath(); x.arc(0, -RE * S, 6 + pulse * 18, 0, 7); x.strokeStyle = `rgba(255,255,255,${1 - pulse})`; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(0, -RE * S, 5, 0, 7); x.fill();
      x.restore();
      // labels
      x.fillStyle = 'rgba(255,240,220,.75)'; x.font = '12px DM Mono, monospace'; x.textAlign = 'center';
      x.fillText('MANTLE', cx, cy - (RCMB + (RE - RCMB) / 2) * S * 0.55); x.fillText('OUTER CORE · LIQUID', cx, cy - (RICB + (RCMB - RICB) / 2) * S); x.fillStyle = '#4a2a00'; x.fillText('INNER CORE', cx, cy + 4);
      pArr = rays.filter((r) => r.type === 'P' && r.end.out && r.end.t <= clock).length; sArr = rays.filter((r) => r.type === 'S' && r.end.out && r.end.t <= clock).length;
    },
    readouts: () => [
      ['Time since quake', Math.floor(Math.min(clock, 9999) / 60) + ' min ' + Math.floor(Math.min(clock, 9999) % 60) + ' s'], ['P arrivals', pArr],
      ['S arrivals', P.showS ? sArr : 'hidden'], ['P shadow zone', `${pShadow[0].toFixed(0)}° – ${pShadow[1].toFixed(0)}°`],
      ['S shadow from', P.showS ? sShadowFrom.toFixed(0) + '°' : '—'], ['Lehmann arrivals', lehmann + ' in P shadow'],
    ],
  };
}
