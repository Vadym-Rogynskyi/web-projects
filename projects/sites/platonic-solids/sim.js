// Platonic Solids — only five convex shapes have identical regular faces with the same number meeting at every
// corner. Each has a dual (swap faces and corners). All obey Euler's formula V − E + F = 2.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { solid: 4, dual: 1, explode: 0, ...params };
  const S = [['Tetrahedron', THREE.TetrahedronGeometry, 4, 6, 4, 'triangles', 3, 'Fire', 0], ['Cube', THREE.BoxGeometry, 8, 12, 6, 'squares', 3, 'Earth', 2], ['Octahedron', THREE.OctahedronGeometry, 6, 12, 8, 'triangles', 4, 'Air', 1], ['Dodecahedron', THREE.DodecahedronGeometry, 20, 30, 12, 'pentagons', 3, 'The cosmos', 4], ['Icosahedron', THREE.IcosahedronGeometry, 12, 30, 20, 'triangles', 5, 'Water', 3]];
  const st = stage(canvas, mode, { clear: 0x08070e, cam: { radius: 12, posterRadius: 9, phi: 1.15, theta: 0.6, auto: 0.06 }, hemi: [0xffffff, 0x302040, 0.8], sun: [0xffffff, 1.6, 6, 10, 8] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp);
  const geoOf = (k, r) => { const G = S[k][1]; if (G === THREE.BoxGeometry) { const s = r * 2 / Math.sqrt(3); return new THREE.BoxGeometry(s, s, s); } return new G(r, 0); };
  function build() {
    grp.clear(); const k = Math.round(P.solid); const g = geoOf(k, 2.6).toNonIndexed(); g.computeVertexNormals();
    const pos = g.attributes.position, triPerFace = { 0: 1, 1: 2, 2: 1, 3: 3, 4: 1 }[k], nF = pos.count / 3 / triPerFace;
    for (let f = 0; f < nF; f++) { const fg = new THREE.BufferGeometry(), arr = [], cen = new THREE.Vector3(); for (let t = 0; t < triPerFace * 3; t++) { const i = f * triPerFace * 3 + t; arr.push(pos.getX(i), pos.getY(i), pos.getZ(i)); cen.add(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i))); } cen.divideScalar(triPerFace * 3); fg.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); fg.computeVertexNormals(); const m = new THREE.Mesh(fg, new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setHSL(f / nF, 0.65, 0.55), roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })); m.position.copy(cen.clone().normalize().multiplyScalar(P.explode * 1.5)); grp.add(m); }
    grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(geoOf(k, 2.62)), new THREE.LineBasicMaterial({ color: 0xffffff })));
    if (P.dual >= 0.5) { const fc = [], fv = []; for (let t = 0; t < pos.count; t += 3) { const a = new THREE.Vector3().fromBufferAttribute(pos, t), b = new THREE.Vector3().fromBufferAttribute(pos, t + 1), c3 = new THREE.Vector3().fromBufferAttribute(pos, t + 2), n = b.clone().sub(a).cross(c3.clone().sub(a)).normalize(); let f = fc.findIndex((x) => x.n.dot(n) > 0.999); if (f < 0) { f = fc.length; fc.push({ n, pts: [] }); } [a, b, c3].forEach((p) => { if (!fc[f].pts.some((q) => q.distanceTo(p) < 1e-4)) fc[f].pts.push(p); }); }
      const cen = fc.map((f) => f.pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(f.pts.length)), seg = [];
      for (let i = 0; i < fc.length; i++) for (let j = i + 1; j < fc.length; j++) { const shared = fc[i].pts.filter((p) => fc[j].pts.some((q) => q.distanceTo(p) < 1e-4)).length; if (shared >= 2) seg.push(cen[i], cen[j]); }
      grp.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: 0xffd27a }))); cen.forEach((p) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a })); d.position.copy(p); grp.add(d); }); }
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { const m = { tet: 0, cube: 1, oct: 2, dod: 3, ico: 4 }[a]; if (m !== undefined) P.solid = m; if (a === 'boom') P.explode = P.explode > 0.1 ? 0 : 1; build(); },
    step(dt) { grp.rotation.y += dt * 0.2; },
    readouts: () => { const s = S[Math.round(P.solid)]; return [['Solid', s[0]], ['Faces', `${s[4]} ${s[5]}`], ['Vertices / Edges / Faces', `${s[2]} / ${s[3]} / ${s[4]}`], ['V − E + F', String(s[2] - s[3] + s[4])], ['Dual (gold)', S[s[8]][0] + ' · Plato: ' + s[7]]]; } });
}
