// Three-Body Problem — Newton's gravity for three stars has no general formula. A few special orbits exist,
// like the figure-eight found by Moore (1993) and proven by Chenciner & Montgomery (2000). Nudge it and chaos
// follows. Integrated with a velocity-Verlet scheme and tiny time steps (G = m = 1).
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { nudge: 0, preset: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x030308, cam: { radius: 16, posterRadius: 12, phi: 0.9, theta: 0.3, auto: 0.03 }, hemi: false, sun: false, starsN: 2500, starsR: 120 });
  const { scene } = st; const COLS = [0xffb454, 0x5fd0ff, 0xff5c8a], SC = 4;
  const bodies = COLS.map((c) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), color: c, blending: THREE.AdditiveBlending })); s.scale.setScalar(1.4); scene.add(s); const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.add(core); return s; });
  const TR = 1500, trails = COLS.map((c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.8 })); l.frustumCulled = false; scene.add(l); return l; });
  let x, v, m, t, n;
  function reset() {
    t = 0; n = 0;
    if (Math.round(P.preset) === 0) { const p = [0.97000436, -0.24308753], w = [-0.93240737, -0.86473146]; m = [1, 1, 1]; x = [[p[0], p[1]], [-p[0], -p[1]], [0, 0]]; v = [[-w[0] / 2, -w[1] / 2], [-w[0] / 2, -w[1] / 2], [w[0], w[1]]]; }
    else { m = [3, 4, 5]; x = [[1, 3], [-2, -1], [1, -1]]; v = [[0, 0], [0, 0], [0, 0]]; } // Pythagorean problem (Burrau, 1913)
    x[0][0] += P.nudge * 0.01;
    if (Math.round(P.preset) === 1) { const cx = (3 * 1 + 4 * -2 + 5 * 1) / 12, cy = (3 * 3 + 4 * -1 + 5 * -1) / 12; x.forEach((p) => { p[0] -= cx; p[1] -= cy; }); }
  }
  const accel = () => { const a = [[0, 0], [0, 0], [0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const dx = x[j][0] - x[i][0], dy = x[j][1] - x[i][1], r2 = dx * dx + dy * dy + 1e-4, r3 = r2 * Math.sqrt(r2); a[i][0] += m[j] * dx / r3; a[i][1] += m[j] * dy / r3; } return a; };
  function update(dt) {
    const sub = 400, h = dt * P.speed * (Math.round(P.preset) ? 0.6 : 1) / sub; let a = accel();
    for (let k = 0; k < sub; k++) { for (let i = 0; i < 3; i++) { v[i][0] += a[i][0] * h / 2; v[i][1] += a[i][1] * h / 2; x[i][0] += v[i][0] * h; x[i][1] += v[i][1] * h; } a = accel(); for (let i = 0; i < 3; i++) { v[i][0] += a[i][0] * h / 2; v[i][1] += a[i][1] * h / 2; } }
    t += dt * P.speed; const sc = Math.round(P.preset) ? 1.3 : SC;
    for (let i = 0; i < 3; i++) { bodies[i].position.set(x[i][0] * sc, 0, -x[i][1] * sc); const pa = trails[i].geometry.attributes.position; if (n < TR) { pa.setXYZ(n, x[i][0] * sc, 0, -x[i][1] * sc); } else { pa.copyWithin(0, 3, TR * 3); pa.setXYZ(TR - 1, x[i][0] * sc, 0, -x[i][1] * sc); } pa.needsUpdate = true; trails[i].geometry.setDrawRange(0, Math.min(n + 1, TR)); }
    n++;
  }
  reset(); for (let i = 0; i < (mode === 'poster' ? 700 : 1); i++) update(1 / 60);
  const energy = () => { let K = 0, U = 0; for (let i = 0; i < 3; i++) { K += 0.5 * m[i] * (v[i][0] ** 2 + v[i][1] ** 2); for (let j = i + 1; j < 3; j++) U -= m[i] * m[j] / Math.hypot(x[i][0] - x[j][0], x[i][1] - x[j][1]); } return K + U; };
  const E0 = { v: energy() };
  return sim({ st, P, set(k) { if (k !== 'speed') { reset(); E0.v = energy(); } },
    action(a) { if (a === 'eight') { P.preset = 0; P.nudge = 0; } if (a === 'nudge') { P.preset = 0; P.nudge = 3; } if (a === 'pyth') { P.preset = 1; P.nudge = 0; } reset(); E0.v = energy(); },
    step(dt) { if (mode !== 'poster') update(Math.min(dt, 1 / 30)); },
    readouts: () => [['Orbit', Math.round(P.preset) ? 'Pythagorean 3-4-5 (chaotic)' : 'Figure-eight'], ['Nudge', fmt(P.nudge * 0.01, 2) + ' units'], ['Time', fmt(t, 1)], ['Energy (conserved)', fmt(energy(), 4)], ['Energy drift', fmt(Math.abs((energy() - E0.v) / E0.v) * 100, 4) + '%']] });
}
