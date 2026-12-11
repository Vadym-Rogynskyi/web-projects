// Minimal surfaces: soap-film shapes whose mean curvature is zero everywhere. The catenoid and helicoid are members of
// one 'associate family': X = cos α·(sinh v sin u, −sinh v cos u, u) + sin α·(cosh v cos u, cosh v sin u, v). As α turns,
// the surface bends from helicoid to catenoid without stretching — every point keeps its curvature.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { kind: 0, alpha: 0, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07090d, cam: { radius: 16, posterRadius: 12.5, phi: 1.2, theta: 0.6, auto: 0.03 }, hemi: [0xffffff, 0x223, 1.0], sun: [0xffffff, 1.8, 10, 14, 8] });
  const NU = 120, NV = 48, g = new THREE.BufferGeometry(); const pos = new Float32Array((NU + 1) * (NV + 1) * 3), uvs = new Float32Array((NU + 1) * (NV + 1) * 2), idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const k = i * (NV + 1) + j; uvs[k * 2] = i / NU * 6; uvs[k * 2 + 1] = j / NV * 3; if (i < NU && j < NV) { const a = k, b = k + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c2 = cv.getContext('2d'); c2.fillStyle = '#3a7ad8'; c2.fillRect(0, 0, 128, 128); c2.fillStyle = '#ffd27a'; c2.fillRect(0, 0, 128, 8); c2.fillRect(0, 0, 8, 128); const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.25, metalness: 0.1, clearcoat: 0.6, iridescence: 0.6 })); mesh.frustumCulled = false; st.scene.add(mesh);
  let T = 0;
  function X(u, v) { const k = Math.round(P.kind), a = P.alpha * Math.PI / 2; if (k === 0) { const ca = Math.cos(a), sa = Math.sin(a); return [ca * Math.sinh(v) * Math.sin(u) + sa * Math.cosh(v) * Math.cos(u), ca * u + sa * v, ca * -Math.sinh(v) * Math.cos(u) + sa * Math.cosh(v) * Math.sin(u)]; }
    if (k === 1) { const x = u * Math.cos(v), y = u * Math.sin(v); const s = 0.6; return [s * (x - x ** 3 / 3 + x * y * y), s * (x * x - y * y), s * (-y + y ** 3 / 3 - x * x * y)]; }
    if (k === 2) { const x = u * 0.98, y = v * 0.98, z = Math.log(Math.max(1e-6, Math.cos(y)) / Math.max(1e-6, Math.cos(x))); return [x * 1.8, Math.max(-4, Math.min(4, z)), y * 1.8]; }
    const r = 1 + 0.15 * v, th = u; return [r * Math.cos(th) * 1.5, v * 0.6 + Math.sin(3 * th) * 0.3 * v, r * Math.sin(th) * 1.5]; }
  function draw() { const k = Math.round(P.kind); for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { let u, v; if (k === 0) { u = -Math.PI + 2 * Math.PI * i / NU; v = -1.6 + 3.2 * j / NV; } else if (k === 1) { u = 2.0 * j / NV; v = 2 * Math.PI * i / NU; } else { u = -Math.PI / 2 + Math.PI * i / NU; v = -Math.PI / 2 + Math.PI * j / NV; } const p = X(u, v); pos.set(p.map((c) => c * 1.3), (i * (NV + 1) + j) * 3); } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
  if (mode === 'poster') P.alpha = 0.55; draw(); let key = '';
  return sim({ st, P, set(k) { if (k === 'alpha') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto && Math.round(P.kind) === 0) { T += dt * 0.35; P.alpha = 0.5 - 0.5 * Math.cos(T); } const k2 = Math.round(P.kind) + ':' + P.alpha.toFixed(3); if (k2 !== key) { key = k2; draw(); } },
    action(a) { if (a === 'family') { P.kind = 0; P.auto = 1; } if (a === 'helicoid') { P.kind = 0; P.auto = 0; P.alpha = 0; } if (a === 'catenoid') { P.kind = 0; P.auto = 0; P.alpha = 1; } if (a === 'enneper') P.kind = 1; if (a === 'scherk') P.kind = 2; },
    readouts: () => { const k = Math.round(P.kind); return [['Surface', k === 0 ? (P.alpha < 0.02 ? 'helicoid' : P.alpha > 0.98 ? 'catenoid' : 'associate family member') : k === 1 ? 'Enneper surface' : 'Scherk surface'], ['Mean curvature H', '0 everywhere'], ['Bend angle α', k === 0 ? fmt(P.alpha * 90, 0) + '°' : '—'], ['Discovered', k === 0 ? 'Euler 1744 (catenoid), Meusnier 1776 (helicoid)' : k === 1 ? 'Enneper 1864' : 'Scherk 1834'], ['Physical model', 'soap film on a wire frame']]; } });
}
