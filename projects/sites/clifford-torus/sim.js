// The Clifford torus: points (r₁cos a, r₁sin a, r₂cos b, r₂sin b) with r₁² + r₂² = 1 lie on the 3-sphere and form a
// perfectly flat torus (zero curvature) in 4D. Rotating it in 4D and projecting stereographically turns it inside out.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { rotate4, angles, stereo } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 0.3, planes: 0, ratio: 0.5, ...params };
  const st = stage(canvas, mode, { clear: 0x070510, starsN: 600, starsR: 200, cam: { radius: 18, posterRadius: 19, phi: 1.0, theta: 0.6, auto: 0.03 }, hemi: [0xffffff, 0x302040, 1.0], sun: [0xffffff, 1.8, 10, 15, 8] });
  const NA = 96, NB = 48, g = new THREE.BufferGeometry(); const pos = new Float32Array((NA + 1) * (NB + 1) * 3), uv = new Float32Array((NA + 1) * (NB + 1) * 2), col = new Float32Array((NA + 1) * (NB + 1) * 3), idx = [];
  for (let i = 0; i <= NA; i++) for (let j = 0; j <= NB; j++) { const k = i * (NB + 1) + j; uv[k * 2] = i / NA; uv[k * 2 + 1] = j / NB; if (i < NA && j < NB) { const a = k, b = k + NB + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { cx.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.55)'; cx.fillRect(i * 32, j * 32, 32, 32); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.05 })); mesh.frustumCulled = false; st.scene.add(mesh);
  const c = new THREE.Color(); let T = mode === 'poster' ? 0.25 : 0, maxR = 0;
  function draw() {
    const r1 = Math.sqrt(P.ratio), r2 = Math.sqrt(1 - P.ratio), A = angles(T, Math.round(P.planes)); maxR = 0;
    for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2; for (let j = 0; j <= NB; j++) { const b = j / NB * Math.PI * 2, k = i * (NB + 1) + j; const v = rotate4([r1 * Math.cos(a), r1 * Math.sin(a), r2 * Math.cos(b), r2 * Math.sin(b)], A); let p = stereo(v, 2.4); const L = Math.hypot(...p); if (L > 30) p = p.map((q) => q * 30 / L); maxR = Math.max(maxR, L); pos.set(p, k * 3); c.setHSL((i / NA + 0.55) % 1, 0.75, 0.42 + 0.25 * (v[3] + 1) / 2); col.set([c.r, c.g, c.b], k * 3); } }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  }
  draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; draw(); },
    action(a) { if (a === 'xw') P.planes = 0; if (a === 'double') P.planes = 1; if (a === 'tumble') P.planes = 2; if (a === 'square') P.ratio = 0.5; if (a === 'thin') P.ratio = 0.85; if (a === 'pause') P.speed = P.speed ? 0 : 0.3; },
    readouts: () => [['Radii r₁, r₂', fmt(Math.sqrt(P.ratio), 3) + ', ' + fmt(Math.sqrt(1 - P.ratio), 3)], ['Shape in 4D', Math.abs(P.ratio - 0.5) < 0.01 ? 'Clifford torus (square, flat)' : 'flat torus on S³'], ['Gaussian curvature in 4D', '0 everywhere'], ['Area in 4D 4π²r₁r₂', fmt(4 * Math.PI ** 2 * Math.sqrt(P.ratio * (1 - P.ratio)), 2)], ['Projection', 'stereographic from S³'], ['Rotation', ['xw plane', 'xw + yz', 'four planes'][Math.round(P.planes)]]] });
}
