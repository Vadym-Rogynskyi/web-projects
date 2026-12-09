// Brownian Motion — a pollen grain jiggles in water because invisible molecules keep bumping into it.
// Einstein showed in 1905 that its wandering spreads as √t, which let Perrin count atoms in 1908.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { temp: 1, size: 1, show: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x041018, cam: { radius: 34, posterRadius: 27, phi: 1.1, theta: 0.5, auto: 0.02 }, hemi: [0xbfefff, 0x02080c, 0.8], sun: [0xffffff, 1.4, 10, 20, 10], fog: [0x041018, 40, 90] });
  const { scene } = st; const B = 16;
  scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(B * 2, B * 2, B * 2)), new THREE.LineBasicMaterial({ color: 0x2a5a7a, transparent: true, opacity: 0.5 })));
  const NM = mode === 'embed' ? 1500 : 2600, mp = new Float32Array(NM * 3), mv = new Float32Array(NM * 3);
  for (let i = 0; i < NM * 3; i++) { mp[i] = (Math.random() - 0.5) * 2 * B; mv[i] = (Math.random() - 0.5) * 2; }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const mols = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0x6fd0ff, size: 0.45, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); mols.frustumCulled = false; scene.add(mols);
  const grain = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), new THREE.MeshStandardMaterial({ color: 0xffc84a, roughness: 0.6, flatShading: true })); scene.add(grain);
  const gv = new THREE.Vector3(); const TR = 2000, trail = [], tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3));
  const tl = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xff8a5c, transparent: true, opacity: 0.85 })); tl.frustumCulled = false; scene.add(tl);
  let t = 0, msd = 0, start = new THREE.Vector3(), hits = 0;
  function update(dt) {
    const s = Math.sqrt(P.temp), R = 1.6 * P.size, Mg = 6 * P.size ** 3; grain.scale.setScalar(P.size);
    for (let i = 0; i < NM; i++) {
      const o = i * 3; for (let k = 0; k < 3; k++) { mp[o + k] += mv[o + k] * s * dt * 6; if (mp[o + k] > B || mp[o + k] < -B) { mv[o + k] *= -1; mp[o + k] = Math.max(-B, Math.min(B, mp[o + k])); } }
      const dx = mp[o] - grain.position.x, dy = mp[o + 1] - grain.position.y, dz = mp[o + 2] - grain.position.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d, nz = dz / d, vn = mv[o] * nx + mv[o + 1] * ny + mv[o + 2] * nz; if (vn < 0) { mv[o] -= 2 * vn * nx; mv[o + 1] -= 2 * vn * ny; mv[o + 2] -= 2 * vn * nz; gv.x += 2 * vn * nx / Mg; gv.y += 2 * vn * ny / Mg; gv.z += 2 * vn * nz / Mg; hits++; } }
    }
    gv.multiplyScalar(1 - dt * 1.5); grain.position.addScaledVector(gv, dt * 6 * s);
    for (const k of ['x', 'y', 'z']) if (Math.abs(grain.position[k]) > B - 2) { grain.position[k] = Math.sign(grain.position[k]) * (B - 2); gv[k] *= -1; }
    grain.rotation.x += gv.y * dt; grain.rotation.y += gv.x * dt;
    t += dt; trail.push(grain.position.clone()); if (trail.length > TR) trail.shift(); const a = tg.attributes.position.array; trail.forEach((p, i) => { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.z; }); tg.setDrawRange(0, trail.length); tg.attributes.position.needsUpdate = true;
    msd = grain.position.distanceToSquared(start); mg.attributes.position.needsUpdate = true; mols.visible = P.show >= 0.5;
  }
  for (let k = 0; k < (mode === 'poster' ? 1400 : 200); k++) update(1 / 30);
  return sim({
    st, P,
    action(a) { if (a === 'reset') { grain.position.set(0, 0, 0); gv.set(0, 0, 0); trail.length = 0; start.set(0, 0, 0); t = 0; hits = 0; } if (a === 'hide') P.show = P.show >= 0.5 ? 0 : 1; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [
      ['Molecules shown', NM.toLocaleString('en-US')],
      ['Collisions with the grain', hits.toLocaleString('en-US')],
      ['Distance from start', fmt(Math.sqrt(msd), 1) + ' units'],
      ['Temperature', fmt(P.temp, 2) + '× (faster molecules)'],
      ['Grain size', fmt(P.size, 2) + '× (heavier, slower)'],
    ],
  });
}
