// Hubble Expansion — space itself stretches, so every galaxy sees every other moving away, faster the farther
// it is: v = H₀·d. Pick any galaxy as home and the picture looks the same (no centre). H₀ ≈ 70 km/s per megaparsec.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { h0: 70, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x020208, cam: { radius: 30, posterRadius: 24, phi: 1.1, theta: 0.5, auto: 0.04 }, hemi: false, sun: false });
  const { scene } = st; const G = 7, SP = 4, N = G * G * G;
  const base = [], pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) for (let k = 0; k < G; k++) base.push([(i - 3) * SP + (Math.random() - 0.5) * 1.6, (j - 3) * SP + (Math.random() - 0.5) * 1.6, (k - 3) * SP + (Math.random() - 0.5) * 1.6]);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const gal = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.3, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gal.frustumCulled = false; scene.add(gal);
  const homeM = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0x7fffb0 })); scene.add(homeM);
  const arrows = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)), new THREE.LineBasicMaterial({ color: 0xff7a5c, transparent: true, opacity: 0.55 })); arrows.frustumCulled = false; scene.add(arrows);
  let a = 1, home = Math.floor(N / 2), t = 0; const c = new THREE.Color();
  function draw() {
    const h = base[home], ap = arrows.geometry.attributes.position, rate = P.h0 / 70 * 0.06 * P.speed;
    for (let i = 0; i < N; i++) { const x = (base[i][0] - h[0]) * a, y = (base[i][1] - h[1]) * a, z = (base[i][2] - h[2]) * a; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; const d = Math.hypot(x, y, z); c.setHSL(0.6 - Math.min(0.6, d / 40 * 0.6), 0.8, 0.65); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; const s = 3 * rate / 0.06; ap.setXYZ(i * 2, x, y, z); ap.setXYZ(i * 2 + 1, x * (1 + 0.12 * s), y * (1 + 0.12 * s), z * (1 + 0.12 * s)); }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; ap.needsUpdate = true;
  }
  draw();
  return sim({ st, P,
    action(x) { if (x === 'home') home = Math.floor(Math.random() * N); if (x === 'reset') a = 1; draw(); },
    step(dt) { if (mode === 'poster') return; t += dt; a *= 1 + dt * 0.06 * P.h0 / 70 * P.speed; if (a > 2.2) a = 1; draw(); },
    readouts: () => [['Hubble constant', fmt(P.h0, 0) + ' km/s per Mpc'], ['Scale factor (shown)', fmt(a, 2) + '×'], ['A galaxy 100 Mpc away recedes at', fmt(P.h0 * 100, 0) + ' km/s'], ['Hubble time 1/H₀', fmt(977.8 / P.h0, 1) + ' billion years'], ['Home galaxy', '#' + home + ' (green ring)']] });
}
