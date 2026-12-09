// Firefly Sync — pulse-coupled oscillators (Mirollo–Strogatz style) in a 3D meadow.
export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1;
  let flies = [], flashes = 0, flashLog = [], syncSince = null, t0 = 0, simT = 0;
  const grass = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(n) {
    flies = [];
    for (let i = 0; i < n; i++) flies.push({ x: rnd(-1.4, 1.4), y: rnd(0.05, 0.9), z: rnd(0.6, 3.2), ph: Math.random(), f: 1, glow: 0, wx: Math.random() * 9, wy: Math.random() * 9 });
    syncSince = null; t0 = simT;
  }
  spawn(Math.round(P.count));
  for (let i = 0; i < 260; i++) grass.push({ u: Math.random(), h: rnd(0.04, 0.2), lean: rnd(-0.6, 0.6), z: Math.random() });
  let cam = 0, camT = 0;
  const sprite = document.createElement('canvas'); sprite.width = sprite.height = 128;
  { const sx = sprite.getContext('2d'), gr = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(240,255,170,1)'); gr.addColorStop(0.25, 'rgba(180,255,80,.6)'); gr.addColorStop(1, 'rgba(120,255,60,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128); }
  grass.sort((a, b) => a.z - b.z);
  function order() { // Kuramoto order parameter r = |mean e^{2πiφ}|
    let c = 0, s = 0; for (const f of flies) { c += Math.cos(f.ph * 6.283); s += Math.sin(f.ph * 6.283); }
    return Math.hypot(c, s) / flies.length;
  }
  let r = 0;
  if (mode === 'poster') { for (let i = 0; i < 3000; i++) step(1 / 60); }
  function step(dt) {
    simT += dt;
    const base = P.freq; // flashes per second
    const fired = [];
    for (const f of flies) {
      f.ph += dt * base * (1 + (f.wx % 1 - 0.5) * P.spread);
      if (f.ph >= 1) { f.ph -= 1; f.glow = 1; fired.push(f); flashes++; flashLog.push(simT); }
      f.glow *= Math.exp(-dt * 5);
      f.x += Math.sin(simT * 0.3 + f.wx) * dt * 0.02; f.y += Math.cos(simT * 0.25 + f.wy) * dt * 0.015;
    }
    // each flash nudges neighbours within the sight radius forward (excitatory coupling)
    const R2 = P.radius * P.radius;
    for (const a of fired) for (const b of flies) {
      if (b === a || b.ph === 0) continue;
      const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + ((a.z - b.z) * 0.6) ** 2;
      if (d2 < R2) b.ph = Math.min(0.999, b.ph + P.coupling * b.ph); // phase-advance grows with phase
    }
    while (flashLog.length && flashLog[0] < simT - 2) flashLog.shift();
    r = order();
    if (r > 0.95) { if (syncSince === null) syncSince = simT - t0; } else if (r < 0.7) syncSince = null;
  }
  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; },
    set(k, v) { P[k] = v; if (k === 'count') spawn(Math.round(v)); },
    action(a) { if (a === 'scatter') { flies.forEach((f) => (f.ph = Math.random())); syncSince = null; t0 = simT; } if (a === 'darken') flies.forEach((f) => (f.glow = 0)); },
    pointer(px, py, down, kind) {
      camT = (px - 0.5) * 0.6;
      if (kind === 'down') { flies.push({ x: (px - 0.5) * 2.6, y: 1 - py, z: 1.2, ph: 0.99, f: 1, glow: 0, wx: Math.random() * 9, wy: Math.random() * 9 }); }
    },
    frame(t, dt) {
      const sub = 4; for (let i = 0; i < sub; i++) step(dt / sub);
      cam += (camT - cam) * Math.min(1, dt * 2);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      // night sky gradient
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04060d'); g.addColorStop(0.55, '#0a1420'); g.addColorStop(1, '#0c1a12');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      // treeline silhouette
      x.fillStyle = '#040a08'; x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= 60; i++) { const u = i / 60; x.lineTo(u * W, H * (0.42 + 0.07 * Math.sin(u * 17 + 1) + 0.05 * Math.sin(u * 41) - cam * 0.02)); }
      x.lineTo(W, H); x.fill();
      // fireflies, far to near
      const sorted = flies.slice().sort((a, b) => b.z - a.z);
      const glowAll = sorted.reduce((s, f) => s + f.glow, 0) / Math.max(1, flies.length);
      if (glowAll > 0.05) { x.fillStyle = `rgba(190,255,90,${glowAll * 0.06})`; x.fillRect(0, 0, W, H); }
      x.globalCompositeOperation = 'lighter';
      for (const f of sorted) {
        const s = 1 / f.z, sx = W / 2 + (f.x - cam / f.z) * W * 0.42 * s * 1.6, sy = H * 0.98 - f.y * H * 0.62 * Math.min(1.4, s * 1.4) - H * 0.18 * (1 - s);
        const rad = (4 + f.glow * 38) * s * (W / 1200 + 0.4);
        const a = 0.08 + f.glow * 0.9;
        x.globalAlpha = Math.min(1, a); x.drawImage(sprite, sx - rad, sy - rad, rad * 2, rad * 2);
      }
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
      // foreground grass, batched into 4 depth bands
      for (let band = 0; band < 4; band++) {
        const z = (band + 0.5) / 4;
        x.strokeStyle = `rgb(${4 + z * 10 | 0},${14 + z * 16 | 0},${10 + z * 8 | 0})`; x.lineWidth = 1 + z * 2; x.beginPath();
        for (const b of grass) {
          if (Math.min(3, Math.floor(b.z * 4)) !== band) continue;
          const gx = b.u * W - cam * 40 * (1 + b.z), gy = H, h = b.h * H * (0.6 + b.z * 0.6);
          x.moveTo(gx, gy); x.quadraticCurveTo(gx + b.lean * h * 0.3, gy - h * 0.6, gx + b.lean * h * 0.6 + Math.sin(t + b.u * 20) * 3, gy - h);
        }
        x.stroke();
      }
    },
    readouts: () => [
      ['Synchrony r', (r * 100).toFixed(0) + '%'], ['State', r > 0.95 ? 'In sync' : r > 0.6 ? 'Locking in' : 'Scattered'],
      ['Fireflies', flies.length], ['Flashes / sec', (flashLog.length / 2).toFixed(1)],
      ['Time to sync', syncSince !== null ? syncSince.toFixed(1) + ' s' : '…'], ['Elapsed', (simT - t0).toFixed(0) + ' s'],
    ],
  };
}
