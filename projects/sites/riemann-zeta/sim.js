// The Riemann zeta function ζ(s) on the critical strip. Height is log|ζ(s)|, colour is its argument. The non-trivial
// zeros appear as pits; all known ones sit on the critical line Re(s) = ½ (the Riemann hypothesis). ζ is evaluated
// for Re(s) > 0 with Borwein's accelerated alternating series: ζ(s) = η(s)/(1 − 2^{1−s}).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { hsl } from '../kit/field.js';
const NB = 40; const dk = (() => { const n = NB, d = []; let s = 0; for (let i = 0; i <= n; i++) { let num = 1, den = 1; // n Σ_{j≤i} (n+j−1)! 4^j / ((n−j)!(2j)!)
  let term = 0; for (let j = 0; j <= i; j++) { let f = 1; for (let k = n - j + 1; k <= n + j - 1; k++) f *= k; let g = 1; for (let k = 2; k <= 2 * j; k++) g *= k; term += n * f * Math.pow(4, j) / g; } d.push(term); } return d; })();
function zeta(sr, si) { // Borwein, accurate for Re s > 0, moderate Im s
  let ar = 0, ai = 0; for (let k = 0; k < NB; k++) { const c = (k % 2 ? -1 : 1) * (dk[k] - dk[NB]); const l = Math.log(k + 1), m = Math.exp(-sr * l), th = -si * l; ar += c * m * Math.cos(th); ai += c * m * Math.sin(th); }
  // divide by −d_n (1 − 2^{1−s})
  const l2 = Math.log(2), m2 = Math.exp((1 - sr) * l2), t2 = -si * l2, br = -dk[NB] * (1 - m2 * Math.cos(t2)), bi = -dk[NB] * (-m2 * Math.sin(t2)); const dd = br * br + bi * bi; return [(ar * br + ai * bi) / dd, (ai * br - ar * bi) / dd]; }
const ZEROS = [14.1347, 21.0220, 25.0109, 30.4249, 32.9351, 37.5862, 40.9187, 43.3271, 48.0052];
export async function create(canvas, { params, mode }) {
  const P = { tmax: 42, hgt: 1, speed: 2.5, ...params };
  const st = stage(canvas, mode, { clear: 0x07070c, cam: { radius: 30, posterRadius: 24, phi: 0.9, theta: 1.15, target: [0, 0, 0], auto: 0.012 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.5, 10, 20, 8] });
  const { scene } = st; const X0 = 0.05, X1 = 1.6, NX = 64, NY = 300, WX = 8, WY = 30;
  const g = new THREE.PlaneGeometry(WX, WY, NX - 1, NY - 1).rotateX(-Math.PI / 2); const col = new Float32Array(NX * NY * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const surf = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })); scene.add(surf);
  const lineX = (0.5 - X0) / (X1 - X0) * WX - WX / 2; const crit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, WY), new THREE.MeshBasicMaterial({ color: 0xffffff })); crit.position.set(lineX, 0.02, 0); scene.add(crit);
  const zm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd23a }), ZEROS.length); scene.add(zm);
  const walker = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff5a7a })); scene.add(walker);
  let key = '', ty = 0, val = [0, 0]; const pos = g.attributes.position, m4 = new THREE.Matrix4();
  const toZ = (t) => WY / 2 - (t - 0) / P.tmax * WY; // t grows away from viewer
  function build() { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, sr = X0 + (X1 - X0) * i / (NX - 1), t = P.tmax * j / (NY - 1); const z = zeta(sr, t), m = Math.hypot(z[0], z[1]), a = Math.atan2(z[1], z[0]); const L = Math.max(-2.5, Math.min(2.5, Math.log(m + 1e-9))); pos.setY(k, L * P.hgt); pos.setZ(k, toZ(t)); const ring = ((Math.log2(m + 1e-12) % 1) + 1) % 1; const c = hsl(a / (2 * Math.PI), 0.8, 0.35 + 0.25 * ring); col.set(c, k * 3); } pos.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals(); ZEROS.forEach((z, i) => { if (z < P.tmax) m4.makeTranslation(lineX, -2.5 * P.hgt - 0.1, toZ(z)); else m4.makeScale(0, 0, 0); zm.setMatrixAt(i, m4); }); zm.instanceMatrix.needsUpdate = true; }
  build();
  return sim({ st, P, step(dt) { const k = Math.round(P.tmax) + ':' + P.hgt; if (k !== key) { key = k; build(); } if (mode !== 'poster') ty = (ty + dt * P.speed) % P.tmax; else ty = 14.13; val = zeta(0.5, ty); const L = Math.max(-2.5, Math.min(2.5, Math.log(Math.hypot(...val) + 1e-9))); walker.position.set(lineX, L * P.hgt + 0.3, toZ(ty)); },
    action(a) { if (a === 'first') { P.speed = 0; ty = 14.1347; } if (a === 'walk') P.speed = 2.5; if (a === 'far') P.tmax = 50; if (a === 'near') P.tmax = 26; if (a === 'flat') P.hgt = P.hgt ? 0 : 1; },
    readouts: () => { const near = ZEROS.reduce((b, z) => (Math.abs(z - ty) < Math.abs(b - ty) ? z : b), ZEROS[0]); return [['Point on critical line', 's = ½ + ' + fmt(ty, 2) + 'i'], ['ζ(s)', fmt(val[0], 3) + (val[1] >= 0 ? ' + ' : ' − ') + fmt(Math.abs(val[1]), 3) + 'i'], ['|ζ(s)|', fmt(Math.hypot(...val), 4)], ['Nearest zero', '½ + ' + fmt(near, 4) + 'i'], ['Zeros shown', String(ZEROS.filter((z) => z < P.tmax).length) + ' (all on Re s = ½)'], ['Riemann hypothesis', 'unproven since 1859']]; } });
}
