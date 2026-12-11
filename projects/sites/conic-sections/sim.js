// Conic sections: slice a double cone with a plane. Tilt the plane and the cut changes from circle to ellipse to
// parabola to hyperbola. Eccentricity e = cos β / cos α, where α is the cone's half-angle and β the angle between
// the plane and the cone's axis (e < 1 ellipse, = 1 parabola, > 1 hyperbola).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { tilt: 30, offset: 1.5, half: 30, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08080d, cam: { radius: 24, posterRadius: 19, phi: 1.2, theta: 0.9, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.3, 10, 14, 8] });
  const { scene } = st; const H = 6;
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x5a8aff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
  const up = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 64, 1, true), coneMat), dn = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 64, 1, true), coneMat); up.rotation.x = Math.PI; scene.add(up, dn);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshStandardMaterial({ color: 0xffd23a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); scene.add(plane);
  const cut = edgeSet(800, 0.08, new THREE.MeshStandardMaterial({ color: 0xff5a7a, emissive: 0x551122 })); scene.add(cut.mesh);
  let T = 0, e = 0, kind = '';
  function draw() {
    const a = P.half * Math.PI / 180, ta = Math.tan(a); up.scale.set(H * ta, H, H * ta); up.position.y = H / 2; dn.scale.set(H * ta, H, H * ta); dn.position.y = -H / 2;
    const tb = P.tilt * Math.PI / 180; const n = [Math.sin(tb), Math.cos(tb), 0]; const d = P.offset; // plane n·p = d; tilt 0 = horizontal (circle)
    plane.position.set(n[0] * d, n[1] * d, 0); plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n));
    const beta = Math.PI / 2 - tb; e = Math.cos(beta) / Math.cos(a); kind = Math.abs(d) < 1e-3 ? 'degenerate (through the apex)' : tb < 1e-3 ? 'circle' : e < 0.999 ? 'ellipse' : e < 1.001 ? 'parabola' : 'hyperbola';
    let k = 0; const N = 360; let prev = null;
    for (let i = 0; i <= N; i++) { const th = i / N * Math.PI * 2; const dir = [ta * Math.cos(th), 1, ta * Math.sin(th)]; const den = n[0] * dir[0] + n[1] * dir[1]; let p = null; if (Math.abs(den) > 1e-6) { const s = d / den; if (Math.abs(s) <= H) p = [dir[0] * s, dir[1] * s, dir[2] * s]; } if (p && prev && Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) < 2) cut.set(k++, prev, p); prev = p; }
    cut.done(k);
  }
  draw();
  return sim({ st, P, set(k) { if (k === 'tilt') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt * 0.25; P.tilt = 45 + 44 * Math.sin(T); } draw(); },
    action(a) { if (a === 'circle') { P.auto = 0; P.tilt = 0; } if (a === 'ellipse') { P.auto = 0; P.tilt = 35; } if (a === 'parabola') { P.auto = 0; P.tilt = 90 - P.half; } if (a === 'hyperbola') { P.auto = 0; P.tilt = 85; } if (a === 'sweep') P.auto = 1; },
    readouts: () => [['Cut', kind], ['Eccentricity e', fmt(e, 3)], ['Plane tilt', fmt(P.tilt, 1) + '° from horizontal'], ['Cone half-angle α', fmt(P.half, 0) + '°'], ['Parabola when tilt =', fmt(90 - P.half, 0) + '° (plane ∥ cone side)']] });
}
