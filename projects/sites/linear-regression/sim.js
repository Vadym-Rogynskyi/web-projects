// Linear Regression — find the plane that best fits a cloud of points by minimising the squared vertical distances
// (least squares). Here house price depends on size and age, with random noise. Red sticks are residuals. R² says
// what share of the variation the plane explains. Data are simulated.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { noise: 40, n: 150, slope: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x07080f, cam: { radius: 34, posterRadius: 27, phi: 1.15, theta: -0.6, target: [0, 5, 0], auto: 0.03 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st; let objs = [], fit = {}, pts = [];
  const ax = axes({ x: [50, 300, 'Size (m²)'], y: [0, 900, 'Price ($k)'], z: [0, 60, 'Age (years)'], size: [20, 12, 16] }); scene.add(ax.group);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  function gen() { pts = []; for (let i = 0; i < Math.round(P.n); i++) { const s = 50 + Math.random() * 250, a = Math.random() * 60; pts.push([s, a, 80 + P.slope * s - 3 * a + gauss() * P.noise]); } }
  function solve() { // normal equations for y = b0 + b1 s + b2 a
    const X = pts.map(([s, a]) => [1, s, a]), y = pts.map((p) => p[2]); const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    X.forEach((r, k) => { for (let i = 0; i < 3; i++) { b[i] += r[i] * y[k]; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } });
    for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < 3; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < 3; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
    const w = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < 3; c++) s -= A[i][c] * w[c]; w[i] = s / A[i][i]; }
    const pred = (s, a) => w[0] + w[1] * s + w[2] * a, mean = y.reduce((s, v) => s + v, 0) / y.length; let ssr = 0, sst = 0; pts.forEach(([s, a, v]) => { ssr += (v - pred(s, a)) ** 2; sst += (v - mean) ** 2; }); fit = { w, r2: 1 - ssr / sst, rmse: Math.sqrt(ssr / pts.length), pred };
  }
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; solve();
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0x7fd8ff, emissive: 0x103040 }), pts.length), m4 = new THREE.Matrix4(), seg = [];
    pts.forEach(([s, a, v], i) => { const p = ax.map(s, Math.max(0, Math.min(900, v)), a); m4.makeTranslation(p.x, p.y, p.z); dots.setMatrixAt(i, m4); const q = ax.map(s, Math.max(0, Math.min(900, fit.pred(s, a))), a); seg.push(p.x, p.y, p.z, q.x, q.y, q.z); }); scene.add(dots); objs.push(dots);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); const res = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xff5c6a, transparent: true, opacity: 0.7 })); scene.add(res); objs.push(res);
    const pg = new THREE.PlaneGeometry(1, 1, 10, 10), pa = pg.attributes.position; for (let j = 0; j <= 10; j++) for (let i = 0; i <= 10; i++) { const s = 50 + i * 25, a = j * 6, p = ax.map(s, Math.max(0, Math.min(900, fit.pred(s, a))), a); pa.setXYZ(j * 11 + i, p.x, p.y, p.z); } pg.computeVertexNormals();
    const plane = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0xffc04a, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); scene.add(plane); objs.push(plane); const wire = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: 0xffe08a, wireframe: true, transparent: true, opacity: 0.3 })); scene.add(wire); objs.push(wire);
  }
  gen(); build();
  return sim({ st, P, set() { gen(); build(); },
    action(a) { if (a === 'new') gen(); if (a === 'outlier') pts.push([290, 5, 50], [60, 55, 880]); if (a === 'clean') { P.noise = 5; gen(); } build(); },
    readouts: () => [['Fitted equation', 'price = ' + fmt(fit.w[0], 0) + ' + ' + fmt(fit.w[1], 2) + '×size ' + (fit.w[2] < 0 ? '− ' : '+ ') + fmt(Math.abs(fit.w[2]), 2) + '×age'], ['True slope for size', fmt(P.slope, 2) + ' ($k per m²)'], ['R²', fmt(fit.r2, 3)], ['Typical error (RMSE)', '$' + fmt(fit.rmse, 0) + 'k'], ['Data points', String(pts.length)]] });
}
