// Solids of revolution: spin the curve y = f(x) around the x-axis. The disk method adds up thin coins of area π f(x)²:
// V = π ∫ f(x)² dx. Gabriel's horn (y = 1/x for x ≥ 1) is the paradox: finite volume π, infinite surface area.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const FN = [
  { n: 'y = √x (paraboloid)', f: (x) => Math.sqrt(x), a: 0, b: 4 },
  { n: 'y = 1 + 0.5 sin 2x (vase)', f: (x) => 1 + 0.5 * Math.sin(2 * x), a: 0, b: 5 },
  { n: 'y = 1/x (Gabriel\'s horn)', f: (x) => 1 / x, a: 1, b: 9 },
  { n: 'y = √(4 − x²) (sphere)', f: (x) => Math.sqrt(Math.max(0, 4 - x * x)), a: -2, b: 2 },
  { n: 'y = eˣ/4 (trumpet)', f: (x) => Math.exp(x) / 4, a: 0, b: 2.3 },
];
export async function create(canvas, { params, mode }) {
  const P = { fn: 1, sweep: 1, auto: 1, disks: 12, ...params };
  const st = stage(canvas, mode, { clear: 0x09090e, cam: { radius: 17, posterRadius: 13.5, phi: 1.15, theta: 0.65, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.6, 10, 14, 8] });
  const { scene } = st; const NX = 120, NT = 96;
  const g = new THREE.BufferGeometry(); const pos = new Float32Array((NX + 1) * (NT + 1) * 3), idx = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const solid = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x5ab0ff, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.55, side: THREE.DoubleSide, clearcoat: 0.6, depthWrite: false })); solid.frustumCulled = false; scene.add(solid);
  const curve = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(201 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffd23a })); scene.add(curve);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 20, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); axis.rotation.z = Math.PI / 2; scene.add(axis);
  const disks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 48), new THREE.MeshStandardMaterial({ color: 0xff8a5a, roughness: 0.4, transparent: true, opacity: 0.85 }), 60); disks.frustumCulled = false; scene.add(disks);
  let T = 0, V = 0, A = 0, Vd = 0, fi = -1; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  function draw() {
    const fn = FN[Math.round(P.fn)], a = fn.a, b = fn.b, mid = (a + b) / 2, S = 9 / Math.max(4, b - a) * 1.2, phi = P.sweep * Math.PI * 2;
    for (let i = 0; i <= NX; i++) { const x = a + (b - a) * i / NX, r = fn.f(x); for (let j = 0; j <= NT; j++) { const th = phi * j / NT, k = (i * (NT + 1) + j) * 3; pos[k] = (x - mid) * S; pos[k + 1] = r * Math.cos(th) * S; pos[k + 2] = r * Math.sin(th) * S; } } g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    const cp = curve.geometry.attributes.position; for (let i = 0; i <= 200; i++) { const x = a + (b - a) * i / 200; cp.setXYZ(i, (x - mid) * S, fn.f(x) * S, 0); } cp.needsUpdate = true;
    const n = Math.round(P.disks), h = (b - a) / n; Vd = 0; for (let i = 0; i < 60; i++) { if (i < n) { const x = a + (i + 0.5) * h, r = fn.f(x); Vd += Math.PI * r * r * h; m4.compose(new THREE.Vector3((x - mid) * S, 0, 0), q, new THREE.Vector3(r * S, h * S * 0.92, r * S)); } else m4.makeScale(0, 0, 0); disks.setMatrixAt(i, m4); } disks.instanceMatrix.needsUpdate = true; disks.visible = P.sweep > 0.98;
    if (fi !== Math.round(P.fn)) { fi = Math.round(P.fn); V = 0; A = 0; const M = 4000, dx = (b - a) / M; for (let i = 0; i < M; i++) { const x = a + (i + 0.5) * dx, r = fn.f(x), dr = (fn.f(x + 1e-5) - fn.f(x - 1e-5)) / 2e-5; V += Math.PI * r * r * dx; A += 2 * Math.PI * r * Math.sqrt(1 + dr * dr) * dx; } }
  }
  draw();
  return sim({ st, P, set(k) { if (k === 'sweep') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt * 0.3; P.sweep = Math.min(1, (T % 3) / 2); } draw(); },
    action(a) { if (a === 'next') { P.fn = (Math.round(P.fn) + 1) % FN.length; T = 0; } if (a === 'horn') { P.fn = 2; T = 0; } if (a === 'sphere') { P.fn = 3; T = 0; } if (a === 'spin') { P.auto = 1; T = 0; } if (a === 'coins') { P.auto = 0; P.sweep = 1; P.disks = 40; } },
    readouts: () => { const fn = FN[Math.round(P.fn)]; return [['Curve', fn.n], ['Interval', '[' + fn.a + ', ' + fn.b + ']'], ['Volume π∫f²dx', fmt(V, 3)], ['Disk-method estimate (' + Math.round(P.disks) + ' coins)', fmt(Vd, 3)], ['Surface area', fmt(A, 3) + (Math.round(P.fn) === 2 ? ' (→ ∞ as the horn extends)' : '')], ['Swept angle', fmt(P.sweep * 360, 0) + '°']]; } });
}
