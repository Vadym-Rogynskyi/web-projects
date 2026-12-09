// Snowflake Foundry — Reiter's hexagonal cellular automaton for snow-crystal growth.
// alpha: vapour diffusion, beta: background vapour, gamma: vapour added at the crystal.
export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1;
  const N = mode === 'embed' ? 161 : 201; // grid size (axial coords)
  const C = (N - 1) / 2;
  let s = new Float32Array(N * N), u = new Float32Array(N * N), next = new Float32Array(N * N), frozenAt = new Float32Array(N * N);
  const off = document.createElement('canvas'), ox = off.getContext('2d');
  const OW = N * 2, OH = N * 2; off.width = OW; off.height = OH;
  const img = ox.createImageData(OW, OH);
  // precompute pixel → cell mapping (pointy hex, axial i,j): px = i + j/2, py = j*√3/2
  const map = new Int32Array(OW * OH).fill(-1);
  for (let py = 0; py < OH; py++) for (let px = 0; px < OW; px++) {
    const X = (px - OW / 2) / 2, Y = (py - OH / 2) / 2;
    const j = Math.round(Y / 0.8660254), i = Math.round(X - j / 2);
    const ii = i + C, jj = j + C;
    if (ii >= 0 && jj >= 0 && ii < N && jj < N) map[py * OW + px] = jj * N + ii;
  }
  let steps = 0, frozenCount = 0, radius = 0, gallery = 0, done = false, holdT = 0;
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  function reset() {
    s.fill(P.beta); frozenAt.fill(0); s[C * N + C] = 1; steps = 0; frozenCount = 1; radius = 0; done = false; holdT = 0;
  }
  reset();
  function step() {
    // receptive: frozen or any neighbour frozen
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      let rec = s[k] >= 1;
      if (!rec) for (const [di, dj] of NB) if (s[(j + dj) * N + i + di] >= 1) { rec = true; break; }
      u[k] = rec ? 0 : s[k]; // diffusing part
      next[k] = rec ? s[k] + P.gamma : 0; // v (non-diffusing)
    }
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      let avg = 0; for (const [di, dj] of NB) avg += u[(j + dj) * N + i + di]; avg /= 6;
      const un = u[k] + (P.alpha / 2) * (avg - u[k]);
      const was = s[k] >= 1;
      s[k] = un + next[k];
      if (!was && s[k] >= 1) { frozenAt[k] = steps; frozenCount++; const di = i - C, dj = j - C; radius = Math.max(radius, (Math.abs(di) + Math.abs(dj) + Math.abs(di + dj)) / 2); }
    }
    // keep the edge as a vapour reservoir
    for (let k = 0; k < N; k++) { s[k] = s[(N - 1) * N + k] = s[k * N] = s[k * N + N - 1] = P.beta; }
    steps++;
    if (radius > C - 6) done = true;
  }
  function paint() {
    const d = img.data, maxStep = Math.max(1, steps);
    for (let p = 0; p < map.length; p++) {
      const k = map[p], o = p * 4;
      if (k < 0) { d[o + 3] = 0; continue; }
      const v = s[k];
      if (v >= 1) {
        const age = frozenAt[k] / maxStep; // older ice is thicker/darker blue, fresh tips bright
        const th = Math.min(1, (v - 1) * 1.6);
        d[o] = 150 + 105 * (1 - age) * 0.8 + th * 40; d[o + 1] = 205 + 50 * (1 - age) * 0.7; d[o + 2] = 255; d[o + 3] = 255;
      } else { const a = Math.max(0, (v - P.beta * 0.6)) * 90; d[o] = 40; d[o + 1] = 80; d[o + 2] = 150; d[o + 3] = a; }
    }
    ox.putImageData(img, 0, 0);
  }
  if (mode === 'poster') { while (!done && steps < 4000) step(); }
  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; },
    set(k, v) { P[k] = v; if (k === 'beta') reset(); },
    action(a) {
      if (a === 'reset') reset();
      if (a === 'random') { P.beta = 0.35 + Math.random() * 0.4; P.gamma = 0.0005 + Math.random() * 0.004; P.alpha = 0.6 + Math.random() * 1.6; reset(); }
    },
    pointer() {},
    frame(t, dt) {
      if (!done) { const n = Math.max(1, Math.round(P.speed)); for (let i = 0; i < n; i++) step(); }
      else if (mode !== 'poster' && (holdT += dt) > 5) { gallery++; P.beta = 0.35 + Math.random() * 0.4; P.gamma = 0.0005 + Math.random() * 0.004; reset(); }
      paint();
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, '#0d1c33'); g.addColorStop(1, '#03070f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const size = Math.min(W, H) * 0.96;
      x.imageSmoothingEnabled = true;
      x.save(); x.translate(W / 2, H / 2); x.rotate(Math.PI / 6 + t * 0.02);
      x.globalCompositeOperation = 'lighter'; x.filter = 'blur(6px)'; x.globalAlpha = 0.5; x.drawImage(off, -size / 2, -size / 2, size, size);
      x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.drawImage(off, -size / 2, -size / 2, size, size);
      x.restore();
    },
    readouts: () => {
      const habit = P.beta < 0.45 ? 'Plate / sectored' : P.gamma > 0.003 ? 'Stellar dendrite' : P.beta > 0.65 ? 'Fernlike dendrite' : 'Branched star';
      return [['Growth steps', steps], ['Frozen cells', frozenCount], ['Radius', radius.toFixed(0) + ' cells'], ['Habit', habit], ['β vapour', P.beta.toFixed(2)], ['Crystals grown', gallery]];
    },
  };
}
