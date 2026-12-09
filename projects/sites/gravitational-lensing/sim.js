// Gravitational Lensing — a massive galaxy bends light from things behind it. For a point-like lens each
// background source at angle β makes two images at θ = (β ± √(β² + 4θE²))/2. Perfectly aligned, the image is
// an Einstein ring. Background galaxies are drawn where we would see them.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { mass: 1, speed: 1, lens: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x010106, cam: { radius: 26, posterRadius: 20, phi: 1.5707, theta: 0, auto: 0, min: 10, max: 60 }, hemi: false, sun: false });
  const { scene } = st; const NB = 900, NS = 1;
  const glow = glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const lensG = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,220,160,1)', 'rgba(255,160,80,0)'), blending: THREE.AdditiveBlending })); lensG.scale.setScalar(3.5); scene.add(lensG);
  const src = []; for (let i = 0; i < NB; i++) { const r = Math.sqrt(Math.random()) * 16, a = Math.random() * 6.283; src.push([Math.cos(a) * r, Math.sin(a) * r, 0.3 + Math.random() * 0.7, Math.random()]); }
  const pos = new Float32Array(NB * 2 * 3), col = new Float32Array(NB * 2 * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  // a bright moving source galaxy drawn with many points so arcs show
  const NA = 600, ap = new Float32Array(NA * 2 * 3), ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
  const arc = new THREE.Points(ag, new THREE.PointsMaterial({ size: 0.28, color: 0x8fc8ff, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); arc.frustumCulled = false; scene.add(arc);
  const blob = []; for (let i = 0; i < NA; i++) { const r = Math.sqrt(Math.random()) * 1.0, a = Math.random() * 6.283; blob.push([Math.cos(a) * r * 1.3, Math.sin(a) * r]); }
  let sx = -6, mag = 1; const thE = () => 2.6 * Math.sqrt(P.mass);
  const images = (bx, by) => { const b = Math.hypot(bx, by) || 1e-4, E = thE(), q = Math.sqrt(b * b + 4 * E * E), t1 = (b + q) / 2, t2 = (b - q) / 2; return [[bx / b * t1, by / b * t1, Math.abs(t1 / b * (t1 / q))], [bx / b * t2, by / b * t2, Math.abs(t2 / b * (t2 / q))]]; };
  function draw() {
    const on = P.lens >= 0.5;
    for (let i = 0; i < NB; i++) { const [x, y, br, hue] = src[i]; const im = on ? images(x, y) : [[x, y, 1], [0, 0, 0]]; for (let k = 0; k < 2; k++) { const o = (i * 2 + k) * 3, [ix, iy, m] = im[k], b = Math.min(2, br * m * 0.6); pos[o] = ix; pos[o + 1] = iy; pos[o + 2] = 0; col[o] = b * (0.7 + 0.3 * hue); col[o + 1] = b * 0.8; col[o + 2] = b * (1 - 0.3 * hue); } }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    let msum = 0; for (let i = 0; i < NA; i++) { const bx = sx + blob[i][0], by = 0.25 + blob[i][1]; const im = on ? images(bx, by) : [[bx, by, 1], [999, 999, 0]]; for (let k = 0; k < 2; k++) { const o = (i * 2 + k) * 3; ap[o] = im[k][0]; ap[o + 1] = im[k][1]; ap[o + 2] = 0.1; msum += im[k][2]; } } ag.attributes.position.needsUpdate = true; mag = msum / NA;
    lensG.visible = on;
  }
  if (mode === 'poster') sx = 0.05; draw();
  return sim({ st, P, set() { draw(); },
    action(a) { if (a === 'align') sx = 0.02; if (a === 'off') P.lens = 0; if (a === 'on') P.lens = 1; draw(); },
    step(dt) { if (mode === 'poster') return; sx += dt * 0.6 * P.speed; if (sx > 6) sx = -6; draw(); },
    readouts: () => [['Einstein radius', fmt(thE(), 2) + ' units'], ['Lens mass', fmt(P.mass, 2) + '× (radius ∝ √mass)'], ['Source offset', fmt(Math.abs(sx), 2)], ['Bright source magnified', fmt(mag, 1) + '×'], ['Lensing', P.lens >= 0.5 ? 'on' : 'off: true positions']] });
}
