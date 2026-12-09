// Golden Angle — Vogel's phyllotaxis model: seed n sits at angle n·θ, radius c·√n.
const PHI_ANGLE = 360 * (1 - 1 / ((1 + Math.sqrt(5)) / 2)); // 137.5077…°
function convergents(x, n = 8) { // continued-fraction convergents of x (fraction of a turn)
  const out = []; let a = x, h1 = 1, h0 = 0, k1 = 0, k0 = 1;
  for (let i = 0; i < n; i++) {
    const ai = Math.floor(a); const h = ai * h1 + h0, k = ai * k1 + k0;
    out.push([h, k]); h0 = h1; h1 = h; k0 = k1; k1 = k;
    const f = a - ai; if (f < 1e-9) break; a = 1 / f;
  }
  return out;
}
export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1, count = mode === 'poster' ? P.seeds : 0, wob = 0, spin = 0;
  let theta = P.angle;
  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; },
    set(k, v) { P[k] = v; if (k === 'seeds') count = Math.min(count, v); },
    action(a) { if (a === 'golden') P.angle = PHI_ANGLE; if (a === 'regrow') count = 0; if (a === 'sweep') P.sweep = P.sweep ? 0 : 1; },
    pointer(px, py, down) { if (down) P.angle = 137.3 + px * 0.42; },
    frame(t, dt) {
      if (count < P.seeds) count = Math.min(P.seeds, count + dt * P.seeds * 0.35);
      if (P.sweep) { P.angle = PHI_ANGLE + Math.sin(t * 0.25) * 0.9; }
      theta += (P.angle - theta) * Math.min(1, dt * 4);
      spin += dt * 0.03;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, '#fbf3df'); g.addColorStop(1, '#efe2c3'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const n = Math.floor(count), Rmax = Math.min(W, H) * 0.46, c = Rmax / Math.sqrt(Math.max(1, P.seeds));
      const cx = W / 2, cy = H / 2;
      // petals behind the head
      if (P.petals) {
        for (let i = 0; i < 34; i++) {
          const a = i * PHI_ANGLE * Math.PI / 180 + spin, r0 = Rmax * 0.98;
          x.save(); x.translate(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.rotate(a);
          x.fillStyle = i % 2 ? '#f2b705' : '#f6c626'; x.beginPath(); x.ellipse(Rmax * 0.12, 0, Rmax * 0.17, Rmax * 0.05, 0, 0, 7); x.fill(); x.restore();
        }
      }
      const th = theta * Math.PI / 180;
      const hl = P.highlight; // parastichy family to highlight
      for (let i = n - 1; i >= 0; i--) {
        const r = c * Math.sqrt(i + 0.5), a = i * th + spin;
        const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
        const q = i / Math.max(1, P.seeds);
        const size = c * 0.48 * (0.75 + 0.35 * q);
        let col;
        if (hl > 0 && i % hl === 0) col = '#c1121f';
        else { const l = 18 + q * 22; col = `hsl(${28 + q * 18}, ${60 - q * 10}%, ${l}%)`; }
        x.beginPath(); x.arc(px, py, size, 0, 7); x.fillStyle = col; x.fill();
        if (size > 3) { x.beginPath(); x.arc(px - size * 0.3, py - size * 0.3, size * 0.35, 0, 7); x.fillStyle = 'rgba(255,240,200,.18)'; x.fill(); }
      }
      wob = t;
    },
    readouts: () => {
      const frac = theta / 360; const conv = convergents(frac < 0.5 ? frac : 1 - frac, 10).map((c) => c[1]).filter((k) => k > 2 && k < 300);
      const target = Math.sqrt(2.2 * Math.max(1, count)); const j = conv.findIndex((k) => k >= target);
      const spirals = j > 0 ? [conv[j - 1], conv[j]] : [];
      const off = theta - PHI_ANGLE;
      return [['Divergence angle', theta.toFixed(3) + '°'], ['From golden', (off >= 0 ? '+' : '') + off.toFixed(3) + '°'], ['Seeds', Math.floor(count)], ['Visible spirals', spirals.length === 2 ? `${spirals[0]} & ${spirals[1]}` : '—'], ['Highlight every', P.highlight > 0 ? P.highlight + ' seeds' : 'off'], ['Packing', Math.abs(off) < 0.05 ? 'Optimal, no gaps' : Math.abs(off) < 0.5 ? 'Small gaps' : 'Spokes and gaps']];
    },
  };
}
