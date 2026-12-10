// Principal Component Analysis — find the directions along which data vary most. The arrows are the principal
// components (eigenvectors of the covariance matrix), scaled by how much variance each explains. Press project to
// flatten the 3D cloud onto its best 2D plane while keeping as much information as possible.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { stretch: 3, flat: 0.4, ...params };
  const st = stage(canvas, mode, { clear: 0x06060d, cam: { radius: 26, posterRadius: 20, phi: 1.15, theta: 0.6, auto: 0.05 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; const N = 1200;
  const raw = new Float32Array(N * 3), pos = new Float32Array(N * 3), col = new Float32Array(N * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.32, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false })));
  const arrows = [0xff5c6a, 0x7fffb0, 0x5fa8ff].map((c) => { const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, c, 0.8, 0.5); scene.add(a); return a; });
  const planeM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false })); scene.add(planeM);
  let vecs = [], vals = [], proj = 0, target = 0;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  function eig(A) { const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], a = A.map((r) => r.slice()); for (let sweep = 0; sweep < 50; sweep++) for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) { if (Math.abs(a[p][q]) < 1e-12) continue; const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(th), s = Math.sin(th); for (let k = 0; k < 3; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; } for (let k = 0; k < 3; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; } for (let k = 0; k < 3; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; } } return [0, 1, 2].map((i) => [a[i][i], new THREE.Vector3(V[0][i], V[1][i], V[2][i])]).sort((x, y) => y[0] - x[0]); }
  function gen() { const R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.6, 0.9, 0.3)), v = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < N; i++) { v.set(gauss() * P.stretch, gauss() * 1.4, gauss() * P.flat).applyMatrix4(R); raw.set([v.x, v.y, v.z], i * 3); c.setHSL(0.55 + 0.25 * Math.tanh(gauss() * 0 + v.x / 8), 0.75, 0.6); col.set([c.r, c.g, c.b], i * 3); } g.attributes.color.needsUpdate = true;
    const m = [0, 0, 0]; for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) m[k] += raw[i * 3 + k] / N; const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a][b] += (raw[i * 3 + a] - m[a]) * (raw[i * 3 + b] - m[b]) / (N - 1);
    const e = eig(C); vals = e.map((x) => x[0]); vecs = e.map((x) => x[1]); arrows.forEach((a, k) => { a.setDirection(vecs[k]); a.setLength(Math.sqrt(vals[k]) * 2.5 + 0.6, 0.8, 0.5); });
    planeM.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vecs[2]); planeM.scale.set(Math.sqrt(vals[0]) * 7, Math.sqrt(vals[0]) * 7, 1); place(); }
  function place() { const v = new THREE.Vector3(); for (let i = 0; i < N; i++) { v.set(raw[i * 3], raw[i * 3 + 1], raw[i * 3 + 2]); const d = v.dot(vecs[2]); v.addScaledVector(vecs[2], -d * proj); pos.set([v.x, v.y, v.z], i * 3); } g.attributes.position.needsUpdate = true; }
  gen(); if (mode === 'poster') { proj = target = 0.6; place(); }
  const tot = () => vals.reduce((a, b) => a + b, 0);
  return sim({ st, P, set() { gen(); },
    action(a) { if (a === 'project') target = target > 0.5 ? 0 : 1; if (a === 'new') gen(); if (a === 'ball') { P.stretch = 1.4; P.flat = 1.4; gen(); } },
    step(dt) { if (Math.abs(proj - target) > 1e-3) { proj += (target - proj) * Math.min(1, dt * 2); place(); } },
    readouts: () => [['PC1 explains (red)', fmt(vals[0] / tot() * 100, 1) + '%'], ['PC2 explains (green)', fmt(vals[1] / tot() * 100, 1) + '%'], ['PC3 explains (blue)', fmt(vals[2] / tot() * 100, 1) + '%'], ['Kept after projecting to 2D', fmt((vals[0] + vals[1]) / tot() * 100, 1) + '%'], ['View', target > 0.5 ? 'projected onto PC1–PC2 plane' : 'original 3D data']] });
}
