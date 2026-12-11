// Maglev: the train floats on magnetic force and is pushed by a travelling magnetic wave. Electromagnets under the
// guideway arms pull up toward the rail; a feedback controller adjusts their current hundreds of times a second to
// hold a ~10 mm gap (left alone, magnetic attraction is unstable). Coils along the track switch polarity in sequence:
// a linear motor whose wave speed sets the train's speed. No wheels, so no rolling friction.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 300, kp: 1, bump: 0.5, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0d12, cam: { radius: 20, posterRadius: 16, phi: 1.2, theta: 0.65, target: [0, 1.2, 0], auto: 0.01 }, hemi: [0xdfe8ff, 0x202530, 1.1], sun: [0xffffff, 1.6, 10, 14, 8] });
  const { scene } = st; const L = 60;
  const guide = new THREE.Mesh(new THREE.BoxGeometry(L, 0.8, 2.2), new THREE.MeshStandardMaterial({ color: 0x8a909a, roughness: 0.7 })); guide.position.y = -0.4; scene.add(guide);
  for (let i = -L / 2; i <= L / 2; i += 6) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4, 0.8), new THREE.MeshStandardMaterial({ color: 0x6a707a })); p.position.set(i, -2.8, 0); scene.add(p); }
  const NC = 60, coils = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.25, 0.5), new THREE.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.8 }), NC * 2); coils.frustumCulled = false; scene.add(coils);
  const train = new THREE.Group(); scene.add(train); const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 9, 8, 24).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2f4f8, metalness: 0.3, roughness: 0.25 })); body.position.y = 1.85; body.scale.set(1, 0.9, 1); train.add(body); const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.18, 2.52), new THREE.MeshStandardMaterial({ color: 0x2a6ad8 })); stripe.position.y = 1.5; train.add(stripe); const win = new THREE.Mesh(new THREE.BoxGeometry(8, 0.45, 2.5), new THREE.MeshStandardMaterial({ color: 0x1a2030, metalness: 0.6, roughness: 0.2 })); win.position.y = 2.25; train.add(win);
  [-1, 1].forEach((s) => { const arm = new THREE.Mesh(new THREE.BoxGeometry(9, 1.1, 0.3), new THREE.MeshStandardMaterial({ color: 0x505865 })); arm.position.set(0, 0.0, s * 1.3); train.add(arm); const hook = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 0.6), new THREE.MeshStandardMaterial({ color: 0x505865 })); hook.position.set(0, -0.95, s * 1.05); train.add(hook); });
  const pn = panel(2.2, 1.0, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.6, 1.75, -7.5);
  let gap = 10, vel = 0, I = 0, integ = 0, phase = 0, T = 0, hist = []; const m4 = new THREE.Matrix4(), c = new THREE.Color();
  function step(dt) { const h = 1 / 400; for (let k = 0; k < Math.round(dt / h); k++) { T += h; const target = 10, e = gap - target; integ += e * h; const dist = P.bump * 120 * Math.sin(T * 9) * Math.exp(-(((T % 4) - 1) ** 2) * 6); I = Math.max(0, 1 + P.kp * (0.3 * e + 0.5 * integ + 0.02 * vel)); const F = I * I * (target / Math.max(2, gap)) ** 2; vel += (400 * (1 - F) + dist) * h; gap += vel * h; if (gap < 1) { gap = 1; vel = 0; } if (gap > 30) { gap = 30; vel = 0; } }
    hist.push(gap); if (hist.length > 200) hist.shift(); phase += dt * P.speed / 3.6 / 20;
    for (let i = 0; i < NC; i++) { const x = -L / 2 + (i + 0.5) * L / NC; const pol = Math.sin((x * 0.6 - phase * 6)); [-1, 1].forEach((s, j) => { m4.makeTranslation(x, 0.12, s * 0.9); coils.setMatrixAt(i * 2 + j, m4); coils.setColorAt(i * 2 + j, c.setHSL(pol > 0 ? 0.0 : 0.6, 0.85, 0.25 + 0.35 * Math.abs(pol))); }); } coils.instanceMatrix.needsUpdate = true; coils.instanceColor.needsUpdate = true;
    train.position.set(((T * P.speed / 3.6 * 0.06) % (L + 12)) - L / 2 - 6, (gap - 10) * 0.03, 0); body.position.y = 1.85;
    const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,10,20,0.85)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#6aff9a'; g.setLineDash([5, 5]); const y = (v) => H - 10 - (v / 20) * (H - 40); g.beginPath(); g.moveTo(0, y(10)); g.lineTo(W, y(10)); g.stroke(); g.setLineDash([]); g.strokeStyle = '#5ad0ff'; g.lineWidth = 3; g.beginPath(); hist.forEach((v, k) => { const X = 8 + k / 199 * (W - 16); k ? g.lineTo(X, y(v)) : g.moveTo(X, y(v)); }); g.stroke(); g.fillStyle = '#dfe6ff'; g.font = '600 22px Inter, sans-serif'; g.fillText('Air gap ' + gap.toFixed(1) + ' mm', 12, 26); pn.refresh(); }
  step(0.05); if (mode === 'poster') { for (let k = 0; k < 30; k++) step(0.05); }
  return sim({ st, P, step(dt) { if (mode !== 'poster') step(Math.max(1 / 400, dt)); },
    action(a) { if (a === 'shanghai') P.speed = 431; if (a === 'chuo') P.speed = 505; if (a === 'slow') P.speed = 100; if (a === 'stiff') P.kp = 2; if (a === "loose") P.kp = 0.5; if (a === 'gust') P.bump = 2; if (a === 'calm') P.bump = 0; },
    readouts: () => [['Speed', fmt(P.speed, 0) + ' km/h'], ['Air gap', fmt(gap, 1) + ' mm (target 10)'], ['Magnet current', fmt(I * 100, 0) + '% of hover'], ['Linear-motor wave', fmt(P.speed / 3.6, 0) + ' m/s along the track'], ['Records', 'Shanghai 431 km/h (service), L0 603 km/h (test)']] });
}
