// VSEPR — electron domains around a central atom push each other as far apart as possible. Here the domains
// really repel (a 1/r² force on a sphere) and settle into the shape; lone pairs push harder than bonds, which
// squeezes bond angles: 109.5° in methane becomes about 107° in ammonia and 104.5° in water (measured values).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const MOLS = [['CO₂', 'C', 'O', 2, 0, 'linear', 180], ['BF₃', 'B', 'F', 3, 0, 'trigonal planar', 120], ['CH₄', 'C', 'H', 4, 0, 'tetrahedral', 109.5], ['NH₃', 'N', 'H', 3, 1, 'trigonal pyramidal', 107], ['H₂O', 'O', 'H', 2, 2, 'bent', 104.5], ['PCl₅', 'P', 'Cl', 5, 0, 'trigonal bipyramidal', 90], ['SF₆', 'S', 'F', 6, 0, 'octahedral', 90], ['XeF₄', 'Xe', 'F', 4, 2, 'square planar', 90], ['ClF₃', 'Cl', 'F', 3, 2, 'T-shaped', 87.5]];
const COL = { C: 0x444450, O: 0xff3b3b, B: 0xffb08a, F: 0x9aff6a, H: 0xf4f4f4, N: 0x3a6aff, P: 0xff9a2a, Cl: 0x3ad06a, S: 0xffe04a, Xe: 0x5ad0e0 };
export async function create(canvas, { params, mode }) {
  const P = { mol: 4, lone: 1.35, ...params };
  const st = stage(canvas, mode, { clear: 0x07080f, cam: { radius: 9, posterRadius: 7.5, phi: 1.2, theta: 0.5, auto: 0.06 }, hemi: [0xffffff, 0x303048, 1.1], sun: [0xffffff, 1.5, 5, 8, 6] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp); let dom = [], center;
  const sph = (r, c, o = 1) => new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, transparent: o < 1, opacity: o, depthWrite: o === 1 }));
  function build(shake) { grp.clear(); const M = MOLS[Math.round(P.mol)]; center = sph(0.55, COL[M[1]]); grp.add(center); dom = [];
    const n = M[3] + M[4]; for (let i = 0; i < n; i++) { const lone = i >= M[3]; const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      if (!shake && mode === 'poster') v.set(Math.cos(i * 2.4) * Math.sin(1 + i), Math.cos(1 + i * 1.3), Math.sin(i * 2.4) * Math.sin(1 + i)).normalize();
      const o = { v, lone };
      if (lone) { o.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 20).scale(1, 1, 1.7).translate(0, 0, 0.9), new THREE.MeshStandardMaterial({ color: 0xb07aff, transparent: true, opacity: 0.4, depthWrite: false, emissive: 0x4a2a8a })); }
      else { o.mesh = new THREE.Group(); const a = sph(0.36, COL[M[2]]); a.position.z = 1.7; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 14).rotateX(Math.PI / 2).translate(0, 0, 0.85), new THREE.MeshStandardMaterial({ color: 0xcfd4e0, roughness: 0.4 })); o.mesh.add(a, b); }
      grp.add(o.mesh); dom.push(o); }
    if (mode === 'poster') for (let k = 0; k < 600; k++) relax(0.02); place(); }
  function relax(dt) { const F = dom.map(() => new THREE.Vector3()); for (let i = 0; i < dom.length; i++) for (let j = i + 1; j < dom.length; j++) { const d = dom[i].v.clone().sub(dom[j].v); const r = Math.max(0.05, d.length()); const w = (dom[i].lone ? P.lone : 1) * (dom[j].lone ? P.lone : 1); d.multiplyScalar(w / (r * r * r)); F[i].add(d); F[j].sub(d); }
    dom.forEach((o, i) => { const f = F[i].sub(o.v.clone().multiplyScalar(F[i].dot(o.v))); o.v.add(f.multiplyScalar(Math.min(dt, 0.03) * 2)).normalize(); }); }
  const zf = new THREE.Vector3(0, 0, 1);
  function place() { dom.forEach((o) => o.mesh.quaternion.setFromUnitVectors(zf, o.v)); }
  function angle() { const b = dom.filter((o) => !o.lone); let mn = 180; for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) mn = Math.min(mn, b[i].v.angleTo(b[j].v) * 180 / Math.PI); return b.length > 1 ? mn : 0; }
  build(false);
  return sim({ st, P, set(k) { if (k === 'mol') build(true); },
    step(dt) { for (let k = 0; k < 4; k++) relax(dt); place(); },
    action(a) { if (a === 'shake') { dom.forEach((o) => o.v.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.2)).normalize()); return; } const m = { co2: 0, ch4: 2, nh3: 3, h2o: 4, sf6: 6, xef4: 7 }[a]; if (m !== undefined) { P.mol = m; build(true); } },
    readouts: () => { const M = MOLS[Math.round(P.mol)]; return [['Molecule', M[0]], ['Bonds · lone pairs', M[3] + ' · ' + M[4]], ['Shape', M[5]], ['Smallest bond angle (model)', fmt(angle(), 1) + '°'], ['Real molecule', '≈ ' + M[6] + '°']]; } });
}
