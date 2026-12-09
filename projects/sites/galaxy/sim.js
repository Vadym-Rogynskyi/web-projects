// Galaxy — 40,000 stars on nested elliptical orbits, each ellipse turned a little more than the one
// inside it. Where orbits crowd together, spiral arms appear: a density wave, not a fixed structure.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { twist: 1, ecc: 0.35, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x010106, starsN: 1500, starsR: 900, sun: false, hemi: false, cam: { radius: 150, posterRadius: 115, phi: 0.75, theta: 0.3, auto: 0.01, far: 4000 } });
  const { scene } = st;
  const N = mode === 'embed' ? 26000 : 42000, r = rand(3);
  const a = new Float32Array(N), ph = new Float32Array(N), y0 = new Float32Array(N), kind = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const u = r(); a[i] = i < N * 0.18 ? Math.pow(u, 1.6) * 14 : 6 + Math.pow(u, 0.9) * 74; ph[i] = r() * Math.PI * 2; y0[i] = (r() - 0.5) * (a[i] < 14 ? 7 * (1 - a[i] / 16) : 1.6) ; kind[i] = i < N * 0.18 ? 0 : r() < 0.35 ? 1 : r() < 0.1 ? 3 : 2; }
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const PAL = [[1, 0.82, 0.55], [0.6, 0.75, 1], [1, 0.95, 0.85], [1, 0.45, 0.6]]; // bulge, young blue, disk, star-forming pink
  for (let i = 0; i < N; i++) { const c = PAL[kind[i]], b = 0.5 + r() * 0.5; col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.9, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); stars.frustumCulled = false; scene.add(stars);
  const bulge = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,220,160,0.95)', 'rgba(255,170,90,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); bulge.scale.set(46, 46, 1); scene.add(bulge);
  const sunM = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); scene.add(sunM);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 40), new THREE.MeshBasicMaterial({ color: 0xffe14a, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
  let T = 0; // Myr
  const SUN_A = 52; // the Sun's orbit at ~26,000 light years on a 100,000 ly-wide disc (1 unit ≈ 500 ly)
  function place() {
    const tw = P.twist * 0.055, e = P.ecc;
    for (let i = 0; i < N; i++) {
      const A = a[i], omega = 1.2 / Math.pow(A + 3, 1) * 220; // flat-ish rotation curve: angular speed ∝ 1/r
      const th = ph[i] + T * omega * 0.0045, tilt = A * tw; // ellipse orientation grows with radius
      const b = A * (1 - e * Math.min(1, A / 20)), x = A * Math.cos(th), z = b * Math.sin(th);
      pos[i * 3] = x * Math.cos(tilt) - z * Math.sin(tilt); pos[i * 3 + 2] = x * Math.sin(tilt) + z * Math.cos(tilt); pos[i * 3 + 1] = y0[i];
    }
    g.attributes.position.needsUpdate = true;
    const sth = T * (1.2 / (SUN_A + 3) * 220) * 0.0045 + 2.2; sunM.position.set(Math.cos(sth) * SUN_A, 0, Math.sin(sth) * SUN_A); ring.position.copy(sunM.position);
  }
  if (mode === 'poster') T = 300; place();
  return sim({
    st, P,
    set() { place(); },
    step(dt) { if (mode !== 'poster') T += dt * 4 * P.speed; place(); },
    readouts: () => [
      ['Stars drawn', N.toLocaleString('en-US')],
      ['Simulated time', fmt(T, 0) + ' million years'],
      ['Sun (yellow ring)', '~26,000 light years from the centre'],
      ['One galactic year', '~230 million years'],
      ['Arm twist', fmt(P.twist, 2)],
    ],
  });
}
