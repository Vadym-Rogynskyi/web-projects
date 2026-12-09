// Tornado — a Rankine vortex: inside the core, air turns like a solid wheel (speed ∝ r); outside, speed falls
// off as 1/r. Near the ground air spirals inward and is flung upward. The wind speed maps onto the Enhanced
// Fujita (EF) scale of estimated 3-second gusts.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { wind: 150, core: 1, inflow: 1, ...params }; // wind in mph
  const st = stage(canvas, mode, { clear: 0x6a7280, sky: [[0, '#2a3038'], [0.55, '#5a6470'], [1, '#8a8a7a']], cam: { radius: 46, posterRadius: 36, phi: 1.38, theta: 0.3, target: [0, 12, 0], auto: 0.03 }, hemi: [0xbfc8d0, 0x5a5040, 1.1], sun: [0xfff2dc, 0.6, -20, 40, 10], fog: [0x6a7280, 50, 160] });
  const { scene } = st;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), new THREE.MeshStandardMaterial({ color: 0x5a6a3a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const cloud = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 4, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a4048, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); cloud.position.y = 34; scene.add(cloud);
  const base = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: 0x30363e, side: THREE.DoubleSide })); base.rotation.x = Math.PI / 2; base.position.y = 32; scene.add(base);
  // Condensation funnel (lathe), narrower toward the ground
  const prof = []; for (let i = 0; i <= 30; i++) { const y = i / 30; prof.push(new THREE.Vector2(0.4 + 2.8 * Math.pow(y, 2.2), y * 32)); }
  const funnel = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshStandardMaterial({ color: 0x8a9098, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); scene.add(funnel);
  // Debris and air particles
  const N = mode === 'embed' ? 4000 : 7000, p = new Float32Array(N * 3), s = new Float32Array(N * 3); // s: r, theta, y
  const reset = (i) => { s[i * 3] = 4 + Math.random() * 30; s[i * 3 + 1] = Math.random() * 6.28; s[i * 3 + 2] = Math.random() * 1.5; };
  for (let i = 0; i < N; i++) { reset(i); if (i % 3 === 0) { s[i * 3] = 1 + Math.random() * 3; s[i * 3 + 2] = Math.random() * 30; } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x4a4038, size: 0.45, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  let rot = 0;
  function update(dt) {
    const Rc = 2.5 * P.core, Vmax = P.wind / 150 * 22; // scene units/s at the core edge
    funnel.scale.set(P.core, 1, P.core); rot += dt * Vmax / Rc; funnel.rotation.y = rot;
    for (let i = 0; i < N; i++) {
      let r = s[i * 3], th = s[i * 3 + 1], y = s[i * 3 + 2];
      const vt = r < Rc ? Vmax * r / Rc : Vmax * Rc / r; // Rankine
      const vin = y < 4 ? -P.inflow * Vmax * 0.35 * Math.min(1, Rc * 2 / r) : (r < Rc * 1.6 ? 0 : -0.2);
      const vup = r < Rc * 1.8 ? Vmax * 0.5 : (y < 4 ? 0.5 : -0.4);
      r = Math.max(Rc * 0.5, r + vin * dt); th += vt / r * dt; y += vup * dt;
      if (y > 32 || y < 0) reset(i), r = s[i * 3], th = s[i * 3 + 1], y = s[i * 3 + 2];
      const flare = 1 + Math.pow(y / 32, 2.2) * 2.5; s[i * 3] = r; s[i * 3 + 1] = th; s[i * 3 + 2] = y;
      const rr = r < Rc * 1.8 ? r * flare : r;
      p[i * 3] = Math.cos(th) * rr; p[i * 3 + 1] = y; p[i * 3 + 2] = Math.sin(th) * rr;
    }
    pg.attributes.position.needsUpdate = true;
  }
  for (let k = 0; k < (mode === 'poster' ? 200 : 60); k++) update(1 / 30);
  const ef = (mph) => mph < 65 ? 'Below EF0' : mph <= 85 ? 'EF0' : mph <= 110 ? 'EF1' : mph <= 135 ? 'EF2' : mph <= 165 ? 'EF3' : mph <= 200 ? 'EF4' : 'EF5';
  return sim({
    st, P,
    action(a) { if (a === 'ef1') P.wind = 100; if (a === 'ef3') P.wind = 150; if (a === 'ef5') P.wind = 220; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [
      ['Peak wind', fmt(P.wind, 0) + ' mph (' + fmt(P.wind * 1.609, 0) + ' km/h)'],
      ['Enhanced Fujita rating', ef(P.wind)],
      ['Core radius (shown)', fmt(50 * P.core, 0) + ' m'],
      ['Wind at 2× core radius', fmt(P.wind / 2, 0) + ' mph'],
      ['Profile', 'Rankine vortex'],
    ],
  });
}
