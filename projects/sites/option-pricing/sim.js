// Option Pricing — the Black–Scholes–Merton formula (1973) prices a European option from the stock price, strike,
// time, volatility and interest rate. The surface shows the option's value for every strike and time to expiry;
// the glowing line is today's price curve at the chosen expiry. Greeks measure its sensitivity.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, tube } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { S: 100, vol: 25, r: 4, T: 0.5, put: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x06070f, cam: { radius: 36, posterRadius: 28, phi: 1.05, theta: -0.7, target: [0, 4, 0], auto: 0.02 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; let objs = [];
  const N = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  const n = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  const bs = (S, K, T, s, r, put) => { if (T <= 1e-6) return Math.max(0, put ? K - S : S - K); const d1 = (Math.log(S / K) + (r + s * s / 2) * T) / (s * Math.sqrt(T)), d2 = d1 - s * Math.sqrt(T); return put ? K * Math.exp(-r * T) * N(-d2) - S * N(-d1) : S * N(d1) - K * Math.exp(-r * T) * N(d2); };
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const s = P.vol / 100, r = P.r / 100, put = P.put >= 0.5, top = 60;
    const ax = axes({ x: [50, 150, 'Strike price'], y: [0, top, (put ? 'Put' : 'Call') + ' value'], z: [0, 2, 'Years to expiry'], size: [24, 12, 16] }); scene.add(ax.group); objs.push(ax.group);
    const NX = 60, NZ = 40, geo = new THREE.PlaneGeometry(1, 1, NX, NZ), pa = geo.attributes.position, col = new Float32Array(pa.count * 3), c = new THREE.Color();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, K = 50 + i / NX * 100, T = j / NZ * 2, v = bs(P.S, K, T, s, r, put), p = ax.map(K, Math.min(v, top), T); pa.setXYZ(k, p.x, p.y, p.z); c.setHSL(0.62 - 0.55 * Math.min(1, v / 50), 0.75, 0.5); col.set([c.r, c.g, c.b], k * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, transparent: true, opacity: 0.85 })); scene.add(m); objs.push(m);
    const w = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.06 })); scene.add(w); objs.push(w);
    const line = []; for (let K = 50; K <= 150; K += 1) line.push(ax.map(K, Math.min(top, bs(P.S, K, P.T, s, r, put)), P.T).add(new THREE.Vector3(0, 0.08, 0))); const t = tube(line, 0xffd27a, 0.1, { glow: 0.7 }); scene.add(t); objs.push(t);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 12, 16), new THREE.MeshBasicMaterial({ color: 0x7fffb0, transparent: true, opacity: 0.25 })); sp.position.set(ax.sx(P.S), 6, 0); scene.add(sp); objs.push(sp);
  }
  build();
  const greeks = () => { const S = P.S, K = 100, T = Math.max(1e-4, P.T), s = P.vol / 100, r = P.r / 100, d1 = (Math.log(S / K) + (r + s * s / 2) * T) / (s * Math.sqrt(T)), d2 = d1 - s * Math.sqrt(T), put = P.put >= 0.5; return { price: bs(S, K, T, s, r, put), delta: put ? N(d1) - 1 : N(d1), gamma: n(d1) / (S * s * Math.sqrt(T)), vega: S * n(d1) * Math.sqrt(T) / 100, theta: (-(S * n(d1) * s) / (2 * Math.sqrt(T)) - (put ? -1 : 1) * r * K * Math.exp(-r * T) * N(put ? -d2 : d2)) / 365 }; };
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'calm') { P.vol = 12; build(); } if (a === 'panic') { P.vol = 70; build(); } if (a === 'flip') { P.put = P.put >= 0.5 ? 0 : 1; build(); } },
    readouts: () => { const g = greeks(); return [['Option (strike $100)', (P.put >= 0.5 ? 'Put' : 'Call') + ' worth $' + fmt(g.price, 2)], ['Delta', fmt(g.delta, 3)], ['Gamma', fmt(g.gamma, 4)], ['Vega (per 1% vol)', '$' + fmt(g.vega, 3)], ['Theta (per day)', '$' + fmt(g.theta, 3)]]; } });
}
