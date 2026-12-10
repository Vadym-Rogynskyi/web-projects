// Monte Carlo Stocks — the future price of a stock is uncertain, so simulate thousands of possible futures. Each path
// follows geometric Brownian motion (a standard textbook model: random daily returns with an average drift and a
// volatility). The fan of paths and the histogram of outcomes show the spread of risk. Not investment advice.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { mu: 8, sigma: 20, years: 10, paths: 300, ...params };
  const st = stage(canvas, mode, { clear: 0x060810, cam: { radius: 40, posterRadius: 32, phi: 1.25, theta: -0.5, target: [2, 8, 0], auto: 0.015 }, hemi: false, sun: false });
  const { scene } = st; let objs = [], stats = {}, lines, prog = 1, finals = [];
  const S0 = 10000, STEPS = 120;
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const N = Math.round(P.paths), T = P.years, dt = T / STEPS, mu = P.mu / 100, sg = P.sigma / 100;
    const data = []; finals = []; for (let p = 0; p < N; p++) { let s = S0; const row = [s]; for (let k = 0; k < STEPS; k++) { const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()); s *= Math.exp((mu - sg * sg / 2) * dt + sg * Math.sqrt(dt) * z); row.push(s); } data.push(row); finals.push(s); }
    const sorted = finals.slice().sort((a, b) => a - b), q = (f) => sorted[Math.floor(f * (N - 1))], top = Math.min(q(0.985) * 1.15, S0 * 20);
    const ax = axes({ x: [0, T, 'Years'], y: [0, top, 'Portfolio value'], size: [28, 16, 0], fmtY: (v) => '$' + (v >= 1e6 ? v / 1e6 + 'M' : v / 1e3 + 'k') }); scene.add(ax.group); objs.push(ax.group);
    const pos = new Float32Array(N * STEPS * 6), col = new Float32Array(N * STEPS * 6), c = new THREE.Color(); let o = 0;
    data.forEach((row) => { const f = row[STEPS]; const rank = sorted.indexOf(f) / N; c.setHSL(0.0 + 0.38 * rank, 0.75, 0.55); for (let k = 0; k < STEPS; k++) { const a = ax.map(k * dt, Math.min(row[k], top)), b = ax.map((k + 1) * dt, Math.min(row[k + 1], top)); pos.set([a.x, a.y, 0, b.x, b.y, 0], o); col.set([c.r, c.g, c.b, c.r, c.g, c.b], o); o += 6; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: Math.min(0.6, 30 / Math.sqrt(N) / 2.5), blending: THREE.AdditiveBlending, depthWrite: false })); lines.frustumCulled = false; scene.add(lines); objs.push(lines);
    const bins = 30, hist = new Array(bins).fill(0); finals.forEach((f) => { const b = Math.min(bins - 1, Math.floor(f / top * bins)); hist[b]++; }); const hm = Math.max(...hist);
    const hb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), new THREE.MeshStandardMaterial({ color: 0x7fd8ff, emissive: 0x103040 }), bins); const m4 = new THREE.Matrix4();
    hist.forEach((h, i) => { m4.makeScale(Math.max(0.01, h / hm * 7), 16 / bins * 0.85, 0.8); m4.setPosition(14.4, (i + 0.5) * 16 / bins, 0); hb.setMatrixAt(i, m4); }); scene.add(hb); objs.push(hb);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(28, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff })); sl.position.set(0, ax.sy(S0), 0.1); scene.add(sl); objs.push(sl);
    stats = { med: q(0.5), lo: q(0.05), hi: q(0.95), loss: finals.filter((f) => f < S0).length / N }; prog = mode === 'poster' ? 1 : 0;
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'rerun') build(); if (a === 'bonds') { P.mu = 4; P.sigma = 6; build(); } if (a === 'stocks') { P.mu = 8; P.sigma = 18; build(); } if (a === 'crypto') { P.mu = 15; P.sigma = 70; build(); } },
    step(dt) { if (prog < 1) { prog = Math.min(1, prog + dt * 0.5); lines.geometry.setDrawRange(0, 0); const n = Math.round(P.paths), k = Math.floor(prog * STEPS); /* reveal progressively: draw all segments up to k per path */ lines.geometry.setDrawRange(0, n * STEPS * 2); lines.material.opacity = Math.min(0.6, 30 / Math.sqrt(n) / 2.5) * prog; } },
    readouts: () => [['Start', '$10,000'], ['Median after ' + P.years + ' yr', '$' + fmt(stats.med, 0)], ['5% – 95% range', '$' + fmt(stats.lo, 0) + ' – $' + fmt(stats.hi, 0)], ['Chance of ending below start', fmt(stats.loss * 100, 0) + '%'], ['Paths simulated', String(Math.round(P.paths))]] });
}
