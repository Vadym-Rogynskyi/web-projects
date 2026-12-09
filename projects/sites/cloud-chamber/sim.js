// Cloud Chamber — invisible particles become visible: as they fly through supersaturated alcohol
// vapour they leave trails of droplets. Short fat tracks are alpha particles, thin wiggly ones are
// electrons, and long straight ones are cosmic-ray muons.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { source: 1, rate: 1, field: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x020203, cam: { radius: 22, posterRadius: 17, phi: 0.62, theta: 0.2, auto: 0.015 }, hemi: [0x8090a0, 0x000000, 0.4], sun: [0xffffff, 0.8, -10, 6, 0], fog: [0x020203, 20, 45] });
  const { scene } = st;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.3, metalness: 0.6 })); plate.position.y = -0.2; scene.add(plate);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(24, 7, 16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, transparent: true, opacity: 0.06, roughness: 0, side: THREE.BackSide })); glass.position.y = 3.5; scene.add(glass);
  scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0x3a4a5a, transparent: true, opacity: 0.5 }))).children; // edges
  const edges = scene.children[scene.children.length - 1]; edges.position.y = 3.5;
  const src = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0xb0b6c0, metalness: 0.9, roughness: 0.2 })); src.position.set(-6, 0.15, 0); scene.add(src);
  const lamp = new THREE.SpotLight(0xdfe8ff, 40, 40, 0.6, 0.6); lamp.position.set(-16, 2, 0); lamp.target.position.set(0, 0.5, 0); scene.add(lamp, lamp.target);
  // droplets: a big ring buffer of points that fade out
  const MAX = 60000, pos = new Float32Array(MAX * 3), age = new Float32Array(MAX).fill(99), colA = new Float32Array(MAX * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  let wi = 0; const counts = { alpha: 0, beta: 0, muon: 0 }; let clock = 0;
  const drop = (x, y, z, w) => { const i = wi++ % MAX; pos[i * 3] = x + (Math.random() - 0.5) * w; pos[i * 3 + 1] = y + (Math.random() - 0.5) * w * 0.6; pos[i * 3 + 2] = z + (Math.random() - 0.5) * w; age[i] = 0; };
  function track(kind) {
    counts[kind]++;
    if (kind === 'alpha') { // ~5 cm in air, dense straight track from the source
      const a = Math.random() * Math.PI * 2, len = 4 + Math.random() * 0.8; let x = src.position.x, z = 0;
      for (let s = 0; s < len; s += 0.03) for (let k = 0; k < 3; k++) drop(x + Math.cos(a) * s, 0.5, z + Math.sin(a) * s, 0.14);
    } else if (kind === 'beta') { // light electron: thin, wandering, curls in a magnetic field
      let x = src.position.x, z = 0, a = Math.random() * Math.PI * 2; const len = 6 + Math.random() * 8;
      for (let s = 0; s < len; s += 0.06) { a += (Math.random() - 0.5) * 0.35 + P.field * 0.08; x += Math.cos(a) * 0.06; z += Math.sin(a) * 0.06; if (Math.abs(x) > 11.5 || Math.abs(z) > 7.5) break; if (Math.random() < 0.55) drop(x, 0.45, z, 0.06); }
    } else { // cosmic muon: long, thin, almost perfectly straight, crossing the whole chamber
      const a = Math.random() * Math.PI * 2, c = [(Math.random() - 0.5) * 18, (Math.random() - 0.5) * 12];
      for (let s = -14; s < 14; s += 0.05) { const x = c[0] + Math.cos(a) * s, z = c[1] + Math.sin(a) * s; if (Math.abs(x) > 11.5 || Math.abs(z) > 7.5) continue; if (Math.random() < 0.6) drop(x, 0.45, z, 0.05); }
    }
  }
  function update(dt) {
    clock += dt;
    if (P.source >= 0.5 && Math.random() < dt * 3.5 * P.rate) track('alpha');
    if (P.source >= 0.5 && Math.random() < dt * 2.2 * P.rate) track('beta');
    if (Math.random() < dt * 1.0 * P.rate) track('muon');
    for (let i = 0; i < MAX; i++) {
      if (age[i] > 6) { pos[i * 3 + 1] = -99; continue; }
      age[i] += dt; const f = Math.max(0, 1 - age[i] / 6), b = Math.min(1, age[i] * 6) * f; // droplets grow then fade
      colA[i * 3] = 0.9 * b; colA[i * 3 + 1] = 0.95 * b; colA[i * 3 + 2] = b; pos[i * 3 + 1] -= dt * 0.05; pos[i * 3] += dt * 0.08;
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  }
  if (mode === 'poster') { for (let k = 0; k < 7; k++) track('alpha'); for (let k = 0; k < 6; k++) track('beta'); for (let k = 0; k < 5; k++) track('muon'); for (let k = 0; k < 40; k++) update(1 / 60); }
  return sim({
    st, P,
    action(a) { if (a === 'alpha') track('alpha'); if (a === 'beta') track('beta'); if (a === 'muon') track('muon'); if (a === 'clear') age.fill(99); },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [
      ['Alpha tracks', String(counts.alpha)],
      ['Beta (electron) tracks', String(counts.beta)],
      ['Muon tracks', String(counts.muon)],
      ['Source', P.source >= 0.5 ? 'In the chamber' : 'Removed (only cosmic rays)'],
      ['Magnetic field', P.field === 0 ? 'Off' : fmt(P.field, 1)],
    ],
  });
}
