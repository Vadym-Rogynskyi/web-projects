// Candlesticks — each candle shows one day's open, high, low and close: green if it closed higher, red if lower.
// Moving averages smooth the noise; when the 20-day crosses above the 50-day traders call it a "golden cross".
// Prices here are simulated (geometric Brownian motion with occasional trends), not real market data.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { vol: 2, speed: 4, bands: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07090f, cam: { radius: 36, posterRadius: 28, phi: 1.38, theta: -0.3, target: [0, 7, 0], auto: 0 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1, 10, 30, 20] });
  const { scene } = st; const NV = 90, W = 30, H = 14;
  let days = [], price = 100, trend = 0, acc = 0, crosses = 0, lastSign = 0, dayN = 0;
  function newDay() { if (Math.random() < 0.03) trend = (Math.random() - 0.5) * 0.006; const o = price, steps = 8; let h = o, l = o, c = o; for (let k = 0; k < steps; k++) { c *= Math.exp(trend / steps + P.vol / 100 * (Math.random() - 0.5) * 0.9); h = Math.max(h, c); l = Math.min(l, c); } price = c; days.push({ o, h, l, c, v: 0.3 + Math.random() + Math.abs(c - o) / o * 30 }); if (days.length > 300) days.shift(); dayN++; }
  for (let i = 0; i < 160; i++) newDay();
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.4 }), NV), wick = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), NV), volb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.35 }), NV);
  [body, wick, volb].forEach((m) => { m.frustumCulled = false; scene.add(m); });
  const ma20 = polyline(NV, 0xffd27a), ma50 = polyline(NV, 0xb08aff), bbU = polyline(NV, 0x5fd0ff, { opacity: 0.5 }), bbL = polyline(NV, 0x5fd0ff, { opacity: 0.5 }); scene.add(ma20, ma50, bbU, bbL);
  let ax = null; const priceLbl = label('', { size: 0.8, color: '#ffffff', align: 'left' }); scene.add(priceLbl);
  const m4 = new THREE.Matrix4(), G = new THREE.Color(0x26c281), R = new THREE.Color(0xff4d5e);
  const sma = (k, n) => { let s = 0; for (let j = 0; j < n; j++) s += days[k - j].c; return s / n; };
  function draw() {
    const vis = days.slice(-NV), lo = Math.min(...vis.map((d) => d.l)) * 0.97, hi = Math.max(...vis.map((d) => d.h)) * 1.03;
    if (ax) scene.remove(ax.group); ax = axes({ x: [0, NV, 'Trading days (most recent right)'], y: [lo, hi, 'Price ($)'], size: [W, H, 0], fmtX: (v) => String(v - NV) }); scene.add(ax.group);
    const cw = W / NV * 0.7, base = days.length - NV, vm = Math.max(...vis.map((d) => d.v)); const p20 = [], p50 = [], pu = [], pl = [];
    vis.forEach((d, i) => { const x = ax.sx(i + 0.5), up = d.c >= d.o, y0 = ax.sy(Math.min(d.o, d.c)), y1 = ax.sy(Math.max(d.o, d.c)); m4.makeScale(cw, Math.max(0.03, y1 - y0), cw); m4.setPosition(x, (y0 + y1) / 2, 0); body.setMatrixAt(i, m4); body.setColorAt(i, up ? G : R); m4.makeScale(0.04, ax.sy(d.h) - ax.sy(d.l), 0.04); m4.setPosition(x, (ax.sy(d.h) + ax.sy(d.l)) / 2, 0); wick.setMatrixAt(i, m4); wick.setColorAt(i, up ? G : R); m4.makeScale(cw, d.v / vm * 3, cw); m4.setPosition(x, 0, -1.5); volb.setMatrixAt(i, m4); volb.setColorAt(i, up ? G : R);
      const k = base + i; if (k >= 49) { const a = sma(k, 20), b = sma(k, 50); p20.push(ax.map(i + 0.5, a, 0)); p50.push(ax.map(i + 0.5, b, 0)); let v = 0; for (let j = 0; j < 20; j++) v += (days[k - j].c - a) ** 2; const sd = Math.sqrt(v / 20); pu.push(ax.map(i + 0.5, a + 2 * sd)); pl.push(ax.map(i + 0.5, a - 2 * sd)); } });
    [body, wick, volb].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); ma20.setPoints(p20); ma50.setPoints(p50); bbU.setPoints(pu); bbL.setPoints(pl); bbU.visible = bbL.visible = P.bands >= 0.5;
    const k = days.length - 1, sgn = Math.sign(sma(k, 20) - sma(k, 50)); if (lastSign && sgn !== lastSign && sgn > 0) crosses++; lastSign = sgn; priceLbl.set('$' + fmt(price, 2)); priceLbl.position.set(W / 2 + 0.5, ax.sy(price), 0);
  }
  draw();
  return sim({ st, P,
    action(a) { if (a === 'rally') trend = 0.004; if (a === 'selloff') trend = -0.005; if (a === 'calm') trend = 0; },
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; if (acc >= 1) { while (acc >= 1) { newDay(); acc--; } draw(); } },
    readouts: () => { const k = days.length - 1, a = sma(k, 20), b = sma(k, 50); return [['Price', '$' + fmt(price, 2)], ['20-day / 50-day average', '$' + fmt(a, 2) + ' / $' + fmt(b, 2)], ['Signal', a > b ? '20-day above 50-day (uptrend)' : '20-day below 50-day (downtrend)'], ['Golden crosses seen', String(crosses)], ['Data', 'simulated, day ' + dayN]]; } });
}
