// Lightning — stepped leaders grow branch by branch, then the return stroke lights the sky.
export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let bolts = [], flash = 0, strikes = 0, lastDist = null, thunderAt = null, thunderIn = null, timer = 1.5, simT = 0;
  const rain = Array.from({ length: 420 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.6, 1.4) }));
  // pre-render clouds
  const clouds = document.createElement('canvas'); const cx = clouds.getContext('2d');
  function paintClouds() {
    clouds.width = 800; clouds.height = 300; cx.clearRect(0, 0, 800, 300);
    for (let i = 0; i < 160; i++) {
      const u = Math.random() * 800, v = Math.random() * 170, r = rnd(30, 110);
      const g = cx.createRadialGradient(u, v, 0, u, v, r); const l = rnd(26, 46);
      g.addColorStop(0, `rgba(${l},${l + 4},${l + 14},.55)`); g.addColorStop(1, 'rgba(20,24,34,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(u, v, r, 0, 7); cx.fill();
    }
  }
  paintClouds();
  const city = Array.from({ length: 70 }, (_, i) => ({ x: i / 70, w: rnd(0.008, 0.016), h: rnd(0.02, 0.09), lit: Array.from({ length: 6 }, () => Math.random() > 0.6) }));

  function makeBolt(sx) {
    const startX = sx ?? rnd(0.15, 0.85);
    const segs = []; const tips = [{ x: startX, y: 0.22, parent: -1, main: true, gen: 0 }];
    let grounded = null, guard = 0;
    const step = 0.012;
    // grow all tips stepwise; the main channel is biased downward
    const frames = [];
    while (!grounded && guard++ < 400) {
      const add = [];
      for (const tp of tips) {
        if (tp.dead) continue;
        const ang = Math.PI / 2 + rnd(-0.9, 0.9) * (tp.main ? 0.75 : 1.1) + (tp.main ? 0 : tp.bias || 0);
        const nx = tp.x + Math.cos(ang) * step * rnd(0.6, 1.4) * (H / W), ny = tp.y + Math.sin(ang) * step * rnd(0.6, 1.4);
        segs.push({ x1: tp.x, y1: tp.y, x2: nx, y2: ny, main: tp.main, gen: tp.gen, k: frames.length });
        tp.x = nx; tp.y = ny;
        if (ny >= 0.9) { if (tp.main) grounded = { x: nx, y: 0.9 }; else tp.dead = true; }
        if (!tp.main && Math.random() < 0.06 + tp.gen * 0.03) tp.dead = true;
        if (Math.random() < P.branch * (tp.main ? 0.12 : 0.05) && tips.length < 60) add.push({ x: nx, y: ny, main: false, gen: tp.gen + 1, bias: rnd(-0.8, 0.8) });
      }
      tips.push(...add); frames.push(segs.length);
    }
    // mark the main channel
    return { segs, frames, grown: 0, life: 0, phase: 'leader', strokes: Math.random() < 0.5 ? 2 + Math.floor(Math.random() * 3) : 1, x: grounded ? grounded.x : startX };
  }
  function trigger(sx) {
    bolts.push(makeBolt(sx)); strikes++;
    lastDist = P.distance * rnd(0.7, 1.3);
    thunderAt = simT + lastDist / 0.343; // sound ~343 m/s → km/0.343 s
  }
  if (mode === 'poster') { const b = makeBolt(0.52); b.grown = b.segs.length; b.phase = 'stroke'; b.life = 0.02; bolts.push(b); flash = 0.9; const b2 = makeBolt(0.24); b2.grown = b2.segs.length; b2.phase = 'stroke'; b2.life = 0.08; bolts.push(b2); }

  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; },
    set(k, v) { P[k] = v; },
    action(a) { if (a === 'strike') trigger(); if (a === 'storm') { for (let i = 0; i < 4; i++) setTimeout(() => trigger(), i * 350); } },
    pointer(px, py, down, kind) { if (kind === 'down') trigger(px); },
    frame(t, dt) {
      simT += dt;
      timer -= dt * P.rate;
      if (timer <= 0 && mode !== 'poster') { trigger(); timer = rnd(2, 7); }
      thunderIn = thunderAt !== null ? Math.max(0, thunderAt - simT) : null;
      // update bolts
      if (mode !== 'poster') for (const b of bolts) {
        if (b.phase === 'leader') { b.grown += dt * 2600; if (b.grown >= b.segs.length) { b.grown = b.segs.length; b.phase = 'stroke'; b.life = 0; flash = 1; } }
        else { b.life += dt; if (b.strokes > 1 && b.life > 0.12) { b.strokes--; b.life = 0.0; flash = 0.8; } }
      }
      if (mode !== 'poster') bolts = bolts.filter((b) => b.phase === 'leader' || b.life < 0.7);
      if (mode !== 'poster') flash *= Math.exp(-dt * 7);
      // ---- draw ----
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const f = flash;
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, `rgb(${8 + f * 120},${10 + f * 125},${22 + f * 160})`); g.addColorStop(0.7, `rgb(${16 + f * 60},${18 + f * 70},${32 + f * 100})`); g.addColorStop(1, '#06070c');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.globalAlpha = 0.9; x.drawImage(clouds, -((simT * 6) % 40), -H * 0.05, W + 60, H * 0.42); x.globalAlpha = 1;
      if (f > 0.02) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = f * 0.9; x.drawImage(clouds, 0, -H * 0.05, W + 60, H * 0.42); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
      // bolts
      x.lineCap = 'round';
      for (const b of bolts) {
        const n = Math.floor(b.grown); const stroke = b.phase === 'stroke';
        const fade = stroke ? Math.max(0, 1 - b.life / 0.7) : 0.55;
        for (let pass = 0; pass < 2; pass++) {
          x.beginPath();
          for (let i = 0; i < n; i++) {
            const s = b.segs[i];
            if (stroke && !s.main && pass === 0 && s.gen > 2) continue;
            x.moveTo(s.x1 * W, s.y1 * H); x.lineTo(s.x2 * W, s.y2 * H);
          }
          if (pass === 0) { x.strokeStyle = `rgba(150,170,255,${0.25 * fade})`; x.lineWidth = stroke ? 14 : 5; x.shadowBlur = 0; }
          else { x.strokeStyle = `rgba(235,240,255,${fade})`; x.lineWidth = stroke ? 2.2 : 1; }
          x.stroke();
        }
        if (stroke) { // main channel extra bright
          x.beginPath(); for (const s of b.segs) if (s.main) { x.moveTo(s.x1 * W, s.y1 * H); x.lineTo(s.x2 * W, s.y2 * H); }
          x.strokeStyle = `rgba(255,255,255,${fade})`; x.lineWidth = 3.2; x.stroke();
          const gr = x.createRadialGradient(b.x * W, 0.9 * H, 0, b.x * W, 0.9 * H, 120); gr.addColorStop(0, `rgba(200,210,255,${fade * 0.6})`); gr.addColorStop(1, 'rgba(200,210,255,0)');
          x.fillStyle = gr; x.fillRect(b.x * W - 120, 0.9 * H - 120, 240, 240);
        }
      }
      // rain
      x.strokeStyle = `rgba(170,185,220,${0.18 + f * 0.4})`; x.lineWidth = 1; x.beginPath();
      for (const d of rain) { d.y += dt * 1.4 * d.s; d.x += dt * 0.12; if (d.y > 1) { d.y = 0; d.x = Math.random(); } if (d.x > 1) d.x = 0; x.moveTo(d.x * W, d.y * H); x.lineTo(d.x * W - 4, d.y * H + 14 * d.s); }
      x.stroke();
      // ground + city
      x.fillStyle = `rgb(${5 + f * 30},${6 + f * 32},${10 + f * 40})`; x.fillRect(0, H * 0.9, W, H * 0.1);
      for (const c of city) {
        const bx = c.x * W, bw = c.w * W, bh = c.h * H;
        x.fillStyle = `rgb(${8 + f * 40},${9 + f * 42},${14 + f * 55})`; x.fillRect(bx, H * 0.9 - bh, bw, bh);
        x.fillStyle = 'rgba(255,200,120,.55)'; c.lit.forEach((on, i) => { if (on) x.fillRect(bx + bw * 0.3, H * 0.9 - bh + 4 + i * (bh / 7), 2, 2); });
      }
    },
    readouts: () => [
      ['Strikes', strikes], ['Last distance', lastDist ? lastDist.toFixed(1) + ' km' : '—'],
      ['Thunder in', thunderIn === null ? '—' : thunderIn > 0 ? thunderIn.toFixed(1) + ' s' : 'Heard'], ['Flash-to-bang', lastDist ? (lastDist / 0.343).toFixed(0) + ' s → ' + lastDist.toFixed(1) + ' km' : '3 s ≈ 1 km'],
      ['Leader speed', '~200 km/s (illustrative)'], ['Channel temp.', '~50,000 °F'],
    ],
  };
}
