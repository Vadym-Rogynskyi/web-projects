// Planetary Rings — tens of thousands of ice particles orbit a ringed planet, inner ones faster (Kepler: speed ∝ r^−½).
// Inside the Roche limit, tides tear a moon apart. Push the moon inside and watch it spread into a new ring.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, density: 0.6, ...params }; // moon density relative to planet
  const st = stage(canvas, mode, { clear: 0x030308, cam: { radius: 32, posterRadius: 24, phi: 1.28, theta: 0.6, auto: 0.02 }, hemi: [0xffffff, 0x101020, 0.25], sun: [0xfff2dc, 2.2, -30, 8, 20], starsN: 3000, starsR: 160 });
  const { scene } = st; const RP = 4;
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 256; const g = cv.getContext('2d'); for (let y = 0; y < 256; y++) { const v = 0.75 + 0.2 * Math.sin(y * 0.3) + 0.05 * Math.sin(y * 1.7); g.fillStyle = `rgb(${210 * v | 0},${180 * v | 0},${130 * v | 0})`; g.fillRect(0, y, 16, 1); }
  const planet = new THREE.Mesh(new THREE.SphereGeometry(RP, 64, 48), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: 0.9 })); planet.scale.y = 0.9; scene.add(planet);
  const N = mode === 'embed' ? 20000 : 40000, rr = new Float32Array(N), th = new Float32Array(N), yy = new Float32Array(N), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const roche = () => 2.44 * RP * Math.pow(1 / Math.max(0.05, P.density), 1 / 3);
  for (let i = 0; i < N; i++) { let r = 6.2 + Math.random() * 7.5; if (r > 10.6 && r < 11.1) r += 0.6; rr[i] = r; th[i] = Math.random() * 6.283; yy[i] = (Math.random() - 0.5) * 0.05; const b = 0.55 + 0.45 * Math.random(); col[i * 3] = 0.85 * b; col[i * 3 + 1] = 0.78 * b; col[i * 3 + 2] = 0.65 * b; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ring = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.07, vertexColors: true })); ring.frustumCulled = false; scene.add(ring);
  const rl = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 200 }, () => new THREE.Vector3())), new THREE.LineDashedMaterial({ color: 0xff7a5c, dashSize: 0.5, gapSize: 0.3 })); scene.add(rl);
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 2), new THREE.MeshStandardMaterial({ color: 0xc8c0b0, flatShading: true })); scene.add(moon);
  const NM = 3000, mr = new Float32Array(NM), mt = new Float32Array(NM), mp = new Float32Array(NM * 3); const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const debris = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.09, color: 0xd8d0c0 })); debris.frustumCulled = false; debris.visible = false; scene.add(debris);
  let mR = 18, mT = 0, broken = false, target = 18;
  const om = (r) => 3 * Math.pow(6 / r, 1.5);
  function drawRoche() { const R = roche(), a = rl.geometry.attributes.position; for (let i = 0; i < 200; i++) a.setXYZ(i, Math.cos(i / 200 * 6.283) * R, 0, Math.sin(i / 200 * 6.283) * R); a.needsUpdate = true; rl.computeLineDistances(); }
  drawRoche();
  function update(dt) {
    const s = dt * 0.15 * P.speed;
    for (let i = 0; i < N; i++) { th[i] += om(rr[i]) * s; pos[i * 3] = Math.cos(th[i]) * rr[i]; pos[i * 3 + 1] = yy[i]; pos[i * 3 + 2] = Math.sin(th[i]) * rr[i]; } pg.attributes.position.needsUpdate = true;
    mR += (target - mR) * Math.min(1, dt * 0.3); mT += om(mR) * s;
    if (!broken && mR < roche()) { broken = true; moon.visible = false; debris.visible = true; for (let k = 0; k < NM; k++) { mr[k] = mR + (Math.random() - 0.5) * 0.8; mt[k] = mT + (Math.random() - 0.5) * 0.15; } }
    if (broken) { for (let k = 0; k < NM; k++) { mt[k] += om(mr[k]) * s; mp[k * 3] = Math.cos(mt[k]) * mr[k]; mp[k * 3 + 1] = 0; mp[k * 3 + 2] = Math.sin(mt[k]) * mr[k]; } mg.attributes.position.needsUpdate = true; }
    else moon.position.set(Math.cos(mT) * mR, 0, Math.sin(mT) * mR);
  }
  if (mode === 'poster') { target = mR = 9; for (let i = 0; i < 400; i++) update(1 / 30); } else update(0);
  return sim({ st, P, set(k) { if (k === 'density') drawRoche(); },
    action(a) { if (a === 'inside') target = Math.max(6.5, roche() - 1.5); if (a === 'outside') { target = 18; if (broken) { broken = false; moon.visible = true; debris.visible = false; mR = 18; } } },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Ring particles', N.toLocaleString('en-US')], ['Roche limit', fmt(roche() / RP, 2) + ' planet radii'], ['Moon distance', fmt(mR / RP, 2) + ' planet radii'], ['Moon', broken ? 'torn apart into a ring' : 'intact'], ['Inner vs outer speed', fmt(Math.sqrt(13.7 / 6.2), 2) + '× faster at the inner edge']] });
}
