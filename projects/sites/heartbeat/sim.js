// Heartbeat — a sheet of heart muscle as an excitable medium (Barkley model). A pacemaker sends
// tidy waves across it; break one and it curls into a spiral that races on its own, like an arrhythmia.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { pace: 1, speed: 1, ...params };
  const N = mode === 'embed' ? 120 : 150; let u = new Float32Array(N * N), v = new Float32Array(N * N), un = new Float32Array(N * N);
  const a = 0.75, b = 0.06, eps = 0.02, dt = 0.012, h = 0.45, D = dt / (h * h);
  let time = 0, lastPace = -99, lastHit = -99, intervals = [], probeOn = false, shocks = 0;
  const PACE = 11; // model time units between pacemaker beats (~ 70 beats per minute)
  function step() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, U = u[i], V = v[i];
      const lap = (u[y * N + Math.max(0, x - 1)] + u[y * N + Math.min(N - 1, x + 1)] + u[Math.max(0, y - 1) * N + x] + u[Math.min(N - 1, y + 1) * N + x] - 4 * U);
      un[i] = Math.min(1, Math.max(0, U + dt / eps * U * (1 - U) * (U - (V + b) / a) + D * lap));
      v[i] = V + dt * (U - V);
    }
    [u, un] = [un, u]; time += dt;
    if (P.pace >= 0.5 && time - lastPace > PACE) { lastPace = time; for (let y = 0; y < N; y++) for (let x = 0; x < 4; x++) u[y * N + x] = 1; }
    const pv = u[(N >> 1) * N + (N * 0.75 | 0)];
    if (pv > 0.6 && !probeOn) { probeOn = true; if (lastHit > 0) { intervals.push(time - lastHit); if (intervals.length > 5) intervals.shift(); } lastHit = time; } else if (pv < 0.2) probeOn = false;
  }
  function breakWave() { for (let y = 0; y < N / 2; y++) for (let x = 0; x < N; x++) { u[y * N + x] = 0; v[y * N + x] = 0; } }
  function shock() { for (let i = 0; i < N * N; i++) { u[i] = 1; } shocks++; }
  const st = stage(canvas, mode, { clear: 0x14050a, cam: { radius: 7.2, posterRadius: 5.8, phi: 0.78, theta: 0.25, auto: 0.02 }, hemi: [0xffe3e3, 0x200308, 0.8], sun: [0xffffff, 1.9, 3, 6, 4], fog: [0x14050a, 8, 22] });
  const { scene } = st;
  const geo = new THREE.PlaneGeometry(5, 5, N - 1, N - 1); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice(); const col = new Float32Array(base.length); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tissue = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color(0xff9a9a) })); scene.add(tissue);
  const node = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe08a })); node.position.set(-2.55, 0.1, 0); scene.add(node);
  const probe = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: 0.8, roughness: 0.2 })); probe.rotation.x = Math.PI; probe.position.set(1.25, 0.45, 0); scene.add(probe);
  const cRest = new THREE.Color(0x5a0f1c), cMid = new THREE.Color(0xd8314a), cHot = new THREE.Color(0xfff0b0), cRef = new THREE.Color(0x2a3a7a), c = new THREE.Color();
  function draw() {
    const p = geo.attributes.position.array;
    for (let i = 0; i < N * N; i++) {
      const U = u[i], V = v[i], x = base[i * 3], z = base[i * 3 + 2];
      p[i * 3 + 1] = -0.06 * (x * x + z * z) + U * 0.18;
      c.copy(cRest).lerp(cRef, Math.min(1, V * 1.1) * 0.5); if (U > 0.05) c.lerp(U > 0.6 ? cHot : cMid, Math.min(1, U * 1.3));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  // warm up with a few paced beats; the poster shows a spiral already turning
  for (let k = 0; k < 2600; k++) step();
  if (mode === 'poster') { breakWave(); for (let k = 0; k < 2200; k++) step(); }
  draw();
  const rhythm = () => {
    if (intervals.length < 2) return ['Starting…', NaN];
    const m = intervals.reduce((s, x) => s + x, 0) / intervals.length, bpm = 70 * PACE / m;
    return [m < PACE * 0.75 ? 'Re-entrant spiral (fast, like tachycardia)' : P.pace >= 0.5 ? 'Paced, regular rhythm' : 'Irregular', bpm];
  };
  return sim({
    st, P,
    action(a) { if (a === 'break') breakWave(); if (a === 'shock') shock(); if (a === 'reset') { u.fill(0); v.fill(0); intervals = []; } },
    step() { if (mode === 'poster') return; const n = Math.round(26 * P.speed); for (let k = 0; k < n; k++) step(); draw(); node.scale.setScalar(time - lastPace < 0.6 ? 1.8 : 1); },
    readouts: () => { const [r, bpm] = rhythm(); return [
      ['Rhythm at probe', r],
      ['Rate (scaled)', isNaN(bpm) ? '—' : fmt(bpm, 0) + ' beats per minute'],
      ['Pacemaker', P.pace >= 0.5 ? 'On (~70 bpm)' : 'Off'],
      ['Shocks delivered', String(shocks)],
    ]; },
  });
}
