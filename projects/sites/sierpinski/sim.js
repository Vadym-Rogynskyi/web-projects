// Sierpinski Tetrahedron — replace a tetrahedron by four half-size copies at its corners, and repeat. Volume halves
// each level, the number of pieces quadruples, yet the total surface area stays exactly the same. Its fractal
// dimension is log 4 / log 2 = 2: a 3D object with the dimension of a surface.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { level: 4, spread: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x070812, cam: { radius: 22, posterRadius: 17, phi: 1.1, theta: 0.5, target: [0, 2, 0], auto: 0.05 }, hemi: [0xffffff, 0x302040, 0.8], sun: [0xffffff, 1.5, 8, 14, 10] });
  const { scene } = st; let mesh = null;
  const V = [[0, 1, 0], [0.9428, -1 / 3, 0], [-0.4714, -1 / 3, 0.8165], [-0.4714, -1 / 3, -0.8165]].map((v) => new THREE.Vector3(...v).multiplyScalar(8)).map((v) => v.add(new THREE.Vector3(0, 2, 0)));
  function build() {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); }
    const L = Math.round(P.level), n = Math.pow(4, L), s = Math.pow(0.5, L), base = new THREE.BufferGeometry(); const T = V.map((v) => v.clone().sub(new THREE.Vector3(0, 2, 0)).multiplyScalar(s));
    const tri = [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]], arr = []; tri.forEach((t) => t.forEach((i) => arr.push(T[i].x, T[i].y, T[i].z))); base.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); base.computeVertexNormals();
    mesh = new THREE.InstancedMesh(base, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2, flatShading: true }), n); mesh.frustumCulled = false; scene.add(mesh);
    const m4 = new THREE.Matrix4(), c = new THREE.Color(); let k = 0;
    const rec = (centre, lv, path) => { if (lv === 0) { m4.makeTranslation(centre.x, centre.y, centre.z); mesh.setMatrixAt(k, m4); c.setHSL((path * 0.6180339) % 1 * 0.35 + 0.5, 0.7, 0.55); mesh.setColorAt(k, c); k++; return; } const half = Math.pow(0.5, L - lv + 1); V.forEach((v, i) => { const off = v.clone().sub(new THREE.Vector3(0, 2, 0)).multiplyScalar(half * (1 + P.spread * 0.6)); rec(centre.clone().add(off), lv - 1, path * 4 + i); }); };
    rec(new THREE.Vector3(0, 2, 0), L, 1); mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'deeper') P.level = Math.min(7, Math.round(P.level) + 1); if (a === 'reset') P.level = 0; if (a === 'explode') P.spread = P.spread > 0.1 ? 0 : 1; build(); },
    readouts: () => { const L = Math.round(P.level); return [['Level', String(L)], ['Tetrahedra', Math.pow(4, L).toLocaleString('en-US')], ['Volume left', fmt(Math.pow(0.5, L) * 100, L > 4 ? 2 : 1) + '%'], ['Total surface area', '100% (unchanged)'], ['Fractal dimension', 'log 4 / log 2 = 2']]; } });
}
