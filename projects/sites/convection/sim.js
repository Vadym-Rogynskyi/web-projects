// Convection — Rayleigh–Bénard. A fluid layer heated from below stays still until the Rayleigh number Ra passes
// 1,708; then it breaks into rolling cells about 2 layer-depths wide (critical wavenumber 3.117). Just above
// onset the roll strength grows like √(Ra/1708 − 1). This shows that onset solution, not a full fluid solver.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { ra: 4000, show: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0c0a10, cam: { radius: 26, posterRadius: 20, phi: 1.42, theta: 0.2, auto: 0.02 }, hemi: [0xffffff, 0x202030, 0.8], sun: [0xffffff, 0.8, 5, 10, 8], fog: [0x0c0a10, 30, 60] });
  const { scene } = st; const D = 4, KC = 3.117 / D, Lx = 6 * Math.PI / KC / 1, Lz = 8; // three roll pairs
  const hot = new THREE.Mesh(new THREE.BoxGeometry(Lx + 0.6, 0.3, Lz + 0.6), new THREE.MeshStandardMaterial({ color: 0x8a2a10, emissive: 0x401008 })); hot.position.y = -D / 2 - 0.15; scene.add(hot);
  const cold = new THREE.Mesh(new THREE.BoxGeometry(Lx + 0.6, 0.3, Lz + 0.6), new THREE.MeshStandardMaterial({ color: 0x1a3a7a, transparent: true, opacity: 0.35 })); cold.position.y = D / 2 + 0.15; scene.add(cold);
  scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(Lx, D, Lz)), new THREE.LineBasicMaterial({ color: 0x5a5a7a })));
  const N = mode === 'embed' ? 3000 : 5000, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * Lx; pp[i * 3 + 1] = (Math.random() - 0.5) * D; pp[i * 3 + 2] = (Math.random() - 0.5) * Lz; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.3, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  const c = new THREE.Color(), cH = new THREE.Color(0xff6a2a), cC = new THREE.Color(0x4a9aff);
  const amp = () => P.ra <= 1708 ? 0 : Math.sqrt(P.ra / 1708 - 1);
  function update(dt) {
    const A = amp() * 1.6, kz = Math.PI / D;
    for (let i = 0; i < N; i++) {
      const o = i * 3, x = pp[o], y = pp[o + 1] + D / 2; // y in [0, D]
      // Stream function ψ = A sin(kx) sin(πy/D): u = ∂ψ/∂y, v = −∂ψ/∂x
      const u = A * Math.sin(KC * x) * kz * Math.cos(kz * y) * 3, v = -A * KC * Math.cos(KC * x) * Math.sin(kz * y) * 3;
      pp[o] += u * dt + (Math.random() - 0.5) * 0.02; pp[o + 1] += v * dt + (Math.random() - 0.5) * 0.02;
      if (pp[o] > Lx / 2) pp[o] -= Lx; if (pp[o] < -Lx / 2) pp[o] += Lx;
      pp[o + 1] = Math.max(-D / 2 + 0.02, Math.min(D / 2 - 0.02, pp[o + 1]));
      const yy = pp[o + 1] + D / 2, wgt = 0.65 * Math.min(1, amp() * 1.5), T = (1 - yy / D) * (1 - wgt) + wgt * (0.5 - 0.9 * Math.cos(KC * pp[o]) * Math.sin(kz * yy)); // conduction + roll perturbation
      c.copy(cC).lerp(cH, Math.max(0, Math.min(1, T))); pc[o] = c.r; pc[o + 1] = c.g; pc[o + 2] = c.b;
    }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
  }
  for (let k = 0; k < (mode === 'poster' ? 120 : 10); k++) update(1 / 30);
  const nu = () => P.ra <= 1708 ? 1 : 1 + 1.43 * (P.ra / 1708 - 1); // weakly nonlinear Nusselt slope near onset
  return sim({
    st, P,
    action(a) { if (a === 'below') P.ra = 1500; if (a === 'onset') P.ra = 1900; if (a === 'strong') P.ra = 8000; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [
      ['Rayleigh number', fmt(P.ra, 0)],
      ['Critical value', '1,708'],
      ['State', P.ra <= 1708 ? 'Conduction (still fluid)' : 'Convection rolls'],
      ['Roll width', '≈ ' + fmt(Math.PI / 3.117, 2) + ' × layer depth'],
      ['Heat transport (Nusselt, near onset)', fmt(nu(), 2)],
    ],
  });
}
