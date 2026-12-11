// Eigenvectors: a 3×3 matrix A morphs a sphere of points into an ellipsoid as t goes from 0 (identity) to 1 (A).
// Most arrows turn, but eigenvectors only stretch: Av = λv. For symmetric matrices they are perpendicular and are the
// ellipsoid's axes. Eigenvalues are found with the Jacobi method.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const PRE = [
  { n: 'stretch (diagonal)', A: [[2, 0, 0], [0, 0.6, 0], [0, 0, 1.3]] },
  { n: 'symmetric, tilted axes', A: [[1.6, 0.5, 0.2], [0.5, 1.0, -0.3], [0.2, -0.3, 0.6]] },
  { n: 'flatten to a plane (λ = 0)', A: [[1, 0.4, 0], [0.4, 0.8, 0], [0, 0, 0]] },
  { n: 'reflect one axis (λ < 0)', A: [[1.2, 0, 0.3], [0, -0.9, 0], [0.3, 0, 1.0]] },
  { n: 'covariance of a data cloud', A: [[2.2, 1.1, 0.4], [1.1, 1.0, 0.2], [0.4, 0.2, 0.35]] },
];
function jacobi(S) { const a = S.map((r) => r.slice()), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (let sweep = 0; sweep < 50; sweep++) { let off = 0; for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) off += a[p][q] ** 2; if (off < 1e-14) break; for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) { if (Math.abs(a[p][q]) < 1e-15) continue; const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let k = 0; k < 3; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; } for (let k = 0; k < 3; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; } for (let k = 0; k < 3; k++) { const vkp = v[k][p], vkq = v[k][q]; v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq; } } } return { vals: [a[0][0], a[1][1], a[2][2]], vecs: [0, 1, 2].map((j) => [v[0][j], v[1][j], v[2][j]]) }; }
export async function create(canvas, { params, mode }) {
  const P = { preset: 1, t: 0, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08090e, cam: { radius: 16, posterRadius: 12.5, phi: 1.05, theta: 0.6, auto: 0.03 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.5, 10, 14, 8] });
  const { scene } = st; const R = 2.6;
  const sg = new THREE.SphereGeometry(R, 48, 32), base = sg.attributes.position.array.slice(); const blob = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0x5a8aff, transparent: true, opacity: 0.35, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide })); scene.add(blob);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(sg), new THREE.LineBasicMaterial({ color: 0xaac4ff, transparent: true, opacity: 0.15 })); scene.add(wire);
  const NA = 26, arrows = []; for (let i = 0; i < NA; i++) { const ph = Math.acos(1 - 2 * (i + 0.5) / NA), th = Math.PI * (1 + Math.sqrt(5)) * i; const v = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)); const a = new THREE.ArrowHelper(v, new THREE.Vector3(), R, 0x8090b0, 0.3, 0.16); scene.add(a); arrows.push({ v, a }); }
  const eig = [0, 1, 2].map((i) => { const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), R, [0xffd23a, 0xff5a7a, 0x5affb0][i], 0.5, 0.3); const b = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), R, [0xffd23a, 0xff5a7a, 0x5affb0][i], 0.5, 0.3); scene.add(a, b); return [a, b]; });
  let T = 0, E = jacobi(PRE[1].A), pk = -1, M = PRE[1].A; const tmp = new THREE.Vector3();
  const apply = (M, v) => new THREE.Vector3(M[0][0] * v.x + M[0][1] * v.y + M[0][2] * v.z, M[1][0] * v.x + M[1][1] * v.y + M[1][2] * v.z, M[2][0] * v.x + M[2][1] * v.y + M[2][2] * v.z);
  function draw() {
    const pr = PRE[Math.round(P.preset)]; if (pk !== Math.round(P.preset)) { pk = Math.round(P.preset); E = jacobi(pr.A); }
    const t = P.t; M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 - t : 0) + t * pr.A[i][j]));
    const pa = sg.attributes.position; for (let k = 0; k < pa.count; k++) { tmp.set(base[k * 3], base[k * 3 + 1], base[k * 3 + 2]); const w = apply(M, tmp); pa.setXYZ(k, w.x, w.y, w.z); } pa.needsUpdate = true; sg.computeVertexNormals(); wire.geometry.dispose(); wire.geometry = new THREE.WireframeGeometry(sg);
    arrows.forEach(({ v, a }) => { const w = apply(M, v); const L = w.length(); a.visible = L > 0.02; if (L > 0.02) { a.setDirection(w.clone().normalize()); a.setLength(L * R, 0.3, 0.16); } const turn = v.angleTo(w); a.setColor(new THREE.Color().setHSL(0.6 - Math.min(1, turn / 1.2) * 0.6, 0.5, 0.6)); });
    E.vecs.forEach((ev, i) => { const v = new THREE.Vector3(...ev); const lam = (1 - t) + t * E.vals[i]; [1, -1].forEach((sgn, j) => { const d = v.clone().multiplyScalar(sgn * Math.sign(lam || 1)); const L = Math.abs(lam) * R; eig[i][j].visible = L > 0.05; if (L > 0.05) { eig[i][j].setDirection(d); eig[i][j].setLength(L + 0.01, 0.5, 0.3); } }); });
  }
  if (mode === 'poster') P.t = 1; draw(); let key = '';
  return sim({ st, P, set(k) { if (k === 't') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt * 0.4; P.t = 0.5 - 0.5 * Math.cos(T); } const k = Math.round(P.preset) + ':' + P.t.toFixed(3); if (k !== key) { key = k; draw(); } },
    action(a) { if (a === 'next') P.preset = (Math.round(P.preset) + 1) % PRE.length; if (a === 'apply') { P.auto = 0; P.t = 1; } if (a === 'identity') { P.auto = 0; P.t = 0; } if (a === 'morph') P.auto = 1; if (a === 'flat') P.preset = 2; if (a === 'pca') P.preset = 4; },
    readouts: () => { const pr = PRE[Math.round(P.preset)], A = pr.A, det = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]); return [['Matrix', pr.n], ['Eigenvalues λ', E.vals.map((v) => fmt(v, 2)).join(', ')], ['det A = λ₁λ₂λ₃', fmt(det, 3)], ['trace = Σλ', fmt(A[0][0] + A[1][1] + A[2][2], 2)], ['Morph t', fmt(P.t, 2) + ' (I → A)']]; } });
}
