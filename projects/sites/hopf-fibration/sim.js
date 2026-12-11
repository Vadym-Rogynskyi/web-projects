// The Hopf fibration: the 3-sphere is a bundle of great circles, one for every point of the ordinary 2-sphere.
// Each fiber over p = (x,y,z) is (a·e^{iψ}, b·e^{iψ}) with a = √((1+z)/2), b = (x+iy)/√(2(1+z)). Projected
// stereographically into 3D the circles become linked rings filling space; every pair links exactly once.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { stereo, edgeSet, nodeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { rings: 3, per: 16, tilt: 0.6, speed: 0.25, ...params };
  const st = stage(canvas, mode, { clear: 0x05050b, starsN: 500, starsR: 200, cam: { radius: 26, posterRadius: 20, phi: 1.05, theta: 0.5, auto: 0.025 }, hemi: [0xffffff, 0x221133, 1.2], sun: [0xffffff, 1.4, 10, 15, 8] });
  const SEG = 96, MAX = 5 * 30 * SEG; const es = edgeSet(MAX, 0.045, new THREE.MeshStandardMaterial({ roughness: 0.35, emissiveIntensity: 0.2 })); st.scene.add(es.mesh);
  const mini = new THREE.Group(); st.scene.add(st.cam); st.cam.add(mini); mini.position.set(-2.3, -1.15, -7);
  mini.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 20), new THREE.MeshStandardMaterial({ color: 0x222838, transparent: true, opacity: 0.6, roughness: 0.6 })));
  const dots = nodeSet(6 * 30, 0.05, new THREE.MeshBasicMaterial()); mini.add(dots.mesh);
  let T = mode === 'poster' ? 1.1 : 0; const c = new THREE.Color();
  function basePts() { const out = [], R = Math.round(P.rings), N = Math.round(P.per); for (let r = 0; r < R; r++) { const lat = R === 1 ? 0 : -0.5 * P.tilt + 1.5 * P.tilt * r / (R - 1); for (let k = 0; k < N; k++) { const lon = k / N * Math.PI * 2 + T * (r % 2 ? -1 : 1) * 0.6; let x = Math.cos(lat) * Math.cos(lon), y = Math.cos(lat) * Math.sin(lon), z = Math.sin(lat); out.push({ p: [x, y, z], h: (r / Math.max(1, R) + k / N * 0.18) % 1 }); } } return out; }
  function draw() {
    const B = basePts(); let e = 0;
    B.forEach(({ p: [x, y, z], h }, bi) => {
      const zz = Math.max(z, -0.985), a = Math.sqrt((1 + zz) / 2), d = Math.sqrt(2 * (1 + zz)); c.setHSL(h, 0.8, 0.58); const hex = c.getHex(); let prev = null;
      for (let s = 0; s <= SEG; s++) { const ps = s / SEG * Math.PI * 2, C = Math.cos(ps), S = Math.sin(ps); const q = [a * C, a * S, (x * C - y * S) / d, (x * S + y * C) / d]; let pt = stereo(q, 2.2); const L = Math.hypot(...pt); if (L > 60) pt = pt.map((v) => v * 60 / L); if (prev) es.set(e++, prev, pt, hex); prev = pt; }
      dots.set(bi, [x * 0.78, z * 0.78, -y * 0.78], 1, hex);
    });
    es.done(e); dots.done(B.length);
  }
  draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; draw(); },
    action(a) { if (a === 'one') { P.rings = 1; P.tilt = 0; } if (a === 'three') { P.rings = 3; P.tilt = 0.6; } if (a === 'many') { P.rings = 5; P.per = 24; P.tilt = 1.1; } if (a === 'pause') P.speed = P.speed ? 0 : 0.25; },
    readouts: () => [['Fibers drawn', String(Math.round(P.rings) * Math.round(P.per))], ['Each fiber', 'a great circle of S³'], ['Linking', 'every two fibers link once'], ['Base points', Math.round(P.rings) + ' latitude ring' + (Math.round(P.rings) > 1 ? 's' : '') + ' on S²'], ['Map', 'S³ → S², fiber S¹ (Hopf, 1931)']] });
}
