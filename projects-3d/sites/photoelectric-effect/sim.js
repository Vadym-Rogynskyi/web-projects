// The photoelectric effect: light knocks electrons out of a metal only if each photon carries enough energy,
// E = hf ≥ work function φ. Brighter light means more photons, not more energy per photon; the electrons' top kinetic
// energy is hf − φ, independent of brightness. Einstein's 1905 explanation won him the Nobel Prize.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const METALS = [['caesium', 2.1], ['sodium', 2.28], ['zinc', 4.3], ['copper', 4.7]];
export async function create(canvas, { params, mode }) {
  const P = { wavelength: 420, intensity: 0.6, metal: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 24, posterRadius: 20, phi: 1.2, theta: 0.6, auto: 0.01 }, hemi: [0xffffff, 0x223, 1.0], sun: [0xffffff, 1.0, 6, 12, 8] });
  const { scene } = st; const plate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 6), new THREE.MeshStandardMaterial({ color: 0xc0c8d0, metalness: 0.9, roughness: 0.25 })); plate.position.x = -4; scene.add(plate);
  const coll = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.7, roughness: 0.3 })); coll.position.x = 6; scene.add(coll);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 12, 48, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8ab0ff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })); tube.position.x = 1; scene.add(tube);
  const ph = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial(), 400), el = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9affff }), 400); ph.frustumCulled = el.frustumCulled = false; scene.add(ph, el);
  const P_ = [], E_ = []; let T = 0, current = 0, hits = 0; const m4 = new THREE.Matrix4(), c = new THREE.Color();
  const photonE = () => 1240 / P.wavelength; const wlColor = (l) => { const h = l < 380 ? 0.8 : l > 700 ? 0 : 0.75 * (1 - (l - 380) / 320); return c.setHSL(h, 1, l < 380 || l > 700 ? 0.35 : 0.55); };
  function step(dt) { T += dt; const rate = P.intensity * 60; if (Math.random() < rate * dt * 4) for (let k = 0; k < 2; k++) P_.push({ p: new THREE.Vector3(-12, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5).add(new THREE.Vector3(0, 3, 0)), t: 0 });
    for (let i = P_.length - 1; i >= 0; i--) { const q = P_[i]; const dir = new THREE.Vector3(1, -0.35, 0).normalize(); q.p.addScaledVector(dir, dt * 14); if (q.p.x >= -3.8) { const K = photonE() - METALS[Math.round(P.metal)][1]; if (K > 0) { E_.push({ p: q.p.clone(), v: new THREE.Vector3(1, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6).normalize().multiplyScalar(2 + Math.sqrt(K) * 5) }); hits++; } P_.splice(i, 1); } }
    for (let i = E_.length - 1; i >= 0; i--) { const q = E_[i]; q.p.addScaledVector(q.v, dt); if (q.p.x > 5.8) { E_.splice(i, 1); current += 1; } } if (P_.length > 400) P_.splice(0, P_.length - 400); if (E_.length > 400) E_.splice(0, E_.length - 400);
    wlColor(P.wavelength); P_.forEach((q, i) => { m4.makeTranslation(q.p); ph.setMatrixAt(i, m4); ph.setColorAt(i, c); }); ph.count = P_.length; ph.instanceMatrix.needsUpdate = true; if (ph.instanceColor) ph.instanceColor.needsUpdate = true; E_.forEach((q, i) => { m4.makeTranslation(q.p); el.setMatrixAt(i, m4); }); el.count = E_.length; el.instanceMatrix.needsUpdate = true; }
  for (let k = 0; k < (mode === 'poster' ? 120 : 1); k++) step(1 / 60); let cur = 0, ct = 0;
  return sim({ st, P, step(dt) { if (mode !== 'poster') step(Math.min(dt, 0.05)); ct += dt; if (ct > 1) { cur = current / ct; current = 0; ct = 0; } },
    action(a) { if (a === 'red') P.wavelength = 650; if (a === 'blue') P.wavelength = 420; if (a === 'uv') P.wavelength = 250; if (a === 'bright') P.intensity = 1; if (a === 'dim') P.intensity = 0.15; if (a === 'zinc') P.metal = 2; },
    readouts: () => { const E = photonE(), phi = METALS[Math.round(P.metal)][1], K = E - phi; return [['Wavelength', fmt(P.wavelength, 0) + ' nm'], ['Photon energy hf', fmt(E, 2) + ' eV'], ['Work function (' + METALS[Math.round(P.metal)][0] + ')', fmt(phi, 2) + ' eV'], ['Max electron energy', K > 0 ? fmt(K, 2) + ' eV' : 'none — below threshold'], ['Threshold wavelength', fmt(1240 / phi, 0) + ' nm'], ['Electrons per second', fmt(cur, 0)]]; } });
}
