// Estimating π with random darts in 3D. Points land uniformly in a cube of side 2; the fraction inside the unit sphere
// tends to (4/3)π / 8 = π/6, so π ≈ 6 × inside / total. The floor shows the 2D version: π ≈ 4 × inside-circle / total.
// Error shrinks like 1/√n, the signature of Monte Carlo methods.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { rate: 200, ...params };
  const st = stage(canvas, mode, { clear: 0x07080c, cam: { radius: 13, posterRadius: 10.5, phi: 1.05, theta: 0.6, target: [0, 0.6, 0], auto: 0.04 }, hemi: [0xffffff, 0x222, 1.1], sun: [0xffffff, 1.2, 8, 14, 10] });
  const { scene } = st; const MAX = 30000, S = 2.5;
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * S, 2 * S, 2 * S)), new THREE.LineBasicMaterial({ color: 0x8090b0 })); scene.add(box);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(S, 48, 32), new THREE.MeshStandardMaterial({ color: 0x5ac8ff, transparent: true, opacity: 0.08, depthWrite: false })); scene.add(ball);
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setDrawRange(0, 0);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true })); pts.frustumCulled = false; scene.add(pts);
  const fl = new THREE.BufferGeometry(); const fpos = new Float32Array(MAX * 3), fcol = new Float32Array(MAX * 3); fl.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); fl.setAttribute('color', new THREE.BufferAttribute(fcol, 3)); const floor = new THREE.Points(fl, new THREE.PointsMaterial({ size: 0.05, vertexColors: true })); floor.frustumCulled = false; floor.position.y = -S - 0.6; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(S, 0.03, 6, 96), new THREE.MeshBasicMaterial({ color: 0xffd23a })); ring.rotation.x = Math.PI / 2; ring.position.y = -S - 0.6; scene.add(ring);
  const pn = panel(2.1, 1.15, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.75, 1.65, -7.5);
  let n = 0, inS = 0, inC = 0; const hist = [];
  function add(k) { for (let i = 0; i < k && n < MAX; i++) { const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, z = Math.random() * 2 - 1, s = x * x + y * y + z * z < 1, c = x * x + z * z < 1; if (s) inS++; if (c) inC++; pos.set([x * S, y * S, z * S], n * 3); col.set(s ? [1, 0.82, 0.25] : [0.3, 0.45, 0.8], n * 3); fpos.set([x * S, 0, z * S], n * 3); fcol.set(c ? [1, 0.55, 0.4] : [0.25, 0.3, 0.45], n * 3); n++; } geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; fl.attributes.position.needsUpdate = fl.attributes.color.needsUpdate = true; geo.setDrawRange(0, n); fl.setDrawRange(0, n); if (n) hist.push(6 * inS / n); if (hist.length > 300) hist.shift(); chart(); }
  function chart() { const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,10,20,0.8)'; g.fillRect(0, 0, W, H); const y = (v) => H / 2 - (v - Math.PI) * H * 0.9; g.strokeStyle = '#ffd23a'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(0, y(Math.PI)); g.lineTo(W, y(Math.PI)); g.stroke(); g.setLineDash([]); g.strokeStyle = '#5ad0ff'; g.lineWidth = 3; g.beginPath(); hist.forEach((v, i) => { const X = i / 299 * W, Y = Math.max(0, Math.min(H, y(v))); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.fillStyle = '#dfe6ff'; g.font = '600 26px Inter, sans-serif'; g.fillText('π estimate: ' + (n ? (6 * inS / n).toFixed(4) : '—'), 16, 34); pn.refresh(); }
  if (mode === 'poster') add(6000); else add(50); let acc = 0;
  return sim({ st, P, step(dt) { if (mode === 'poster') return; acc += dt * P.rate; const k = Math.floor(acc); if (k > 0 && n < MAX) { acc -= k; add(k); } },
    action(a) { if (a === 'reset') { n = inS = inC = 0; hist.length = 0; add(0); } if (a === 'burst') add(5000); if (a === 'slow') P.rate = 20; if (a === 'fast') P.rate = 1500; },
    readouts: () => { const e = n ? 6 * inS / n : 0, e2 = n ? 4 * inC / n : 0; return [['Darts thrown', n.toLocaleString('en-US') + (n >= MAX ? ' (max)' : '')], ['Inside sphere', inS.toLocaleString('en-US')], ['3D estimate 6·in/n', n ? fmt(e, 5) : '—'], ['2D estimate 4·in/n', n ? fmt(e2, 5) : '—'], ['Error (3D)', n ? fmt(Math.abs(e - Math.PI), 5) : '—'], ['Typical error ≈ 4.7/√n', n ? fmt(Math.sqrt((Math.PI / 6) * (1 - Math.PI / 6) / n) * 6, 5) : '—']]; } });
}
