// Doppler Effect — a moving source emits wavefronts that expand at the wave speed from where the source WAS.
// Ahead of it they bunch up (higher pitch), behind they stretch out (lower pitch): f' = f / (1 ∓ v/c).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { mach: 0.5, freq: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x070b14, cam: { radius: 62, posterRadius: 50, phi: 0.62, theta: 0.2, auto: 0.02 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1, 10, 30, 10], fog: [0x070b14, 60, 140] });
  const { scene } = st; const C = 8; // wave speed (units/s)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x0c1420, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.6; scene.add(floor);
  const src = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffb454, emissive: 0x804010 })); scene.add(src);
  const mk = (col, x) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.6, 12), new THREE.MeshStandardMaterial({ color: col })); b.position.y = 0.2; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), b.material); h.position.y = 1.3; g.add(h); g.position.x = x; scene.add(g); return g; };
  mk(0x5fd0ff, 26); mk(0xff5c8a, -26);
  const RING = 64, MAXR = 40, rings = [];
  for (let i = 0; i < MAXR; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RING + 1) * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0 })); l.frustumCulled = false; scene.add(l); rings.push({ l, x: 0, t: -1 }); }
  let t = 0, sx = -25, next = 0, k = 0;
  function update(dt) {
    const v = P.mach * C; t += dt; sx += v * dt; if (sx > 25) { sx = -25; rings.forEach((r) => (r.t = -1)); }
    src.position.x = sx; next -= dt;
    if (next <= 0) { next = 1 / P.freq; const r = rings[k++ % MAXR]; r.x = sx; r.t = t; }
    for (const r of rings) { if (r.t < 0) { r.l.material.opacity = 0; continue; } const R = (t - r.t) * C; if (R > 45) { r.t = -1; continue; } const a = r.l.geometry.attributes.position; for (let j = 0; j <= RING; j++) { const th = j / RING * Math.PI * 2; a.setXYZ(j, r.x + Math.cos(th) * R, 0, Math.sin(th) * R); } a.needsUpdate = true; r.l.material.opacity = Math.max(0, 0.9 - R / 50); r.l.material.color.setHSL(0.55 - 0.05 * R / 45, 0.8, 0.65); }
  }
  for (let i = 0; i < (mode === 'poster' ? 260 : 60); i++) update(1 / 30);
  const fa = () => P.freq / (1 - P.mach), fb = () => P.freq / (1 + P.mach);
  return sim({ st, P,
    action(a) { if (a === 'still') P.mach = 0; if (a === 'car') P.mach = 0.08; if (a === 'fast') P.mach = 0.9; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Source speed', fmt(P.mach * 100, 0) + '% of wave speed'], ['Emitted frequency', fmt(P.freq, 2) + ' waves/s'], ['Heard ahead (blue)', fmt(fa(), 2) + ' waves/s (×' + fmt(1 / (1 - P.mach), 2) + ')'], ['Heard behind (pink)', fmt(fb(), 2) + ' waves/s (×' + fmt(1 / (1 + P.mach), 2) + ')'], ['Car horn at 30 m/s', '+9.6% ahead, −8.0% behind']] });
}
