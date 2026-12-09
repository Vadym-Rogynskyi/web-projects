// Menger Sponge — take a cube, split it into 27, remove the centre and the six face centres, and
// repeat forever. The volume shrinks toward zero while the surface area grows without limit.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { level: 3, explode: 0, spin: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0b10, cam: { radius: 3.4, posterRadius: 2.7, phi: 1.05, theta: 0.75, auto: 0.06 }, hemi: [0xffffff, 0x202030, 0.7], sun: [0xffffff, 2.2, 3, 5, 2], fog: [0x0a0b10, 3, 9] });
  const { scene } = st;
  const fill = new THREE.PointLight(0x7c5cff, 6, 10, 1.5); fill.position.set(-2, -1, -2); scene.add(fill);
  const MAX = 8000, box = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.55 }), MAX); mesh.frustumCulled = false; scene.add(mesh);
  const group = new THREE.Group(); scene.add(group); group.add(mesh);
  let cubes = [];
  function build() {
    const L = Math.max(0, Math.min(3, Math.round(P.level)));
    cubes = [[0, 0, 0, 1, 0]]; // x,y,z,size,depth
    for (let l = 0; l < L; l++) {
      const next = [];
      for (const [x, y, z, s] of cubes) { const t = s / 3; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { if ((i === 0) + (j === 0) + (k === 0) >= 2) continue; next.push([x + i * t, y + j * t, z + k * t, t, l + 1, i, j, k]); } }
      cubes = next;
    }
    place();
  }
  const m4 = new THREE.Matrix4(), c = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  function place() {
    mesh.count = cubes.length;
    cubes.forEach(([x, y, z, s], idx) => {
      const e = 1 + P.explode * 0.6; v.set(x * e, y * e, z * e); sc.setScalar(s * 0.985); m4.compose(v, q, sc); mesh.setMatrixAt(idx, m4);
      const h = 0.62 + 0.18 * Math.sin(x * 9 + y * 7) + 0.08 * z; c.setHSL(h % 1, 0.55, 0.52 + 0.12 * y); mesh.setColorAt(idx, c);
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  build();
  const L = () => Math.max(0, Math.min(3, Math.round(P.level)));
  return sim({
    st, P,
    set(k) { if (k === 'level') build(); if (k === 'explode') place(); },
    action(a) { if (a === 'deeper') { P.level = Math.min(3, L() + 1); build(); } if (a === 'shallower') { P.level = Math.max(0, L() - 1); build(); } },
    step(dt) { group.rotation.y += dt * 0.12 * P.spin; group.rotation.x = Math.sin(group.rotation.y * 0.5) * 0.15; },
    readouts: () => { const n = L(); return [
      ['Level', String(n)],
      ['Cubes', (20 ** n).toLocaleString('en-US')],
      ['Volume left', fmt(Math.pow(20 / 27, n) * 100, 1) + '%'],
      ['Surface area', `${fmt((2 * Math.pow(20 / 9, n) + 4 * Math.pow(8 / 9, n)) / 6 * 100, 0)}% of the starting cube`],
      ['Fractal dimension', '≈ 2.727 (log 20 / log 3)'],
    ]; },
  });
}
