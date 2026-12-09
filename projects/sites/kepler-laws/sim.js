// Kepler's Laws — planets move on ellipses with the Sun at one focus (1st), sweep equal areas in equal times
// (2nd) and have period² ∝ size³ (3rd). Each coloured wedge is swept in exactly one twelfth of an orbit.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { e: 0.5, a: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05050c, cam: { radius: 26, posterRadius: 21, phi: 0.5, theta: 0, auto: 0.01 }, hemi: [0xffffff, 0x101020, 0.6], sun: false, starsN: 2000, starsR: 140 });
  const { scene } = st; const S = 8;
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,230,160,1)', 'rgba(255,150,50,0)'), blending: THREE.AdditiveBlending })); sunS.scale.setScalar(3.5); scene.add(sunS); scene.add(new THREE.PointLight(0xffffff, 300, 0, 1.5));
  const planet = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshStandardMaterial({ color: 0x5fd0ff, emissive: 0x103040 })); scene.add(planet);
  let objs = [];
  const posAt = (M) => { const e = P.e; let E = M; for (let k = 0; k < 30; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); const a = P.a * S; return [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)]; };
  function build() {
    objs.forEach((o) => { scene.remove(o); o.geometry.dispose(); }); objs = [];
    const pts = []; for (let i = 0; i <= 256; i++) { const [x, y] = posAt(i / 256 * Math.PI * 2); pts.push(new THREE.Vector3(x, 0, -y)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8a95c0 })); scene.add(l); objs.push(l);
    for (let k = 0; k < 12; k++) { const v = [0, 0, 0]; for (let j = 0; j <= 24; j++) { const [x, y] = posAt((k + j / 24) / 12 * Math.PI * 2); v.push(x, 0, -y); } const idx = []; for (let j = 1; j < 25; j++) idx.push(0, j, j + 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); const w = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(k / 12, 0.7, 0.55), transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })); w.position.y = -0.02; scene.add(w); objs.push(w); }
    const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8a95c0 })); f2.position.x = -2 * P.e * P.a * S; scene.add(f2); objs.push(f2);
  }
  build(); let M = 0;
  const T = () => Math.pow(P.a, 1.5); // years
  return sim({ st, P, set(k) { if (k !== 'speed') build(); },
    action(a) { if (a === 'circle') { P.e = 0; build(); } if (a === 'comet') { P.e = 0.85; build(); } if (a === 'earth') { P.e = 0.0167; P.a = 1; build(); } },
    step(dt) { M += dt * 2 * Math.PI / (6 * T()) * P.speed; const [x, y] = posAt(M % (2 * Math.PI)); planet.position.set(x, 0, -y); },
    readouts: () => { const [x, y] = posAt(M % (2 * Math.PI)), r = Math.hypot(x, y) / S, v = 29.78 * Math.sqrt(2 / r - 1 / P.a); return [['Eccentricity', fmt(P.e, 3)], ['Semi-major axis', fmt(P.a, 2) + ' AU'], ['Period (T² = a³)', fmt(T(), 2) + ' years'], ['Distance now', fmt(r, 2) + ' AU'], ['Speed now', fmt(v, 1) + ' km/s']]; } });
}
