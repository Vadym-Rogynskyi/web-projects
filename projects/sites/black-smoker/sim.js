// Black Smoker — a hydrothermal vent on the deep sea floor. Water heated to ~350 °C by magma carries dissolved
// metal sulfides; meeting 2 °C seawater they precipitate as black "smoke". The buoyant plume widens as it
// entrains water (spreading at about 6° half-angle) and bends with the current until it is neutrally buoyant.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { temp: 350, current: 0.3, worms: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x020812, cam: { radius: 34, posterRadius: 26, phi: 1.3, theta: 0.5, target: [0, 13, 0], auto: 0.03 }, hemi: [0x7fafdf, 0x1a1410, 1.1], sun: [0x9fc7ff, 0.5, 6, 30, 10], fog: [0x020812, 25, 70] });
  const { scene } = st; const r = rand(11);
  const floorG = new THREE.PlaneGeometry(80, 80, 80, 80); const fp = floorG.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(fp.getX(i) * 0.3) * 0.4 + Math.cos(fp.getY(i) * 0.25) * 0.4 + r() * 0.25);
  floorG.computeVertexNormals(); const floor = new THREE.Mesh(floorG, new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 1, flatShading: true })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // Chimney: stacked noisy cylinders
  const chim = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: 0x3a2e26, roughness: 0.95, flatShading: true });
  for (let k = 0; k < 9; k++) { const rr = 1.5 - k * 0.12, m = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.85, rr, 0.9, 9), cm); m.position.set((r() - 0.5) * 0.2, 0.45 + k * 0.85, (r() - 0.5) * 0.2); m.rotation.y = r() * 3; chim.add(m); }
  scene.add(chim); const top = new THREE.Vector3(0, 8, 0);
  const glow = new THREE.PointLight(0xff6a2a, 4, 12, 2); glow.position.set(0, 7.8, 0); scene.add(glow);
  // Tube worms
  const NW = 260, worms = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.6 }), NW);
  const plumes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshStandardMaterial({ color: 0xff2a3a, emissive: 0x801018 }), NW);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const wp = []; for (let i = 0; i < NW; i++) { const a = r() * 6.28, d = 1.6 + Math.pow(r(), 1.5) * 4, h = 0.6 + r() * 1.6; wp.push([Math.cos(a) * d, Math.sin(a) * d, h, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4]); }
  function placeWorms() { wp.forEach(([x, z, h, rx, rz], i) => { const s = P.worms >= 0.5 ? 1 : 0; e.set(rx, 0, rz); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, h * s, s)); worms.setMatrixAt(i, m4); const tp = new THREE.Vector3(0, h, 0).applyQuaternion(q).add(new THREE.Vector3(x, 0, z)); m4.compose(tp, q, new THREE.Vector3(s, s * 1.4, s)); plumes.setMatrixAt(i, m4); }); worms.instanceMatrix.needsUpdate = plumes.instanceMatrix.needsUpdate = true; }
  placeWorms(); scene.add(worms, plumes);
  // Plume particles
  const N = mode === 'embed' ? 2500 : 4500, pp = new Float32Array(N * 3), age = new Float32Array(N), seed = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { age[i] = r() * 12; seed[i * 2] = r() * 6.28; seed[i * 2 + 1] = Math.sqrt(r()); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x3a3530, size: 1.4, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, opacity: 0.85, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  let rise = 0;
  function update(dt) {
    const B = (P.temp - 2) / 348, w0 = 7 * Math.sqrt(B) + 0.6; rise = 0; // rise speed scales with sqrt(buoyancy)
    const Hn = 8 + 26 * Math.pow(B, 0.25) / (1 + P.current * 1.5); // neutral height falls with cross-current
    for (let i = 0; i < N; i++) {
      age[i] += dt; let a = age[i];
      // height from integrating w = w0 / (1 + y/4) → y(t)
      let y = 4 * (Math.sqrt(1 + w0 * a / 2) - 1); if (y > Hn) y = Hn + (y - Hn) * 0.15;
      if (a > 14 || y > Hn + 4) { age[i] = 0; a = 0; y = 0; }
      const rad = 0.3 + y * 0.105 * seed[i * 2 + 1] * (y > Hn ? 2.4 : 1), th = seed[i * 2] + a * 0.6;
      pp[i * 3] = Math.cos(th) * rad + P.current * a * 1.4; pp[i * 3 + 1] = top.y + y; pp[i * 3 + 2] = Math.sin(th) * rad;
      rise = Math.max(rise, y);
    }
    pg.attributes.position.needsUpdate = true; glow.intensity = 1 + 4 * B; pts.material.color.setHSL(0.07, 0.12, P.temp > 250 ? 0.14 : 0.6);
  }
  for (let k = 0; k < (mode === 'poster' ? 300 : 120); k++) update(1 / 30);
  return sim({
    st, P,
    set(k) { if (k === 'worms') placeWorms(); },
    action(a) { if (a === 'calm') P.current = 0; if (a === 'strong') P.current = 1.2; if (a === 'cool') P.temp = 60; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [
      ['Vent fluid temperature', fmt(P.temp, 0) + ' °C'],
      ['Seawater temperature', '≈ 2 °C'],
      ['Cross-current', fmt(P.current, 2) + ' (relative)'],
      ['Plume height (shown)', fmt(rise * 12, 0) + ' m (scaled)'],
      ['Smoke colour', P.temp > 250 ? 'Black (metal sulfides)' : 'White (cooler, barite/silica)'],
    ],
  });
}
