// The Kirkwood gaps: the asteroid belt has empty lanes where an asteroid would orbit the Sun exactly 3, 5/2, 7/3 or 2
// times for each orbit of Jupiter. Those repeated tugs at the same point pump up their eccentricity until they are
// thrown out. The histogram counts asteroids by orbital distance; the gaps line up with the resonances.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, jmass: 1, count: 6000, ...params };
  const st = stage(canvas, mode, { clear: 0x04040a, starsN: 1200, starsR: 300, cam: { radius: 34, posterRadius: 27, phi: 0.55, theta: 0.3, auto: 0.015 }, hemi: [0xffffff, 0x222, 0.6], sun: false });
  const { scene } = st; const S = 4; const sun = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffe08a })); scene.add(sun); sun.add(new THREE.PointLight(0xffe08a, 50, 100));
  const jup = new THREE.Mesh(new THREE.SphereGeometry(0.7, 32, 20), new THREE.MeshStandardMaterial({ color: 0xd8a878 })); scene.add(jup); const jorb = new THREE.Mesh(new THREE.TorusGeometry(5.2 * S, 0.03, 6, 160), new THREE.MeshBasicMaterial({ color: 0x8a6a4a })); jorb.rotation.x = Math.PI / 2; scene.add(jorb);
  const mars = new THREE.Mesh(new THREE.TorusGeometry(1.52 * S, 0.02, 6, 120), new THREE.MeshBasicMaterial({ color: 0xaa4a3a })); mars.rotation.x = Math.PI / 2; scene.add(mars);
  const RES = [[3, 2.5], [5 / 2, 2.82], [7 / 3, 2.95], [2, 3.27]]; RES.forEach(([, a]) => { const r = new THREE.Mesh(new THREE.TorusGeometry(a * S, 0.015, 4, 160), new THREE.MeshBasicMaterial({ color: 0xff5a6a, transparent: true, opacity: 0.4 })); r.rotation.x = Math.PI / 2; scene.add(r); });
  const N = 8000; const ast = []; const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc8c8d0, size: 0.06 })); pts.frustumCulled = false; scene.add(pts);
  const pn = panel(2.2, 1.1, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.7, 1.65, -7.5);
  for (let i = 0; i < N; i++) ast.push({ a: 2.1 + Math.random() * 1.3, e: Math.random() * 0.08, w: Math.random() * 6.283, M: Math.random() * 6.283, z: (Math.random() - 0.5) * 0.15 });
  let T = 0; const aJ = 5.2;
  // secular-resonance toy: near p/q mean-motion resonance, eccentricity grows ∝ strength/|Δn| and kicks asteroids out
  function step(dt) { T += dt * P.speed; const nJ = Math.pow(aJ, -1.5); const lamJ = T * nJ * 6.283; jup.position.set(Math.cos(lamJ) * aJ * S, 0, Math.sin(lamJ) * aJ * S);
    for (let i = 0; i < Math.round(P.count); i++) { const q = ast[i]; const n = Math.pow(q.a, -1.5); q.M += n * 6.283 * dt * P.speed; for (const [ratio, ar] of RES) { const d = (n / nJ - ratio); const w = Math.exp(-(d * d) / 0.0015); if (w > 0.01) { q.e += 0.02 * P.jmass * w * dt * P.speed * (0.5 + Math.random()); } } q.e *= 1 - 0.002 * dt; if (q.e > 0.35) { q.a = 2.1 + Math.random() * 1.3; q.e = 0.01; q.M = Math.random() * 6.283; if (RES.some(([r, ar]) => Math.abs(q.a - ar) < 0.03)) q.a += 0.08; }
      const E = q.M, r = q.a * (1 - q.e * Math.cos(E)), th = E + q.w; pos[i * 3] = Math.cos(th) * r * S; pos[i * 3 + 1] = q.z * S; pos[i * 3 + 2] = Math.sin(th) * r * S; } g.setDrawRange(0, Math.round(P.count)); g.attributes.position.needsUpdate = true; }
  function chart() { const B = 60, h = new Array(B).fill(0); for (let i = 0; i < Math.round(P.count); i++) { const b = Math.floor((ast[i].a - 2.1) / 1.3 * B); if (b >= 0 && b < B) h[b]++; } const mx = Math.max(...h); const gg = pn.ctx, W = pn.cw, H = pn.ch; gg.clearRect(0, 0, W, H); gg.fillStyle = 'rgba(8,10,20,0.85)'; gg.fillRect(0, 0, W, H); h.forEach((v, i) => { gg.fillStyle = '#c8c8d0'; const hh = v / mx * (H - 60); gg.fillRect(10 + i * (W - 20) / B, H - 20 - hh, (W - 20) / B - 1, hh); }); RES.forEach(([r, a]) => { const X = 10 + (a - 2.1) / 1.3 * (W - 20); gg.fillStyle = '#ff5a6a'; gg.fillRect(X - 1, 36, 2, H - 56); gg.font = '500 15px Inter'; gg.fillText(r === 3 ? '3:1' : r === 2.5 ? '5:2' : r === 2 ? '2:1' : '7:3', X - 12, 34); }); gg.fillStyle = '#dfe6ff'; gg.font = '600 20px Inter, sans-serif'; gg.fillText('Asteroids by distance (2.1–3.4 AU)', 10, 22); pn.refresh(); }
  for (let k = 0; k < (mode === 'poster' ? 600 : 300); k++) step(0.05); chart(); let ct = 0;
  return sim({ st, P, step(dt) { if (mode === 'poster') return; step(Math.min(dt, 0.05)); ct += dt; if (ct > 0.5) { ct = 0; chart(); } },
    action(a) { if (a === 'fast') P.speed = 4; if (a === 'normal') P.speed = 1; if (a === 'nojup') P.jmass = 0; if (a === 'heavy') P.jmass = 3; if (a === 'reset') ast.forEach((q) => { q.a = 2.1 + Math.random() * 1.3; q.e = Math.random() * 0.08; }); },
    readouts: () => [['Asteroids', Math.round(P.count).toLocaleString('en-US')], ['Gaps (red rings)', '3:1 at 2.50 AU · 5:2 at 2.82 · 7:3 at 2.95 · 2:1 at 3.27'], ["Jupiter's pull", fmt(P.jmass, 1) + '×'], ['Mechanism', 'resonant kicks grow eccentricity'], ['Discovered', 'Daniel Kirkwood, 1866'], ['Model', 'illustrative resonance toy']] });
}
