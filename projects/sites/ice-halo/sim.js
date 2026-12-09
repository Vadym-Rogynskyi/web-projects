// Ice Halo — Monte Carlo ray tracing through hexagonal ice crystals. Nothing is drawn by hand:
// the 22° halo, sun dogs and arcs emerge from Snell's law (n ≈ 1.31) and crystal orientations.
const D2R = Math.PI / 180;
const N_ICE = [1.3060, 1.3104, 1.3170]; // red, green, blue (approx. dispersion of ice)

export async function create(canvas, { params, mode }) {
  const x = canvas.getContext('2d');
  const P = { ...params };
  let W = 1, H = 1, dpr = 1;
  const IW = mode === 'embed' ? 260 : 420, IH = Math.round(IW * 0.62);
  let acc = new Float32Array(IW * IH * 3), rays = 0, landed = 0;
  const off = document.createElement('canvas'); off.width = IW; off.height = IH; const ox = off.getContext('2d'); const img = ox.createImageData(IW, IH);
  const FOV = 120 * D2R; // equidistant projection, centred above the sun
  const reset = () => { acc.fill(0); rays = 0; landed = 0; };
  // view basis: centre direction = sun azimuth (0), elevation sunEl + 20°
  let C, Ux, Uy, S;
  function basis() {
    const e = P.sun * D2R, ce = (P.sun + 22) * D2R;
    S = [0, Math.sin(e), -Math.cos(e)]; // world: x east-ish, y up, -z toward the sun's azimuth
    C = [0, Math.sin(ce), -Math.cos(ce)]; Ux = [1, 0, 0]; Uy = [0, Math.cos(ce), Math.sin(ce)];
  }
  basis();
  // hexagonal prism: 6 side faces (apothem 1) + 2 basal faces (half-height h)
  const sideN = Array.from({ length: 6 }, (_, k) => [Math.cos(k * Math.PI / 3), Math.sin(k * Math.PI / 3), 0]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function planes(h) { return [...sideN.map((n) => [n, 1]), [[0, 0, 1], h], [[0, 0, -1], h]]; }
  function refract(d, n, eta) { // n faces against d (dot(d,n)<0)
    const ci = -dot(d, n), k = 1 - eta * eta * (1 - ci * ci); if (k < 0) return null;
    const a = eta, b = eta * ci - Math.sqrt(k); return [a * d[0] + b * n[0], a * d[1] + b * n[1], a * d[2] + b * n[2]];
  }
  const reflect = (d, n) => { const k = 2 * dot(d, n); return [d[0] - k * n[0], d[1] - k * n[1], d[2] - k * n[2]]; };
  function rotFromAxes(ax, ay, az) { return (v) => [ax[0] * v[0] + ay[0] * v[1] + az[0] * v[2], ax[1] * v[0] + ay[1] * v[1] + az[1] * v[2], ax[2] * v[0] + ay[2] * v[1] + az[2] * v[2]]; }
  function randUnit() { const z = Math.random() * 2 - 1, a = Math.random() * 2 * Math.PI, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  function orientation() { // returns {toWorld, toLocal, h}
    const r = Math.random(), tot = P.random + P.plates + P.columns;
    let cAxis, h;
    if (r * tot < P.random) { cAxis = randUnit(); h = 1.6; } // randomly oriented columns → 22° halo
    else if (r * tot < P.random + P.plates) { // plates float c-axis vertical → sun dogs, CZA
      const w = P.wobble * D2R * Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * 0.7, a = Math.random() * 6.283;
      cAxis = norm([Math.sin(w) * Math.cos(a), Math.cos(w), Math.sin(w) * Math.sin(a)]); h = 0.18;
    } else { // columns fall with c-axis horizontal → tangent arcs
      const a = Math.random() * 6.283, w = P.wobble * D2R * (Math.random() - 0.5); cAxis = norm([Math.cos(a), Math.sin(w), Math.sin(a)]); h = 2.2;
    }
    let ax = norm(cross(cAxis, Math.abs(cAxis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const spin = Math.random() * 6.283; const ay0 = cross(cAxis, ax);
    ax = [ax[0] * Math.cos(spin) + ay0[0] * Math.sin(spin), ax[1] * Math.cos(spin) + ay0[1] * Math.sin(spin), ax[2] * Math.cos(spin) + ay0[2] * Math.sin(spin)];
    const ay = cross(cAxis, ax);
    return { toWorld: rotFromAxes(ax, ay, cAxis), toLocal: (v) => [dot(v, ax), dot(v, ay), dot(v, cAxis)], h };
  }
  function traceOne() {
    const ch = (Math.random() * 3) | 0, n = N_ICE[ch];
    const o = orientation(), pl = planes(o.h);
    let d = o.toLocal([-S[0], -S[1], -S[2]]); // light travels away from the sun
    // random point on a disc perpendicular to d, far behind the crystal
    const u = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u);
    const R0 = Math.max(1.2, o.h) * 1.5, rr = Math.sqrt(Math.random()) * R0, aa = Math.random() * 6.283;
    let p = [u[0] * rr * Math.cos(aa) + v[0] * rr * Math.sin(aa) - d[0] * 10, u[1] * rr * Math.cos(aa) + v[1] * rr * Math.sin(aa) - d[1] * 10, u[2] * rr * Math.cos(aa) + v[2] * rr * Math.sin(aa) - d[2] * 10];
    // entry
    let tIn = -Infinity, tOut = Infinity, nIn = null;
    for (const [nn, dd] of pl) { const dn = dot(d, nn), dist = dd - dot(p, nn); if (Math.abs(dn) < 1e-12) { if (dist < 0) return; continue; } const t = dist / dn; if (dn < 0) { if (t > tIn) { tIn = t; nIn = nn; } } else if (t < tOut) tOut = t; }
    if (tIn >= tOut || !nIn) return;
    rays++;
    p = [p[0] + d[0] * tIn, p[1] + d[1] * tIn, p[2] + d[2] * tIn];
    d = refract(d, nIn, 1 / n); if (!d) return;
    for (let bounce = 0; bounce < 7; bounce++) {
      let tMin = Infinity, nOut = null;
      for (const [nn, dd] of pl) { const dn = dot(d, nn); if (dn <= 1e-9) continue; const t = (dd - dot(p, nn)) / dn; if (t > 1e-7 && t < tMin) { tMin = t; nOut = nn; } }
      if (!nOut) return;
      p = [p[0] + d[0] * tMin, p[1] + d[1] * tMin, p[2] + d[2] * tMin];
      const neg = [-nOut[0], -nOut[1], -nOut[2]];
      const out = refract(d, neg, n);
      // Fresnel (Schlick) decides partial internal reflection
      const ci = dot(d, nOut), R0f = ((n - 1) / (n + 1)) ** 2, Rf = R0f + (1 - R0f) * Math.pow(1 - ci, 5);
      if (out && Math.random() > Rf) { record(o.toWorld(out), ch); return; }
      d = reflect(d, nOut);
    }
  }
  function record(dw, ch) {
    const view = [-dw[0], -dw[1], -dw[2]]; // where the observer sees this light
    if (dot(view, S) > 0.9986) return; // straight-through light hides in the sun glare
    const ang = Math.acos(Math.max(-1, Math.min(1, dot(view, C)))); if (ang > FOV / 2) return;
    const px = dot(view, Ux), py = dot(view, Uy), l = Math.hypot(px, py) || 1;
    const r = ang / (FOV / 2), ix = Math.floor((0.5 + 0.5 * r * px / l * (IH / IW)) * IW), iy = Math.floor((0.5 - 0.5 * r * py / l) * IH);
    if (ix < 0 || iy < 0 || ix >= IW || iy >= IH) return;
    acc[(iy * IW + ix) * 3 + ch] += 1; landed++;
  }
  function project(view) { // view dir → canvas coords
    const ang = Math.acos(Math.max(-1, Math.min(1, dot(view, C)))), px = dot(view, Ux), py = dot(view, Uy), l = Math.hypot(px, py) || 1, r = ang / (FOV / 2);
    const s = Math.max(W / IW, H / IH), ox0 = (W - IW * s) / 2, oy0 = (H - IH * s) / 2;
    return [ox0 + (0.5 + 0.5 * r * px / l * (IH / IW)) * IW * s, oy0 + (0.5 - 0.5 * r * py / l) * IH * s];
  }
  if (mode === 'poster') for (let i = 0; i < 900000; i++) traceOne();
  return {
    resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; },
    set(k, v) { P[k] = v; basis(); reset(); },
    action(a) { if (a === 'reset') reset(); if (a === 'burst') for (let i = 0; i < 200000; i++) traceOne(); },
    pointer() {},
    frame(t, dt) {
      const budget = mode === 'embed' ? 9000 : 22000; for (let i = 0; i < budget * P.speed; i++) traceOne();
      // tone-map the accumulated light
      let mx = 1e-9; for (let i = 0; i < acc.length; i++) if (acc[i] > mx) mx = acc[i];
      const gain = 3.2 / Math.max(1, Math.pow(mx, 0.85)) * P.exposure, d = img.data;
      for (let i = 0, j = 0; i < acc.length; i += 3, j += 4) { d[j] = Math.min(255, Math.pow(acc[i] * gain, 0.7) * 255); d[j + 1] = Math.min(255, Math.pow(acc[i + 1] * gain, 0.7) * 255); d[j + 2] = Math.min(255, Math.pow(acc[i + 2] * gain, 0.7) * 255); d[j + 3] = 255; }
      ox.putImageData(img, 0, 0);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      // sky gradient
      const sk = x.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, '#1d4f9a'); sk.addColorStop(0.65, '#5f97d6'); sk.addColorStop(1, '#bcd6ef');
      x.fillStyle = sk; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter'; x.imageSmoothingEnabled = true; x.filter = 'blur(1.2px)'; { const s = Math.max(W / IW, H / IH); x.drawImage(off, (W - IW * s) / 2, (H - IH * s) / 2, IW * s, IH * s); } x.filter = 'none';
      // sun with glare
      const [sx, sy] = project(S);
      const g = x.createRadialGradient(sx, sy, 0, sx, sy, Math.min(W, H) * 0.12); g.addColorStop(0, 'rgba(255,255,250,1)'); g.addColorStop(0.08, 'rgba(255,252,235,.95)'); g.addColorStop(1, 'rgba(255,240,210,0)');
      x.fillStyle = g; x.beginPath(); x.arc(sx, sy, Math.min(W, H) * 0.12, 0, 7); x.fill();
      x.globalCompositeOperation = 'source-over';
      // horizon: snowy treeline
      const [, hy] = project([0, 0, -1]);
      x.fillStyle = '#e9f0f6'; x.fillRect(0, hy, W, H - hy);
      x.fillStyle = '#21303c'; x.beginPath(); x.moveTo(0, hy + 2);
      for (let i = 0; i <= 80; i++) { const u = i / 80; const tree = (Math.sin(u * 211) * 0.5 + 0.5) * (Math.sin(u * 37) * 0.5 + 0.6); x.lineTo(u * W, hy - tree * H * 0.07 - 3); x.lineTo((u + 0.006) * W, hy); }
      x.lineTo(W, hy + 2); x.fill();
      if (P.guides) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.setLineDash([4, 6]); x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.283; // 22° ring around the sun
        const r22 = 21.84 * D2R; const t1 = norm(cross(S, [0, 1, 0])), t2 = cross(t1, S); const v = [S[0] * Math.cos(r22) + (t1[0] * Math.cos(a) + t2[0] * Math.sin(a)) * Math.sin(r22), S[1] * Math.cos(r22) + (t1[1] * Math.cos(a) + t2[1] * Math.sin(a)) * Math.sin(r22), S[2] * Math.cos(r22) + (t1[2] * Math.cos(a) + t2[2] * Math.sin(a)) * Math.sin(r22)]; const [qx, qy] = project(v); i ? x.lineTo(qx, qy) : x.moveTo(qx, qy); } x.stroke(); x.setLineDash([]); }
    },
    readouts: () => [['Rays traced', rays.toLocaleString()], ['Rays in view', landed.toLocaleString()], ['Sun elevation', P.sun.toFixed(0) + '°'], ['22° halo radius', '21.8° (min. deviation)'], ['Sun dogs', P.plates < 0.05 ? 'No plates' : P.sun > 61 ? 'Gone above ~61°' : 'Present'], ['CZA', P.plates < 0.05 ? '—' : P.sun < 32 ? 'Possible' : 'Too high (>32°)']],
  };
}
