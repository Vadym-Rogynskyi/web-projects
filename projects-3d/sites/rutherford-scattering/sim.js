// Rutherford's gold-foil experiment. Alpha particles fly at a gold nucleus and are pushed away by Coulomb repulsion;
// most pass almost straight through, but a few bounce right back. The scattering angle follows tan(θ/2) = d/(2b), where
// b is the impact parameter, and the counts follow 1/sin⁴(θ/2) — proof that the atom's positive charge is tiny and dense.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { energy: 1, rate: 12, charge: 79, ...params };
  const st = stage(canvas, mode, { clear: 0x06070c, cam: { radius: 25, posterRadius: 21, phi: 0.75, theta: 0.3, auto: 0.015 }, hemi: [0xffffff, 0x223, 1.0], sun: [0xffffff, 1.2, 10, 20, 8] });
  const { scene } = st; const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd23a })); scene.add(nuc); nuc.add(new THREE.PointLight(0xffd23a, 10, 10));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.6, 8, 96, Math.PI * 2), new THREE.MeshStandardMaterial({ color: 0x2a3a2a, emissive: 0x000000, transparent: true, opacity: 0.6 })); ring.rotation.x = Math.PI / 2; scene.add(ring);
  const BINS = 36, hits = new Array(BINS).fill(0), bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1, 0.6), new THREE.MeshBasicMaterial({ color: 0x6aff9a }), BINS); bars.frustumCulled = false; scene.add(bars);
  const MAXA = 60, alphas = []; const trails = []; for (let i = 0; i < MAXA; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffa07a, transparent: true, opacity: 0.9 })); l.frustumCulled = false; scene.add(l); trails.push(l); }
  let acc = 0, total = 0, back = 0; const m4 = new THREE.Matrix4();
  const k = () => 1.2 * P.charge / 79 / P.energy; // strength: closest approach d = k
  function spawn() { const slot = alphas.length < MAXA ? alphas.length : alphas.findIndex((a) => a.done); if (slot < 0) return; const b = (Math.random() * 2 - 1) * 6, z = (Math.random() * 2 - 1) * 1.5; alphas[slot] = { p: new THREE.Vector3(-16, z * 0.2, b), v: new THREE.Vector3(9, 0, 0), n: 0, done: false, slot, b: Math.hypot(b, z * 0.2) }; trails[slot].material.opacity = 0.8; }
  function step(dt) { for (const a of alphas) { if (!a || a.done) continue; for (let s = 0; s < 6; s++) { const h = dt / 6, r = a.p.length(); const f = a.p.clone().multiplyScalar(k() * 81 / Math.pow(Math.max(r, 0.2), 3)); a.v.addScaledVector(f, h); a.p.addScaledVector(a.v, h); } const pa = trails[a.slot].geometry.attributes.position; if (a.n < 400) { pa.setXYZ(a.n++, a.p.x, a.p.y, a.p.z); pa.needsUpdate = true; trails[a.slot].geometry.setDrawRange(0, a.n); }
      if (a.p.length() > 14) { a.done = true; const th = Math.acos(Math.max(-1, Math.min(1, a.v.x / a.v.length()))); const bin = Math.min(BINS - 1, Math.floor(th / Math.PI * BINS)); hits[bin]++; total++; if (th > Math.PI / 2) back++; } }
    alphas.forEach((a) => { if (a && a.done) trails[a.slot].material.opacity *= 0.96; }); const mx = Math.max(1, ...hits.map((v, i) => Math.log10(1 + v))); hits.forEach((v, i) => { const th = (i + 0.5) / BINS * Math.PI, hh = 0.2 + Math.log10(1 + v) / mx * 4; m4.makeRotationY(th).setPosition(Math.cos(th) * 15.5, hh / 2, -Math.sin(th) * 15.5); m4.scale(new THREE.Vector3(1, hh, 1)); bars.setMatrixAt(i, m4); }); bars.instanceMatrix.needsUpdate = true; }
  if (mode === 'poster') { for (let i = 0; i < 300; i++) { if (i % 5 === 0) spawn(); step(1 / 30); } }
  return sim({ st, P, step(dt) { if (mode === 'poster') return; acc += dt * P.rate; while (acc > 1) { acc--; spawn(); } step(Math.min(dt, 0.04)); },
    action(a) { if (a === 'slow') P.energy = 0.5; if (a === 'fast') P.energy = 2.5; if (a === 'gold') P.charge = 79; if (a === 'aluminium') P.charge = 13; if (a === 'flood') P.rate = 60; },
    readouts: () => [['Alphas detected', String(total)], ['Bounced back (>90°)', String(back) + (total ? ' (' + fmt(back / total * 100, 1) + '%)' : '')], ['Nucleus charge Z', String(Math.round(P.charge)) + (Math.round(P.charge) === 79 ? ' (gold)' : '')], ['Closest head-on approach', fmt(k() * 3.3, 1) + ' × 10⁻¹⁴ m (scaled)'], ['Rule', 'tan(θ/2) = d / 2b; counts ∝ 1/sin⁴(θ/2)']] });
}
