// Two black holes spiral together, shaking spacetime. A rubber-sheet grid ripples outward with the quadrupole wave
// pattern, and a ring of test particles is stretched and squeezed in the '+' and '×' polarisations. The chirp in the
// panel — rising frequency and amplitude until merger — is what LIGO heard on 14 September 2015.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, mass: 1, amp: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x04040a, starsN: 1500, starsR: 300, cam: { radius: 30, posterRadius: 24, phi: 0.95, theta: 0.5, auto: 0.02 }, hemi: [0xbfd0ff, 0x101020, 0.9], sun: [0xffffff, 0.8, 10, 20, 8] });
  const { scene } = st; const N = 140, S = 40; const g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2); const base = g.attributes.position.array.slice();
  const sheet = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2a3a6a, wireframe: true, transparent: true, opacity: 0.55 })); scene.add(sheet);
  const bh = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000 })); const r = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 12, 48), new THREE.MeshBasicMaterial({ color: 0xffa050 })); r.rotation.x = Math.PI / 2; m.add(r); scene.add(m); return m; });
  const ring = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7affd0 }), 24); ring.frustumCulled = false; scene.add(ring);
  const pn = panel(2.2, 1.0, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.7, 1.7, -7.5);
  let t = 0, hist = []; const m4 = new THREE.Matrix4(); const TC = 14; // merger time
  function orbit(t) { const tau = Math.max(0.02, TC - t); const sep = 3.2 * Math.pow(tau / TC, 0.25) * P.mass + 0.1; const phase = -2 * Math.pow(tau, 0.625) * 5 / P.mass; return { sep, phase, f: 0.6 / Math.pow(tau, 0.375), A: Math.min(3, 0.6 / Math.pow(tau, 0.25)) }; }
  function step(dt) { t += dt * P.speed; let o, merged = t > TC; if (t > TC + 6) { t = 0; hist = []; } o = orbit(Math.min(t, TC - 0.02)); const ring_ = Math.exp(-Math.max(0, t - TC) * 1.5);
    if (!merged) { bh[0].visible = bh[1].visible = true; bh[0].position.set(Math.cos(o.phase) * o.sep, 0.5, Math.sin(o.phase) * o.sep); bh[1].position.set(-Math.cos(o.phase) * o.sep, 0.5, -Math.sin(o.phase) * o.sep); bh[0].scale.setScalar(P.mass); bh[1].scale.setScalar(P.mass); } else { bh[0].position.set(0, 0.5, 0); bh[0].scale.setScalar(P.mass * 1.35); bh[1].visible = false; }
    const pa = g.attributes.position; const cWave = 6; for (let i = 0; i < pa.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], r = Math.hypot(x, z) + 0.01, phi = Math.atan2(z, x); const tret = Math.min(t - r / cWave, TC); let h = 0; if (tret > 0) { const oo = orbit(tret); const env = tret > TC - 0.03 ? Math.exp(-(t - r / cWave - TC) * 2) : 1; h = oo.A * env * Math.cos(2 * (phi - oo.phase)) * 1.2 / Math.sqrt(r + 2); } const well = -2.2 * P.mass / Math.sqrt(r * r + 2); pa.setY(i, (h * P.amp + well) * (r > 0.5 ? 1 : 0.5)); } pa.needsUpdate = true;
    const hp = (() => { const oo = orbit(Math.min(t, TC - 0.02)); return t > TC ? 0.6 * Math.exp(-(t - TC) * 3) * Math.cos((t - TC) * 20) : oo.A * Math.cos(2 * oo.phase); })(); hist.push(hp); if (hist.length > 300) hist.shift();
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, R0 = 3; const sx = 1 + 0.18 * hp * P.amp, sz = 1 - 0.18 * hp * P.amp; m4.makeTranslation(14 + Math.cos(a) * R0 * sx, 3, Math.sin(a) * R0 * sz); ring.setMatrixAt(k, m4); } ring.instanceMatrix.needsUpdate = true;
    const gg = pn.ctx, W = pn.cw, H = pn.ch; gg.clearRect(0, 0, W, H); gg.fillStyle = 'rgba(8,10,20,0.85)'; gg.fillRect(0, 0, W, H); gg.strokeStyle = '#7affd0'; gg.lineWidth = 2.5; gg.beginPath(); hist.forEach((v, i) => { const X = 8 + i / 299 * (W - 16), Y = H / 2 + 12 - v * 22; i ? gg.lineTo(X, Y) : gg.moveTo(X, Y); }); gg.stroke(); gg.fillStyle = '#dfe6ff'; gg.font = '600 22px Inter, sans-serif'; gg.fillText('Strain h(t): the chirp', 10, 26); pn.refresh(); }
  if (mode === 'poster') { for (let k = 0; k < 400; k++) step(1 / 30); } else step(0.01);
  return sim({ st, P, step(dt) { if (mode !== 'poster') step(Math.min(dt, 0.05)); },
    action(a) { if (a === 'restart') { t = 0; hist = []; } if (a === 'merge') t = TC - 1.5; if (a === 'slow') P.speed = 0.4; if (a === 'heavy') P.mass = 1.5; if (a === 'loud') P.amp = 2.5; },
    readouts: () => { const o = orbit(Math.min(t, TC - 0.02)); return [['Phase', t < TC - 2 ? 'inspiral' : t < TC ? 'plunge' : 'ringdown'], ['Separation', t < TC ? fmt(o.sep * 50, 0) + ' km (scaled)' : 'merged'], ['Wave frequency', t < TC ? fmt(o.f * 50, 0) + ' Hz (chirping up)' : '~250 Hz ringdown'], ['GW150914', '36 + 29 M☉ → 62 M☉, 3 M☉ radiated'], ['Strain at Earth', '~10⁻²¹ (a thousandth of a proton over 4 km)'], ['Exaggeration', fmt(P.amp, 1) + '× (real ripples are tiny)']]; } });
}
