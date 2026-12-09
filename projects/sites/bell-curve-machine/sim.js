// Bell Curve Machine — a Galton board: each bead bounces left or right at every peg row.
export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1, rows = Math.round(P.rows), bins = new Array(rows + 1).fill(0), beads = [], total = 0, acc = 0;
  const reset = () => { rows = Math.round(P.rows); bins = new Array(rows + 1).fill(0); beads = []; total = 0; };
  const drop = () => { const path = []; let k = 0; for (let r = 0; r < rows; r++) { const right = Math.random() < P.bias; path.push(right); if (right) k++; } beads.push({ path, k, t: 0, hue: Math.random() }); };
  const instant = (n) => { for (let i = 0; i < n; i++) { let k = 0; for (let r = 0; r < rows; r++) if (Math.random() < P.bias) k++; bins[k]++; total++; } };
  if (mode === 'poster') instant(2600);
  function stats() {
    let m = 0, v = 0; if (!total) return { m: 0, sd: 0 };
    bins.forEach((c, k) => (m += c * k)); m /= total; bins.forEach((c, k) => (v += c * (k - m) ** 2)); v /= total; return { m, sd: Math.sqrt(v) };
  }
  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; },
    set(k, v) { P[k] = v; if (k === 'rows' || k === 'bias') reset(); },
    action(a) { if (a === 'reset') reset(); if (a === 'burst') for (let i = 0; i < 120; i++) setTimeout(drop, i * 12); if (a === 'thousand') instant(1000); },
    pointer(px, py, down, kind) { if (kind === 'down') for (let i = 0; i < 20; i++) setTimeout(drop, i * 25); },
    frame(t, dt) {
      acc += dt * P.rate; while (acc >= 1) { drop(); acc -= 1; }
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.fillStyle = '#f7f5f0'; x.fillRect(0, 0, W, H);
      // grid paper
      x.strokeStyle = 'rgba(30,60,120,.06)'; x.lineWidth = 1; for (let gx = 0; gx < W; gx += 24) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); } for (let gy = 0; gy < H; gy += 24) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
      const top = H * 0.08, pegH = H * 0.42, binTop = top + pegH + H * 0.04, binBot = H * 0.95;
      const cx = W / 2, sp = Math.min(W * 0.9 / (rows + 1), pegH / rows * 1.25), dy = pegH / rows;
      // pegs
      for (let r = 0; r < rows; r++) for (let i = 0; i <= r; i++) { const px = cx + (i - r / 2) * sp, py = top + (r + 0.5) * dy; x.beginPath(); x.arc(px, py, Math.max(2, sp * 0.09), 0, 7); x.fillStyle = '#1d2b4f'; x.fill(); }
      // funnel
      x.strokeStyle = '#1d2b4f'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - sp * 1.6, top - H * 0.05); x.lineTo(cx - sp * 0.4, top); x.moveTo(cx + sp * 1.6, top - H * 0.05); x.lineTo(cx + sp * 0.4, top); x.stroke();
      // bins
      const maxC = Math.max(1, ...bins); const bw = sp;
      const left = cx - (rows / 2) * sp;
      for (let k = 0; k <= rows; k++) {
        const bx = left + k * sp, hgt = (bins[k] / maxC) * (binBot - binTop) * 0.92;
        const g = x.createLinearGradient(0, binBot - hgt, 0, binBot); g.addColorStop(0, '#ff5a36'); g.addColorStop(1, '#f2a541');
        x.fillStyle = g; x.fillRect(bx - bw * 0.42, binBot - hgt, bw * 0.84, hgt);
        x.strokeStyle = 'rgba(29,43,79,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(bx - bw / 2, binTop); x.lineTo(bx - bw / 2, binBot); x.stroke();
        if (rows <= 16) { x.fillStyle = '#1d2b4f'; x.font = '11px DM Mono, monospace'; x.textAlign = 'center'; x.fillText(k, bx, binBot + 14); }
      }
      x.strokeStyle = '#1d2b4f'; x.lineWidth = 2; x.beginPath(); x.moveTo(left - sp, binBot); x.lineTo(left + (rows + 1) * sp, binBot); x.stroke();
      // theoretical normal curve, scaled to the tallest expected bin
      const mu = rows * P.bias, sd = Math.sqrt(rows * P.bias * (1 - P.bias));
      if (total > 20 && sd > 0) {
        const peak = total / (sd * Math.sqrt(2 * Math.PI));
        x.beginPath(); for (let i = 0; i <= 200; i++) { const kk = -0.5 + (rows + 1) * i / 200, y = total * Math.exp(-((kk - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)); const px = left + kk * sp, py = binBot - (y / maxC) * (binBot - binTop) * 0.92; i ? x.lineTo(px, py) : x.moveTo(px, py); }
        x.strokeStyle = '#1d2b4f'; x.lineWidth = 2.5; x.setLineDash([7, 5]); x.stroke(); x.setLineDash([]);
        x.fillStyle = '#1d2b4f'; x.font = '600 12px DM Mono, monospace'; x.textAlign = 'left'; x.fillText('normal curve  μ = ' + mu.toFixed(1) + '  σ = ' + sd.toFixed(2), left - sp * 0.5, binTop - 8);
        void peak;
      }
      // beads in flight
      const speed = P.speed;
      for (const b of beads) {
        b.t += dt * speed * 6;
        const r = Math.floor(b.t), f = b.t - r;
        let k = 0; for (let i = 0; i < Math.min(r, rows); i++) if (b.path[i]) k++;
        let bx, by;
        if (r < rows) { const dir = b.path[r] ? 0.5 : -0.5; const x0 = cx + (k - r / 2) * sp; bx = x0 + dir * sp * f; by = top + (r + f) * dy - Math.sin(f * Math.PI) * dy * 0.35; }
        else { bx = left + b.k * sp; by = binTop + (b.t - rows) * (binBot - binTop) * 1.2; if (by >= binBot - (bins[b.k] / maxC) * (binBot - binTop) * 0.92) { b.done = true; bins[b.k]++; total++; continue; } }
        x.beginPath(); x.arc(bx, by, Math.max(2.5, sp * 0.16), 0, 7); x.fillStyle = `hsl(${200 + b.hue * 40},70%,${35 + b.hue * 15}%)`; x.fill();
      }
      beads = beads.filter((b) => !b.done);
    },
    readouts: () => { const s = stats(), mu = rows * P.bias, sd = Math.sqrt(rows * P.bias * (1 - P.bias)); return [['Beads landed', total], ['In flight', beads.length], ['Sample mean', s.m.toFixed(2)], ['Theory mean', mu.toFixed(2)], ['Sample σ', s.sd.toFixed(2)], ['Theory σ', sd.toFixed(2)]]; },
  };
}
