// Helpers for 4D scenes: rotations in the six planes, projections to 3D, and instanced edges/nodes.
import { THREE } from './stage.js';
const R = (p, q, t) => { const c = Math.cos(t), s = Math.sin(t); return [p * c - q * s, p * s + q * c]; };
export function rotate4(v, a) {
  let [x, y, z, w] = v;
  if (a.xy) [x, y] = R(x, y, a.xy); if (a.xz) [x, z] = R(x, z, a.xz); if (a.xw) [x, w] = R(x, w, a.xw);
  if (a.yz) [y, z] = R(y, z, a.yz); if (a.yw) [y, w] = R(y, w, a.yw); if (a.zw) [z, w] = R(z, w, a.zw);
  return [x, y, z, w];
}
export const planeSets = [['xw'], ['xw', 'yz'], ['xw', 'yw', 'zw', 'xy']];
export function angles(t, set, speed = 1) { const a = {}; planeSets[set].forEach((p, i) => (a[p] = t * speed * (1 - i * 0.17))); return a; }
export function project(v, d = 3, scale = 1) { const s = scale * d / Math.max(0.15, d - v[3]); return [v[0] * s, v[1] * s, v[2] * s]; }
export function stereo(v, scale = 1) { const s = scale / Math.max(0.02, 1 - v[3]); return [v[0] * s, v[1] * s, v[2] * s]; }
export function edgeSet(n, r, material) {
  const g = new THREE.CylinderGeometry(r, r, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  const mesh = new THREE.InstancedMesh(g, material, n); mesh.frustumCulled = false; const o = new THREE.Object3D(), A = new THREE.Vector3(), B = new THREE.Vector3(), col = new THREE.Color();
  return { mesh, set(i, a, b, c) { A.set(a[0], a[1], a[2]); B.set(b[0], b[1], b[2]); o.position.copy(A); o.lookAt(B); o.scale.set(1, 1, Math.max(1e-4, A.distanceTo(B))); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (c !== undefined) mesh.setColorAt(i, col.set(c)); }, done(n) { if (n !== undefined) mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; } };
}
export function nodeSet(n, r, material) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 8), material, n); mesh.frustumCulled = false; const m = new THREE.Matrix4(), col = new THREE.Color();
  return { mesh, set(i, p, s = 1, c) { m.makeScale(s, s, s).setPosition(p[0], p[1], p[2]); mesh.setMatrixAt(i, m); if (c !== undefined) mesh.setColorAt(i, col.set(c)); }, done(n) { if (n !== undefined) mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; } };
}
export const dist4 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);
export function edgesByLength(V, len, tol = 1e-3) { const E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(dist4(V[i], V[j]) - len) < tol) E.push([i, j]); return E; }
export function wColor(w, lo = -1, hi = 1) { const t = Math.min(1, Math.max(0, (w - lo) / (hi - lo))); return new THREE.Color().setHSL(0.62 - 0.55 * t, 0.85, 0.58); }
