// Lung Tree — the airways branch in two about 23 times, from the windpipe to ~480 million alveoli. Each daughter
// tube is about 0.79 (= 2^−⅓, Murray's law) of its parent's diameter, so total cross-section grows and air slows
// as it goes deeper. The gas-exchange surface is about the size of a badminton court. Shown up to 12 generations.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { gens: 9, breathe: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0c0608, cam: { radius: 30, posterRadius: 23, phi: 1.4, theta: 0.2, target: [0, 4, 0], auto: 0.04 }, hemi: [0xffffff, 0x302020, 0.9], sun: [0xffffff, 1.3, 10, 20, 15] });
  const { scene } = st; const root = new THREE.Group(); scene.add(root); let mesh, sacs;
  function build() {
    if (mesh) { root.remove(mesh, sacs); mesh.geometry.dispose(); }
    const G = Math.round(P.gens), segs = [], ends = []; const up = new THREE.Vector3(0, 1, 0);
    const rec = (p, d, len, rad, g, roll) => { const q = p.clone().addScaledVector(d, len); segs.push([p, q, rad, g]); if (g >= G) { ends.push(q); return; } const side = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? up : new THREE.Vector3(1, 0, 0)).normalize().applyAxisAngle(d, roll); [1, -1].forEach((s) => { const nd = d.clone().applyAxisAngle(side, s * (0.55 + 0.1 * Math.random())).normalize(); rec(q, nd, len * 0.8, rad * 0.79, g + 1, roll + Math.PI / 2 + (Math.random() - 0.5) * 0.4); }); };
    rec(new THREE.Vector3(0, 14, 0), new THREE.Vector3(0, -1, 0), 4.5, 0.55, 0, 0);
    const geo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2); mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.5 }), segs.length);
    const m4 = new THREE.Matrix4(), c = new THREE.Color(); segs.forEach(([p, q, r, g], i) => { const L = p.distanceTo(q); m4.lookAt(p, q, up); m4.scale(new THREE.Vector3(r, r, -L)); m4.setPosition(p); mesh.setMatrixAt(i, m4); c.setHSL(0.98 - g * 0.012, 0.55, 0.45 + g * 0.025); mesh.setColorAt(i, c); }); mesh.frustumCulled = false; root.add(mesh);
    sacs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff8aa0, roughness: 0.6 }), ends.length); ends.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); sacs.setMatrixAt(i, m4); }); sacs.frustumCulled = false; root.add(sacs);
    build.n = segs.length;
  }
  build(); let t = 0;
  return sim({ st, P, set(k) { if (k === 'gens') build(); },
    action(a) { if (a === 'deep') { P.gens = 12; build(); } if (a === 'few') { P.gens = 4; build(); } if (a === 'hold') P.breathe = 0; },
    step(dt) { t += dt; const s = 1 + 0.06 * Math.sin(t * 2 * Math.PI / 4) * P.breathe; root.scale.set(s, 1 + (s - 1) * 0.5, s); },
    readouts: () => { const G = Math.round(P.gens); return [['Generations shown', `${G} of ~23`], ['Tubes at the last level', Math.pow(2, G).toLocaleString('en-US')], ['Diameter there', fmt(Math.pow(0.79, G) * 18, 2) + ' mm (windpipe ≈ 18 mm)'], ['Total cross-section vs windpipe', fmt(Math.pow(2 * 0.79 * 0.79, G), 1) + '×'], ['Whole lung', '~480 million alveoli, ~70 m²']]; } });
}
