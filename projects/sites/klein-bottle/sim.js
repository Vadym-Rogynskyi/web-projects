// Klein Bottle — a closed surface with no inside or outside. In 3D it must pass through itself; in 4D it does not.
// Mode 0 shows the classic bottle. Mode 1 shows a true 4D Klein bottle (a twisted figure-8 tube) rotating through
// the fourth dimension and projected into 3D: the self-crossing seen in 3D slides around because it is not really there.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { view: 0, spin4: 1, opacity: 0.75, ...params };
  const st = stage(canvas, mode, { clear: 0x07060e, cam: { radius: 14, posterRadius: 11, phi: 1.2, theta: 0.6, auto: 0.04 }, hemi: [0xffffff, 0x302040, 0.9], sun: [0xffffff, 1.4, 6, 10, 8] });
  const { scene } = st; const NU = 160, NV = 48;
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array((NU + 1) * (NV + 1) * 3), col = new Float32Array((NU + 1) * (NV + 1) * 3), idx = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.25, transparent: true, depthWrite: false, clearcoat: 1 });
  const mesh = new THREE.Mesh(geo, mat); scene.add(mesh); const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.05 })); scene.add(wire);
  const c = new THREE.Color(); let ang = 0;
  const bottle = (u, v) => { const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
    const x = -2 / 15 * cu * (3 * cv - 30 * su + 90 * cu ** 4 * su - 60 * cu ** 6 * su + 5 * cu * cv * su);
    const y = -1 / 15 * su * (3 * cv - 3 * cu ** 2 * cv - 48 * cu ** 4 * cv + 48 * cu ** 6 * cv - 60 * su + 5 * cu * cv * su - 5 * cu ** 3 * cv * su - 80 * cu ** 5 * cv * su + 80 * cu ** 7 * cv * su);
    const z = 2 / 15 * (3 + 5 * cu * su) * sv; return [x * 1.6, -y * 1.6 + 3, z * 1.6]; };
  const four = (u, v) => { const R = 3, r = 1.2; let x = (R + r * Math.cos(v)) * Math.cos(u), y = (R + r * Math.cos(v)) * Math.sin(u), z = r * Math.sin(v) * Math.cos(u / 2), w = r * Math.sin(v) * Math.sin(u / 2);
    const ca = Math.cos(ang), sa = Math.sin(ang); [x, w] = [x * ca - w * sa, x * sa + w * ca]; [z, w] = [z * Math.cos(ang * 0.7) - w * Math.sin(ang * 0.7), z * Math.sin(ang * 0.7) + w * Math.cos(ang * 0.7)];
    const k = 6 / (6 - w); return [x * k, z * k, y * k, w]; };
  function build() {
    const fourD = P.view >= 0.5;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = i / NU * (fourD ? Math.PI * 2 : Math.PI), v = j / NV * Math.PI * 2, p = fourD ? four(u, v) : bottle(u, v), o = (i * (NV + 1) + j) * 3; pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = p[2];
      if (fourD) c.setHSL(0.55 + 0.25 * Math.tanh(p[3]), 0.8, 0.55); else c.setHSL(0.75 - 0.5 * i / NU, 0.7, 0.55); col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); mat.opacity = P.opacity;
  }
  if (mode === 'poster') ang = 0.8; build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'bottle') P.view = 0; if (a === 'fourd') P.view = 1; build(); },
    step(dt) { if (mode === 'poster') return; if (P.view >= 0.5) { ang += dt * 0.4 * P.spin4; build(); } },
    readouts: () => [['View', P.view >= 0.5 ? '4D Klein bottle, projected' : 'Classic bottle in 3D'], ['Sides', '1 (no inside or outside)'], ['Edges', '0 (it is closed)'], ['Euler characteristic', '0 (like a torus)'], ['Self-intersection', P.view >= 0.5 ? 'only a shadow of the projection' : 'unavoidable in 3D']] });
}
