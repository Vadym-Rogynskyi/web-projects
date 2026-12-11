// e^{iθ} = cos θ + i sin θ, drawn in 3D: as θ grows, the complex number traces a helix whose shadows on the walls are
// the cosine and sine waves. In front, the series 1 + iπ + (iπ)²/2! + … is drawn as a chain of arrows turning 90°
// at each step; it spirals in and lands exactly on −1. Hence e^{iπ} + 1 = 0.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { polyline, label } from '../kit/chart.js';
import { edgeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 0.6, terms: 12, x: 3.14159, ...params };
  const st = stage(canvas, mode, { clear: 0x08080f, cam: { radius: 24, posterRadius: 19, phi: 1.15, theta: 0.85, target: [0, 0, 2], auto: 0.012 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.4, 10, 20, 8] });
  const { scene } = st; const R = 3, K = 1.1, S = 400; // helix: x = R cos, y = R sin, z = K·θ
  const helix = edgeSet(S, 0.07, new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x442200 })); scene.add(helix.mesh);
  const cosW = polyline(S, 0x5ad0ff), sinW = polyline(S, 0xff6a8a); scene.add(cosW, sinW);
  const wallA = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ color: 0x5ad0ff, transparent: true, opacity: 0.05, side: THREE.DoubleSide })); wallA.position.set(0, -R - 1.5, 6); wallA.rotation.x = Math.PI / 2; wallA.rotation.z = Math.PI / 2;
  const wallB = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ color: 0xff6a8a, transparent: true, opacity: 0.05, side: THREE.DoubleSide })); wallB.position.set(-R - 1.5, 0, 6); wallB.rotation.y = Math.PI / 2; scene.add(wallA, wallB);
  const circle = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 6, 96), new THREE.MeshBasicMaterial({ color: 0x8090b0 })); scene.add(circle);
  const ax1 = new THREE.Mesh(new THREE.BoxGeometry(2 * R + 3, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0x8090b0 })), ax2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2 * R + 3, 0.03), new THREE.MeshBasicMaterial({ color: 0x8090b0 })); scene.add(ax1, ax2);
  const chain = edgeSet(40, 0.06, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x222222 })); scene.add(chain.mesh);
  const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(0.14, 0.35, 10), new THREE.MeshStandardMaterial({ color: 0x6aff9a }), 40); tips.frustumCulled = false; scene.add(tips);
  const pt = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(pt);
  const lm1 = label('−1', { size: 0.7, color: '#ffd23a' }); lm1.position.set(-R - 0.7, 0.7, 0); const l1 = label('1', { size: 0.6, color: '#aab4d0' }); l1.position.set(R + 0.6, 0.6, 0); const li = label('i', { size: 0.6, color: '#aab4d0' }); li.position.set(0.5, R + 0.6, 0); scene.add(lm1, l1, li);
  let th = 0, ps = [1, 0]; const m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  function draw() {
    const pts = []; const tmax = Math.max(0.01, th); for (let s = 0; s < S; s++) { const t = tmax * s / (S - 1); pts.push([R * Math.cos(t), R * Math.sin(t), K * t]); }
    for (let s = 0; s < S - 1; s++) helix.set(s, pts[s], pts[s + 1]); helix.done(S - 1);
    cosW.setPoints(pts.map(([x, , z]) => new THREE.Vector3(x, -R - 1.5, z))); sinW.setPoints(pts.map(([, y, z]) => new THREE.Vector3(-R - 1.5, y, z)));
    pt.position.set(R * Math.cos(th), R * Math.sin(th), K * th);
    const N = Math.round(P.terms), x = P.x; let re = 0, im = 0, tr = 1, ti = 0; // term_k = (ix)^k / k!
    for (let k = 0; k < N; k++) { const a = [re * R, im * R, 0]; re += tr; im += ti; const b = [re * R, im * R, 0]; chain.set(k, a, b); const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], 0); const L = dir.length(); if (L > 1e-3) { q.setFromUnitVectors(up, dir.normalize()); m.compose(new THREE.Vector3(...b), q, new THREE.Vector3(1, 1, 1).multiplyScalar(Math.min(1, L / 0.4))); } else m.makeScale(0, 0, 0); tips.setMatrixAt(k, m); const nr = -ti * x / (k + 1), ni = tr * x / (k + 1); tr = nr; ti = ni; }
    chain.done(N); tips.count = N; tips.instanceMatrix.needsUpdate = true; ps = [re, im];
  }
  if (mode === 'poster') th = 2 * Math.PI * 0.9; draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster') { th += dt * P.speed; if (th > 4 * Math.PI) th = 0; } draw(); },
    action(a) { if (a === 'pi') P.x = Math.PI; if (a === 'half') P.x = Math.PI / 2; if (a === 'tau') P.x = 2 * Math.PI; if (a === 'few') P.terms = 4; if (a === 'many') P.terms = 25; if (a === 'restart') th = 0; },
    readouts: () => [['θ (helix)', fmt(th, 2) + ' rad = ' + fmt(th * 180 / Math.PI, 0) + '°'], ['e^{iθ}', fmt(Math.cos(th), 3) + (Math.sin(th) >= 0 ? ' + ' : ' − ') + fmt(Math.abs(Math.sin(th)), 3) + 'i'], ['Series for e^{ix}, x', fmt(P.x, 4)], ['Partial sum (' + Math.round(P.terms) + ' terms)', fmt(ps[0], 4) + (ps[1] >= 0 ? ' + ' : ' − ') + fmt(Math.abs(ps[1]), 4) + 'i'], ['Distance to cos x + i sin x', Math.hypot(ps[0] - Math.cos(P.x), ps[1] - Math.sin(P.x)).toExponential(2)]] });
}
