// Chirality — a carbon with four different groups has a mirror twin that cannot be turned to match it, like left
// and right hands. Watch the attempt fail: line them up and two groups always end up swapped. Mirror-image
// molecules (enantiomers) rotate polarised light in opposite directions; carvone smells of spearmint as R and of
// caraway as S. A 50:50 mix (racemic) rotates light not at all.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const G = [[0xff4a5a, 0.55], [0x4ab0ff, 0.48], [0x6aff8a, 0.42], [0xf4f4f4, 0.3]];
const TET = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => new THREE.Vector3(...v).normalize());
export async function create(canvas, { params, mode }) {
  const P = { ee: 100, path: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x080810, cam: { radius: 20, posterRadius: 15, phi: 1.2, theta: 0.15, target: [0, 1.5, 0], auto: 0.01 }, hemi: [0xffffff, 0x303040, 1.1], sun: [0xffffff, 1.5, 6, 10, 10] });
  const { scene } = st;
  function mol(mirror) { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), new THREE.MeshStandardMaterial({ color: 0x3a3a48, roughness: 0.3 })); g.add(c);
    TET.forEach((v, i) => { const d = v.clone(); if (mirror) d.x *= -1; const a = new THREE.Mesh(new THREE.SphereGeometry(G[i][1], 28, 18), new THREE.MeshStandardMaterial({ color: G[i][0], roughness: 0.3 })); a.position.copy(d.clone().multiplyScalar(1.8)); g.add(a);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 12).translate(0, 0.9, 0), new THREE.MeshStandardMaterial({ color: 0xc8ccd8 })); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(b); }); scene.add(g); return g; }
  const L = mol(false), Rm = mol(true); const home = [new THREE.Vector3(-3.2, 3.2, 0), new THREE.Vector3(3.2, 3.2, 0)]; L.position.copy(home[0]); Rm.position.copy(home[1]);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 1).scale(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xaaccff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, metalness: 1, roughness: 0, depthWrite: false })); mirror.geometry = new THREE.PlaneGeometry(6, 5.5); mirror.rotation.y = Math.PI / 2; mirror.position.set(0, 3.2, 0); scene.add(mirror);
  const tl = text('R', { size: 0.8, color: '#ffd27a', weight: 800 }), tr = text('S', { size: 0.8, color: '#ffd27a', weight: 800 }); tl.position.set(-3.2, 6, 0); tr.position.set(3.2, 6, 0); scene.add(tl, tr);
  // polarimeter below
  const tubeM = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 10, 32, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); tubeM.position.set(0, -2.5, 0); scene.add(tubeM);
  const NW = 22, waves = []; for (let i = 0; i < NW; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); w.position.set(-7.5 + i * 0.72, -2.5, 0); scene.add(w); waves.push(w); }
  const lab = text('polarised light → sample tube → analyser', { size: 0.45, color: '#a8b0d0' }); lab.position.set(0, -4.2, 0); scene.add(lab);
  let ph = 0, swapT = 0; const alpha = () => -61 * P.ee / 100 * P.path; // carvone: R ≈ −61°, S ≈ +61° (per dm, neat)
  return sim({ st, P,
    step(dt) { ph += dt; if (swapT > 0) { swapT -= dt; const u = Math.min(1, Math.max(0, (3.6 - swapT) / 1.2)); const w = swapT < 1 ? swapT : 1; Rm.position.lerpVectors(home[1], home[0].clone().add(new THREE.Vector3(0, 0, 0.01)), u * w); Rm.rotation.y += dt * 2; L.rotation.y += dt * 2; } else { Rm.position.copy(home[1]); L.rotation.y = Math.sin(ph * 0.5) * 0.6; Rm.rotation.y = -Math.sin(ph * 0.5) * 0.6; }
      const a = alpha() * Math.PI / 180; waves.forEach((w, i) => { const x = w.position.x; const f = Math.min(1, Math.max(0, (x + 5) / 10)); w.rotation.x = x < -5 ? 0 : f * a; w.scale.y = 0.6 + 0.4 * Math.abs(Math.sin(i * 0.8 - ph * 6)); }); },
    action(a) { if (a === 'overlay') swapT = 4.8; if (a === 'pure') P.ee = 100; if (a === 'other') P.ee = -100; if (a === 'racemic') P.ee = 0; },
    readouts: () => [['Mix', P.ee === 0 ? 'racemic 50:50' : P.ee > 0 ? fmt(50 + P.ee / 2, 0) + '% R-carvone (spearmint)' : fmt(50 - P.ee / 2, 0) + '% S-carvone (caraway)'], ['Enantiomeric excess', fmt(Math.abs(P.ee), 0) + '%'], ['Observed rotation', fmt(alpha(), 1) + '° (' + (alpha() < 0 ? 'anticlockwise' : alpha() > 0 ? 'clockwise' : 'none') + ')'], ['Rule', 'mirror twins rotate light equally but oppositely']] });
}
