// Double Pendulum — a pendulum hanging from a pendulum. Its equations are simple, yet two copies started
// a millionth of a radian apart soon do completely different things: deterministic chaos.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { angle: 120, copies: 3, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0b12, cam: { radius: 12, posterRadius: 10, phi: 1.5, theta: 0, target: [0, 1.3, 0], auto: 0.0 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.6, 3, 5, 6], fog: [0x0b0b12, 12, 26] });
  const { scene } = st; const g = 9.81, L1 = 1.5, L2 = 1.5, m1 = 1, m2 = 1;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 12), new THREE.MeshStandardMaterial({ color: 0x8a8f9a, metalness: 0.8 })); post.position.y = 2.0; scene.add(post);
  const COLS = [0xff5c8a, 0x5fd0ff, 0xffd166, 0x9fe870, 0xc792ff];
  let pends = [];
  function make() {
    pends.forEach((p) => p.g.forEach((o) => scene.remove(o))); pends = [];
    for (let k = 0; k < Math.round(P.copies); k++) {
      const col = COLS[k % COLS.length], mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.95 });
      const rod1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, L1, 8), mat), rod2 = rod1.clone(); rod2.geometry = new THREE.CylinderGeometry(0.03, 0.03, L2, 8);
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), mat), b2 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), mat);
      const TR = 700, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3));
      const line = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.8 })); line.frustumCulled = false;
      [rod1, rod2, b1, b2, line].forEach((o) => scene.add(o));
      const a = P.angle * Math.PI / 180;
      pends.push({ s: [a + k * 1e-6, a + k * 1e-6, 0, 0], g: [rod1, rod2, b1, b2, line], trail: [], TR, z: (k - (Math.round(P.copies) - 1) / 2) * 0.12 });
    }
  }
  function deriv([t1, t2, w1, w2]) {
    const d = t1 - t2, den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
    const a1 = (-g * (2 * m1 + m2) * Math.sin(t1) - m2 * g * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * Math.cos(d))) / (L1 * den);
    const a2 = (2 * Math.sin(d) * (w1 * w1 * L1 * (m1 + m2) + g * (m1 + m2) * Math.cos(t1) + w2 * w2 * L2 * m2 * Math.cos(d))) / (L2 * den);
    return [w1, w2, a1, a2];
  }
  function rk4(s, h) { const add = (a, b, k) => a.map((v, i) => v + b[i] * k); const k1 = deriv(s), k2 = deriv(add(s, k1, h / 2)), k3 = deriv(add(s, k2, h / 2)), k4 = deriv(add(s, k3, h)); return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); }
  const O = new THREE.Vector3(0, 1.5, 0), up = new THREE.Vector3(0, 1, 0);
  const place = (rod, a, b) => { rod.position.copy(a).add(b).multiplyScalar(0.5); rod.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); };
  let t = 0;
  function update(dt) {
    const n = Math.ceil(dt * 600); for (const p of pends) for (let k = 0; k < n; k++) p.s = rk4(p.s, dt / n);
    t += dt;
    for (const p of pends) { const [t1, t2] = p.s, a = O.clone(); a.z = p.z; const b = a.clone().add(new THREE.Vector3(Math.sin(t1) * L1, -Math.cos(t1) * L1, 0)), c = b.clone().add(new THREE.Vector3(Math.sin(t2) * L2, -Math.cos(t2) * L2, 0)); const [r1, r2, b1, b2, line] = p.g; place(r1, a, b); place(r2, b, c); b1.position.copy(b); b2.position.copy(c); p.trail.push(c.clone()); if (p.trail.length > p.TR) p.trail.shift(); const arr = line.geometry.attributes.position.array; p.trail.forEach((v, i) => { arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; }); line.geometry.setDrawRange(0, p.trail.length); line.geometry.attributes.position.needsUpdate = true; }
  }
  make(); for (let k = 0; k < (mode === 'poster' ? 600 : 1); k++) update(1 / 60);
  const energy = ([t1, t2, w1, w2]) => 0.5 * m1 * (L1 * w1) ** 2 + 0.5 * m2 * ((L1 * w1) ** 2 + (L2 * w2) ** 2 + 2 * L1 * L2 * w1 * w2 * Math.cos(t1 - t2)) - (m1 + m2) * g * L1 * Math.cos(t1) - m2 * g * L2 * Math.cos(t2);
  return sim({
    st, P,
    set(k) { if (k !== 'speed') { make(); t = 0; } },
    action(a) { if (a === 'release') { make(); t = 0; } if (a === 'calm') { P.angle = 30; make(); t = 0; } if (a === 'wild') { P.angle = 170; make(); t = 0; } },
    step(dt) { if (mode !== 'poster') update(dt * P.speed); },
    readouts: () => { const sep = pends.length > 1 ? Math.abs(pends[0].s[1] - pends[pends.length - 1].s[1]) : 0; return [
      ['Starting angle', fmt(P.angle, 0) + '°'],
      ['Copies (each 0.000001 rad apart)', String(pends.length)],
      ['Time', fmt(t, 1) + ' s'],
      ['Spread between copies', sep < 1e-3 ? sep.toExponential(1) + ' rad' : fmt(sep, 2) + ' rad'],
      ['Energy (conserved)', fmt(energy(pends[0].s), 3) + ' J'],
    ]; },
  });
}
