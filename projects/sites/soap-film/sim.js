// Soap Film — a film stretched between two rings forms a catenoid, the minimal surface r(z) = a·cosh(z/a).
// Pull the rings apart past about 1.325 ring radii and no catenoid exists: the film snaps into two flat discs.
// Colours come from thin-film interference; the film drains and thins at the top over time.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { gap: 1.0, drain: 1, ...params };
  const R = 2; // ring radius
  const st = stage(canvas, mode, { clear: 0x0d0f16, sky: [[0, '#1a2034'], [1, '#07080d']], cam: { radius: 9, posterRadius: 7.5, phi: 1.35, theta: 0.6, auto: 0.05 }, hemi: [0xffffff, 0x303040, 0.7], sun: [0xffffff, 1.2, 5, 8, 6], fog: [0x0d0f16, 18, 40] });
  const { scene } = st;
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d6, metalness: 0.9, roughness: 0.25 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 12, 96), ringMat), r2 = r1.clone(); r1.rotation.x = r2.rotation.x = Math.PI / 2; scene.add(r1, r2);
  const NU = 96, NV = 48;
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array((NU + 1) * (NV + 1) * 3), col = new Float32Array((NU + 1) * (NV + 1) * 3), idx = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const film = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.05, metalness: 0.1, clearcoat: 1, depthWrite: false }));
  film.frustumCulled = false; scene.add(film);
  const discMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, roughness: 0.05 });
  const d1 = new THREE.Mesh(new THREE.CircleGeometry(R, 64), discMat), d2 = d1.clone(); d1.rotation.x = d2.rotation.x = -Math.PI / 2; scene.add(d1, d2);
  // Thin-film colour for thickness t (nm): sum of three wavelengths' reflectance, n = 1.33.
  const tf = (t) => { const L = [650, 532, 450].map((lam) => { const ph = 4 * Math.PI * 1.33 * t / lam + Math.PI; return 0.5 - 0.5 * Math.cos(ph); }); return L; };
  const HMAX = 0.6627 * R; // largest half-gap with a catenoid (h/R ≈ 0.6627)
  let a = R, broken = false, age = 0, burstT = 0;
  function solveA(h) { // stable (larger) root of R = a cosh(h/a)
    if (h < 1e-4) return R; let lo = h / 1.1997, hi = R; // a at the fold: h/a = 1.1997
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; (m * Math.cosh(h / m) > R) ? (hi = m) : (lo = m); }
    return (lo + hi) / 2;
  }
  function build() {
    const h = P.gap * R / 2; r1.position.y = h; r2.position.y = -h; d1.position.y = h; d2.position.y = -h;
    if (!broken && h > HMAX) { broken = true; burstT = 0; }
    film.visible = !broken; d1.visible = d2.visible = broken;
    if (broken) return;
    a = solveA(h);
    for (let j = 0; j <= NV; j++) {
      const z = -h + 2 * h * j / NV, r = a * Math.cosh(z / a), up = j / NV;
      const thick = Math.max(20, (900 - age * 40 * P.drain) * (0.35 + 0.65 * (1 - up)) + 120 * Math.sin(z * 3 + age * 0.7));
      const [cr, cg, cb] = tf(thick);
      for (let i = 0; i <= NU; i++) {
        const th = i / NU * Math.PI * 2, k = (j * (NU + 1) + i) * 3, sw = 25 * Math.sin(th * 3 + age + j * 0.2);
        pos[k] = r * Math.cos(th); pos[k + 1] = z; pos[k + 2] = r * Math.sin(th);
        const [sr, sg, sb] = tf(thick + sw); col[k] = 0.2 + 0.9 * (cr + sr) / 2; col[k + 1] = 0.2 + 0.9 * (cg + sg) / 2; col[k + 2] = 0.2 + 0.9 * (cb + sb) / 2;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  if (mode === 'poster') { P.gap = 1.15; age = 6; }
  build();
  const area = () => { if (broken) return 2 * Math.PI * R * R; const h = P.gap * R / 2; return Math.PI * a * a * (Math.sinh(2 * h / a) + 2 * h / a); };
  return sim({
    st, P,
    set(k) { if (k === 'gap' && P.gap * R / 2 <= HMAX && broken && P.gap < 1.2) { broken = false; age = 0; } build(); },
    action(x) { if (x === 'redip') { broken = false; age = 0; P.gap = Math.min(P.gap, 1.2); build(); } if (x === 'edge') { broken = false; age = 0; P.gap = 1.32; build(); } if (x === 'snap') { P.gap = 1.45; build(); } },
    step(dt) { if (mode === 'poster') return; age += dt; burstT += dt; build(); },
    readouts: () => [
      ['Ring gap / ring radius', fmt(P.gap, 3)],
      ['Limit for a catenoid', '≈ 1.325'],
      ['Shape', broken ? 'Burst → two flat discs' : 'Catenoid (minimal surface)'],
      ['Waist radius / ring radius', broken ? '—' : fmt(a / R, 3)],
      ['Film area', fmt(area(), 2) + ' units²'],
    ],
  });
}
