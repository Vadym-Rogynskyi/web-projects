// Jellyfish — moon jellies pulse through dark water. Each contraction of the bell pushes water out
// and the jelly glides upward, trailing soft tentacles that follow like chains of beads.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { pulse: 1, glow: 1, count: 7, ...params };
  const st = stage(canvas, mode, { clear: 0x02101e, sky: [[0, '#0a4a78'], [0.4, '#062a48'], [1, '#010810']], fog: [0x031a30, 15, 70], cam: { radius: 34, posterRadius: 26, phi: 1.5, theta: 0.2, target: [0, 6, 0], auto: 0.02 }, hemi: [0x5fb4ff, 0x000510, 0.6], sun: [0x9fd8ff, 0.8, 0, 40, 10] });
  const { scene } = st; const r = rand(13);
  const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 3000 }, () => (r() - 0.5) * 80), 3)), new THREE.PointsMaterial({ color: 0x9fc8e8, size: 0.12, transparent: true, opacity: 0.5 })); scene.add(snow); // marine snow
  const jellies = [];
  for (let j = 0; j < 9; j++) {
    const g = new THREE.Group(); scene.add(g);
    const hue = [0.55, 0.62, 0.8, 0.5, 0.9][j % 5];
    const bellG = new THREE.SphereGeometry(2, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.55); const base = bellG.attributes.position.array.slice();
    const bell = new THREE.Mesh(bellG, new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setHSL(hue, 0.6, 0.75), transmission: 0.6, transparent: true, opacity: 0.55, roughness: 0.15, emissive: new THREE.Color().setHSL(hue, 0.8, 0.3), side: THREE.DoubleSide, depthWrite: false })); g.add(bell);
    const gonads = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.18, 8, 4 * 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(hue + 0.05, 0.7, 0.65) })); gonads.rotation.x = Math.PI / 2; gonads.position.y = 1.3; g.add(gonads);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(160,220,255,0.6)', 'rgba(80,160,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: new THREE.Color().setHSL(hue, 0.8, 0.7) })); halo.scale.setScalar(9); g.add(halo);
    const NT = 16, SEG = 18, tent = [];
    for (let k = 0; k < NT; k++) { const a = k / NT * Math.PI * 2, pts = Array.from({ length: SEG }, (_, s) => new THREE.Vector3(Math.cos(a) * 1.8, -s * 0.5, Math.sin(a) * 1.8)); const geo = new THREE.BufferGeometry().setFromPoints(pts); const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color().setHSL(hue, 0.7, 0.8), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending })); line.frustumCulled = false; scene.add(line); tent.push({ a, pts, prev: pts.map((p) => p.clone()), line }); }
    g.position.set((r() - 0.5) * 30, r() * 20 - 6, (r() - 0.5) * 24); g.scale.setScalar(0.6 + r() * 0.7);
    jellies.push({ g, bell, bellG, base, halo, tent, phase: r() * 6, vy: 0, sx: (r() - 0.5) * 0.3, period: 0.9 + r() * 0.5 });
  }
  let strokes = 0, clock = 0;
  function update(dt) {
    clock += dt;
    jellies.forEach((J, idx) => {
      const vis = idx < Math.round(P.count); J.g.visible = vis; J.tent.forEach((t) => (t.line.visible = vis)); if (!vis) return;
      const ph = (clock * P.pulse / J.period + J.phase) % 1, contract = ph < 0.3 ? Math.sin(ph / 0.3 * Math.PI) : 0; // quick power stroke, slow recovery
      if (ph < dt * P.pulse / J.period) strokes++;
      const p = J.bellG.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const y = J.base[i + 1], squeeze = 1 - contract * 0.28 * (1 - y / 2); p[i] = J.base[i] * squeeze; p[i + 2] = J.base[i + 2] * squeeze; p[i + 1] = y * (1 + contract * 0.15); } J.bellG.attributes.position.needsUpdate = true; J.bellG.computeVertexNormals();
      J.vy += contract * dt * 5 * P.pulse - J.vy * dt * 1.2 - dt * 0.25; J.g.position.y += J.vy * dt; J.g.position.x += J.sx * dt;
      if (J.g.position.y > 26) { J.g.position.y = -14; J.g.position.x = (Math.random() - 0.5) * 30; }
      J.halo.material.opacity = (0.35 + contract * 0.5) * P.glow;
      // tentacles: verlet chains hanging from the bell rim
      const s = J.g.scale.x, rim = 1.8 * s * (1 - contract * 0.28);
      J.tent.forEach((T) => {
        const pts = T.pts; pts[0].set(J.g.position.x + Math.cos(T.a) * rim, J.g.position.y + 0.1, J.g.position.z + Math.sin(T.a) * rim);
        for (let k = 1; k < pts.length; k++) { const c = pts[k], pv = T.prev[k], vx = (c.x - pv.x) * 0.96, vy = (c.y - pv.y) * 0.96, vz = (c.z - pv.z) * 0.96; pv.copy(c); c.x += vx + Math.sin(clock * 1.3 + k * 0.4 + T.a) * 0.004; c.y += vy - 0.004; c.z += vz; }
        for (let it = 0; it < 3; it++) for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], d = b.clone().sub(a), l = d.length() || 1, seg = 0.45 * s; b.copy(a).addScaledVector(d, seg / l); }
        T.line.geometry.setFromPoints(pts);
      });
    });
  }
  for (let k = 0; k < (mode === 'poster' ? 260 : 120); k++) update(1 / 30);
  return sim({
    st, P,
    step(dt) { if (mode !== 'poster') update(dt); snow.rotation.y += dt * 0.01; },
    readouts: () => [
      ['Jellies', String(Math.round(P.count))],
      ['Pulse rate', fmt(60 * P.pulse / 1.15, 0) + ' strokes per minute'],
      ['Strokes counted', String(strokes)],
      ['Body', 'about 95% water'],
      ['Brain', 'none: a nerve net'],
    ],
  });
}
