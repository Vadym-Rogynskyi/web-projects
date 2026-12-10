// Polymer Chain — plastics, DNA and rubber are long chains of repeating units. Jostled by heat, a flexible chain
// curls into a random coil whose size grows only like √N (a random walk). Stiffness and pulling change that:
// stretch the ends and the chain straightens, which is why rubber pulls back (entropy elasticity).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 120, stiff: 0.3, pull: 0, temp: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x080710, cam: { radius: 19, posterRadius: 21, phi: 1.2, theta: 0.5, auto: 0.03 }, hemi: [0xffffff, 0x302040, 1.1], sun: [0xffffff, 1.5, 10, 20, 10] });
  const { scene } = st; let x = [], N = 0, tube = null, beads = null, endA, endB, Ree = 0, avg = 0, cnt = 0;
  const pin = (c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })); scene.add(m); return m; };
  endA = pin(0xff5a7a); endB = pin(0x5ad0ff);
  function reset() { N = Math.round(P.n); x = [new THREE.Vector3()]; for (let i = 1; i < N; i++) { const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); x.push(x[i - 1].clone().add(d)); } const c = x.reduce((a, b) => a.add(b.clone()), new THREE.Vector3()).multiplyScalar(1 / N); x.forEach((p) => p.sub(c)); avg = 0; cnt = 0;
    if (beads) scene.remove(beads); beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.3 }), N); beads.frustumCulled = false; scene.add(beads); const col = new THREE.Color(); for (let i = 0; i < N; i++) { col.setHSL(0.95 - 0.45 * i / N, 0.75, 0.58); beads.setColorAt(i, col); } }
  function relax(dt) { const T = P.temp * 0.35; for (let it = 0; it < 3; it++) {
      for (let i = 0; i < N; i++) x[i].add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(T));
      for (let i = 1; i + 1 < N; i++) { const mid = x[i - 1].clone().add(x[i + 1]).multiplyScalar(0.5); x[i].lerp(mid, P.stiff * 0.5); }
      if (P.pull > 0) { const f = P.pull * 0.04; x[0].x -= f; x[N - 1].x += f; }
      for (let k = 0; k < 6; k++) { for (let i = 1; i < N; i++) { const d = x[i].clone().sub(x[i - 1]); const l = d.length() || 1e-6; const c = d.multiplyScalar((l - 1) / l * 0.5); x[i - 1].add(c); x[i].sub(c); }
        for (let i = 2; i < N; i++) { const d = x[i].clone().sub(x[i - 2]); const l = d.length(); if (l < 0.9) { const c = d.multiplyScalar((l - 0.9) / (l || 1) * 0.5); x[i - 2].add(c); x[i].sub(c); } } }
      const c = x.reduce((a, b) => a.add(b.clone()), new THREE.Vector3()).multiplyScalar(1 / N); x.forEach((p) => p.sub(c)); }
    Ree = x[0].distanceTo(x[N - 1]); avg += Ree * Ree; cnt++; }
  const m4 = new THREE.Matrix4();
  function draw() { if (tube) { scene.remove(tube); tube.geometry.dispose(); } tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(x), N * 3, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0xd8d0f0, roughness: 0.5 })); scene.add(tube);
    for (let i = 0; i < N; i++) { m4.makeTranslation(x[i].x, x[i].y, x[i].z); beads.setMatrixAt(i, m4); } beads.instanceMatrix.needsUpdate = true; beads.instanceColor.needsUpdate = true; endA.position.copy(x[0]); endB.position.copy(x[N - 1]); }
  reset(); for (let i = 0; i < (mode === 'poster' ? 300 : 60); i++) relax(0.03); draw();
  return sim({ st, P, set(k) { if (k === 'n') reset(); if (k === 'stiff' || k === 'pull' || k === 'temp') { avg = 0; cnt = 0; } },
    step(dt) { if (mode === 'poster') return; relax(dt); draw(); },
    action(a) { if (a === 'stretch') { P.pull = 3; avg = 0; cnt = 0; } if (a === 'release') { P.pull = 0; avg = 0; cnt = 0; } if (a === 'stiff') { P.stiff = 0.9; avg = 0; cnt = 0; } if (a === 'reset') reset(); },
    readouts: () => [['Segments N', String(N)], ['End-to-end distance now', fmt(Ree, 1) + ' segment lengths'], ['Average (rms) so far', cnt ? fmt(Math.sqrt(avg / cnt), 1) : '—'], ['Random-walk prediction √N', fmt(Math.sqrt(N), 1)], ['Fully stretched length', String(N - 1)]] });
}
