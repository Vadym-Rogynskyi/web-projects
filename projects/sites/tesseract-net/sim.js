// Unfolding the tesseract. Eight cubes laid out as a 3D cross (the net Dalí painted in 1954) fold through the fourth
// dimension: each outer cube swings about the face it shares with its neighbour by an angle θ in a plane that includes w.
// At θ = 90° every cube is a cell of the hypercube; we project 4D → 3D with perspective along w.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { rotate4, project, edgeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { fold: 0, auto: 1, spin: 0.3, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0807, starsN: 400, starsR: 200, cam: { radius: 13, posterRadius: 10, phi: 1.05, theta: 0.7, auto: 0.03 }, hemi: [0xfff4e0, 0x302020, 1.1], sun: [0xffffff, 1.6, 8, 14, 10] });
  const cols = [0xf2d16b, 0xe8735a, 0x5ab8e8, 0x8ae07a, 0xc78af2, 0xf29ac7, 0x6ae0d2, 0xffffff];
  // cube k: function (u,v,s in [0,1]) -> 4D point, given fold angle th
  const cubes = [
    (u, v, s) => [u, v, s, 0],
    (u, v, s, th) => [1 + s * Math.cos(th), u, v, s * Math.sin(th)], (u, v, s, th) => [-s * Math.cos(th), u, v, s * Math.sin(th)],
    (u, v, s, th) => [u, 1 + s * Math.cos(th), v, s * Math.sin(th)], (u, v, s, th) => [u, -s * Math.cos(th), v, s * Math.sin(th)],
    (u, v, s, th) => [u, v, 1 + s * Math.cos(th), s * Math.sin(th)], (u, v, s, th) => [u, v, -s * Math.cos(th), s * Math.sin(th)],
    (u, v, s, th) => [u, v, 1 + Math.cos(th) + s * Math.cos(2 * th), Math.sin(th) + s * Math.sin(2 * th)],
  ];
  const corners = []; for (let m = 0; m < 8; m++) corners.push([m & 1, m >> 1 & 1, m >> 2 & 1]);
  const CE = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const d = corners[i].reduce((a, c, k) => a + Math.abs(c - corners[j][k]), 0); if (d === 1) CE.push([i, j]); }
  const quads = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  const es = edgeSet(8 * 12, 0.035, new THREE.MeshStandardMaterial({ roughness: 0.4 })); st.scene.add(es.mesh);
  const meshes = cubes.map((_, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36 * 3), 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cols[k], transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, roughness: 0.5 })); m.frustumCulled = false; st.scene.add(m); return m; });
  let T = 0, th = 0, rot = 0;
  function draw() {
    th = P.fold * Math.PI / 2; const sh = [0.5, 0.5, 0.5, 0.5 * Math.sin(th)];
    let e = 0;
    cubes.forEach((f, k) => {
      const pts = corners.map(([u, v, s]) => { let p = f(u, v, s, th).map((c, i) => c - sh[i]); p = rotate4(p, { xw: rot, yz: rot * 0.6 }); return project(p, 2.6, 2.4); });
      CE.forEach(([i, j]) => es.set(e++, pts[i], pts[j], cols[k]));
      const pa = meshes[k].geometry.attributes.position; let q = 0; quads.forEach(([a, b, c, d]) => [a, b, c, a, c, d].forEach((i) => pa.setXYZ(q++, ...pts[i]))); pa.needsUpdate = true; meshes[k].geometry.computeVertexNormals();
    });
    es.done();
  }
  if (mode === 'poster') { P.fold = 0.62; rot = 0; } draw();
  return sim({ st, P, set(k) { if (k === 'fold') P.auto = 0; }, step(dt) { if (mode !== 'poster') { T += dt; if (P.auto) P.fold = 0.5 - 0.5 * Math.cos(T * 0.45); if (P.fold > 0.97) rot += dt * P.spin; else rot *= 0.96; } draw(); },
    action(a) { if (a === 'flat') { P.auto = 0; P.fold = 0; } if (a === 'half') { P.auto = 0; P.fold = 0.5; } if (a === 'fold') { P.auto = 0; P.fold = 1; } if (a === 'loop') P.auto = 1; },
    readouts: () => [['Fold angle θ', fmt(th * 180 / Math.PI, 0) + '°'], ['State', P.fold < 0.02 ? 'flat net: 8 cubes in 3D' : P.fold > 0.98 ? 'closed tesseract' : 'folding through w'], ['Cubes · faces', '8 cells · 24 squares'], ['Edges · vertices', '32 · 16'], ['Net', 'Dalí cross (one of 261 tesseract nets)']] });
}
