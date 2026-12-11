// Riemann sums in 3D: the volume under a surface z = f(x, y) over a square is approximated by n × n boxes whose
// heights are f sampled at a corner, the centre, or a random point of each cell. As n grows, the boxes converge to
// the true double integral (computed here with a 400 × 400 midpoint grid).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { heightField, hsl } from '../kit/field.js';
const FN = [
  { n: '3·e^{−(x²+y²)/2}', f: (x, y) => 3 * Math.exp(-(x * x + y * y) / 2) },
  { n: '2 + sin x · cos y', f: (x, y) => 2 + Math.sin(x) * Math.cos(y) },
  { n: '1 + (x² − y²)/6', f: (x, y) => 1 + (x * x - y * y) / 6 },
  { n: '2 + 0.6·sin(x·y)', f: (x, y) => 2 + 0.6 * Math.sin(x * y) },
];
export async function create(canvas, { params, mode }) {
  const P = { n: 6, rule: 1, fn: 0, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0a10, cam: { radius: 22, posterRadius: 18, phi: 0.95, theta: 0.6, target: [0, 1.5, 0], auto: 0.02 }, hemi: [0xffffff, 0x222, 1.1], sun: [0xffffff, 1.5, 10, 20, 8] });
  const { scene } = st; const L = 3, SC = 2.4; // domain [-L, L]^2, scale to world
  const surf = heightField(90, 2 * L * SC); surf.material.transparent = true; surf.material.opacity = 0.45; surf.material.depthWrite = false; scene.add(surf);
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 }), 40 * 40); boxes.frustumCulled = false; scene.add(boxes);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 40 * 40); scene.add(dots);
  scene.add(new THREE.GridHelper(2 * L * SC + 2, 16, 0x2a3040, 0x161a24));
  let exact = 0, sum = 0, fi = -1, key = '', T = 0; const m = new THREE.Matrix4(), col = new THREE.Color(); let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function build() {
    const fn = FN[Math.round(P.fn)]; if (fi !== Math.round(P.fn)) { fi = Math.round(P.fn); surf.fill((i, j, u, v) => { const h = fn.f(u * L, v * L); return [h * SC * 0.8, ...hsl(0.55 - h * 0.08, 0.7, 0.6)]; }); let e = 0; const M = 400; for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) e += fn.f(-L + (i + 0.5) * 2 * L / M, -L + (j + 0.5) * 2 * L / M); exact = e * (2 * L / M) ** 2; }
    const n = Math.round(P.n), h = 2 * L / n, rule = Math.round(P.rule); sum = 0; seed = 7;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const fx = rule === 0 ? 0 : rule === 1 ? 0.5 : rule === 2 ? 1 : rnd(), fy = rule === 0 ? 0 : rule === 1 ? 0.5 : rule === 2 ? 1 : rnd(); const x = -L + (i + fx) * h, y = -L + (j + fy) * h, z = fn.f(x, y); sum += z * h * h; const k = i * n + j;
      m.makeScale(h * SC * 0.96, Math.max(0.001, z * SC * 0.8), h * SC * 0.96).setPosition((-L + (i + 0.5) * h) * SC, z * SC * 0.4, (-L + (j + 0.5) * h) * SC); boxes.setMatrixAt(k, m); boxes.setColorAt(k, col.setHSL(0.08 + 0.1 * ((i + j) % 2), 0.75, 0.55));
      m.makeTranslation(x * SC, z * SC * 0.8 + 0.05, y * SC); dots.setMatrixAt(k, m); }
    boxes.count = n * n; dots.count = n * n; boxes.instanceMatrix.needsUpdate = true; boxes.instanceColor.needsUpdate = true; dots.instanceMatrix.needsUpdate = true;
  }
  build();
  return sim({ st, P, set(k) { if (k === 'n') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt; if (T > 1.1) { T = 0; const n = Math.round(P.n); P.n = n >= 40 ? 2 : n < 10 ? n + 1 : n + 5; } } const k = [P.n, P.rule, P.fn].map(Math.round).join(); if (k !== key) { key = k; build(); } },
    action(a) { if (a === 'coarse') { P.auto = 0; P.n = 3; } if (a === 'fine') { P.auto = 0; P.n = 40; } if (a === 'left') P.rule = 0; if (a === 'mid') P.rule = 1; if (a === 'rand') P.rule = 3; if (a === 'next') P.fn = (Math.round(P.fn) + 1) % FN.length; if (a === 'grow') P.auto = 1; },
    readouts: () => { const n = Math.round(P.n); return [['f(x, y)', FN[Math.round(P.fn)].n], ['Grid', n + ' × ' + n + ' = ' + n * n + ' boxes'], ['Sample point', ['lower corner', 'midpoint', 'upper corner', 'random (Monte Carlo-ish)'][Math.round(P.rule)]], ['Riemann sum', fmt(sum, 4)], ['True volume', fmt(exact, 4)], ['Error', fmt(Math.abs(sum - exact) / exact * 100, 3) + '%']]; } });
}
