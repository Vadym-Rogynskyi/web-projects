// Photosynthesis — a pondweed in water makes oxygen bubbles. More light means more bubbles, up to a limit (a
// saturating light curve). Chlorophyll absorbs blue and red light strongly but reflects much green, so green light
// works poorly and leaves look green. Absorption here is a smoothed chlorophyll-like curve.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { light: 60, wave: 450, co2: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0c10, cam: { radius: 20, posterRadius: 15, phi: 1.35, theta: 0.4, target: [0, 4, 0], auto: 0.02 }, hemi: [0xffffff, 0x202030, 0.6], sun: false });
  const { scene } = st;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 10, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = 5; scene.add(glass);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 8.5, 48), new THREE.MeshPhysicalMaterial({ color: 0x5fa8d8, transparent: true, opacity: 0.15, depthWrite: false })); water.position.y = 4.25; scene.add(water);
  const leafM = new THREE.MeshStandardMaterial({ color: 0x3a9a3a, roughness: 0.6, side: THREE.DoubleSide });
  const plant = new THREE.Group(); scene.add(plant); const tips = [];
  for (let s = 0; s < 4; s++) { const a = s * 1.6, stemPts = []; for (let k = 0; k <= 10; k++) stemPts.push(new THREE.Vector3(Math.sin(a) * 0.8 + Math.sin(k * 0.4 + s) * 0.3, k * 0.7, Math.cos(a) * 0.8)); const curve = new THREE.CatmullRomCurve3(stemPts); plant.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.07, 6), leafM)); for (let k = 1; k < 10; k++) for (let j = 0; j < 3; j++) { const p = curve.getPoint(k / 10), lf = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.9).translate(0, 0.45, 0), leafM); lf.position.copy(p); lf.rotation.set(0.9, j * 2.1 + k, 0); plant.add(lf); tips.push(p); } }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(-9, 6, 0); scene.add(lamp);
  const light = new THREE.PointLight(0xffffff, 60, 30, 1.5); light.position.copy(lamp.position); scene.add(light);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4, 9, 32, 1, true).rotateZ(Math.PI / 2).translate(-4.5, 6, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false })); scene.add(beam);
  const NB = 400, bp = new Float32Array(NB * 3), bv = new Float32Array(NB); bp.fill(-99);
  const bubbles = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(bp, 3)), new THREE.PointsMaterial({ color: 0xe8f8ff, size: 0.18, transparent: true, opacity: 0.9 })); bubbles.frustumCulled = false; scene.add(bubbles);
  const absorb = (l) => Math.min(1, 0.08 + 0.9 * Math.exp(-(((l - 435) / 28) ** 2)) + 0.75 * Math.exp(-(((l - 665) / 22) ** 2)) + 0.25 * Math.exp(-(((l - 470) / 30) ** 2)));
  const wl2rgb = (l) => { let r = 0, g = 0, b = 0; if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1; return new THREE.Color(r, g, b); };
  const rate = () => { const I = P.light * absorb(P.wave); return 30 * P.co2 / (0.4 + P.co2) * 1.4 * I / (I + 25); };
  let acc = 0, k = 0, count = 0, t = 0;
  function update(dt) {
    t += dt; const col = wl2rgb(P.wave); lamp.material.color.copy(col); light.color.copy(col); light.intensity = P.light; beam.material.color.copy(col); beam.material.opacity = 0.02 + P.light / 100 * 0.08;
    acc += rate() * dt; while (acc >= 1) { acc--; const p = tips[(Math.random() * tips.length) | 0], o = (k++ % NB) * 3; bp[o] = p.x; bp[o + 1] = p.y; bp[o + 2] = p.z; bv[o / 3] = 1.5 + Math.random(); count++; }
    for (let i = 0; i < NB; i++) { const o = i * 3; if (bp[o + 1] < -50) continue; bp[o + 1] += bv[i] * dt; bp[o] += Math.sin(t * 3 + i) * 0.003; if (bp[o + 1] > 8.5) bp[o + 1] = -99; } bubbles.geometry.attributes.position.needsUpdate = true;
  }
  for (let i = 0; i < (mode === 'poster' ? 150 : 1); i++) update(1 / 30);
  const colourName = (l) => l < 450 ? 'violet-blue' : l < 495 ? 'blue' : l < 570 ? 'green' : l < 590 ? 'yellow' : l < 620 ? 'orange' : 'red';
  return sim({ st, P, action(a) { if (a === 'blue') P.wave = 440; if (a === 'green') P.wave = 540; if (a === 'red') P.wave = 665; if (a === 'dark') P.light = 5; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Light colour', fmt(P.wave, 0) + ' nm (' + colourName(P.wave) + ')'], ['Absorbed by chlorophyll', fmt(absorb(P.wave) * 100, 0) + '%'], ['Oxygen bubbles', fmt(rate(), 1) + ' per second'], ['Bubbles counted', String(count)], ['Equation', '6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂']] });
}
