// Height-field helper: an N×N grid mesh with per-vertex heights and colors, plus an optional texture canvas.
import { THREE } from './stage.js';
export function heightField(N, size, opts = {}) {
  const g = new THREE.PlaneGeometry(size, size, N - 1, N - 1).rotateX(-Math.PI / 2);
  const col = new Float32Array(N * N * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.rough ?? 0.55, metalness: 0.05, side: THREE.DoubleSide, flatShading: !!opts.flat });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; const pos = g.attributes.position; const c = new THREE.Color();
  // fn(i, j, u, v) -> [height, r, g, b]; u,v in [-1,1]
  mesh.fill = (fn) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, u = i / (N - 1) * 2 - 1, v = j / (N - 1) * 2 - 1; const [h, r, gg, b] = fn(i, j, u, v); pos.setY(k, h); col[k * 3] = r; col[k * 3 + 1] = gg; col[k * 3 + 2] = b; } pos.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals(); };
  mesh.N = N; mesh.size = size; return mesh;
}
export function hsl(h, s, l) { const c = new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l); return [c.r, c.g, c.b]; }
// minimal complex arithmetic on [re, im]
export const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-300; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
  abs: (a) => Math.hypot(a[0], a[1]), arg: (a) => Math.atan2(a[1], a[0]), exp: (a) => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; },
  pow: (a, n) => { let r = [1, 0]; for (let i = 0; i < n; i++) r = cx.mul(r, a); return r; },
  sin: (a) => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])],
};
