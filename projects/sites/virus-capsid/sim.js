// Virus Capsid — many viruses build their protein shell as an icosahedron. Caspar and Klug (1962) showed how
// T × 60 identical proteins can do it: 12 pentagons at the corners and 10(T−1) hexagons between. Shown for
// T = h² (h = 1–5); other T numbers like 3 and 7 also occur.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { h: 2, assemble: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x060610, cam: { radius: 18, posterRadius: 13, phi: 1.1, theta: 0.5, auto: 0.06 }, hemi: [0xffffff, 0x202040, 0.9], sun: [0xffffff, 1.4, 6, 10, 8] });
  const { scene } = st; let caps = [], prog = 1; const R = 5;
  function geodesic(f) { const base = new THREE.IcosahedronGeometry(1, 0), pos = base.attributes.position, pts = [];
    const add = (v) => { v.normalize(); if (!pts.some((q) => q.distanceToSquared(v) < 1e-6)) pts.push(v.clone()); };
    for (let t = 0; t < pos.count; t += 3) { const A = new THREE.Vector3().fromBufferAttribute(pos, t), B = new THREE.Vector3().fromBufferAttribute(pos, t + 1), C = new THREE.Vector3().fromBufferAttribute(pos, t + 2); for (let i = 0; i <= f; i++) for (let j = 0; j <= f - i; j++) { const k = f - i - j; add(new THREE.Vector3().addScaledVector(A, i / f).addScaledVector(B, j / f).addScaledVector(C, k / f)); } }
    const verts = []; for (let t = 0; t < pos.count; t++) verts.push(new THREE.Vector3().fromBufferAttribute(pos, t).normalize()); return pts.map((p) => ({ p, penta: verts.some((v) => v.distanceToSquared(p) < 1e-6) })); }
  function build() {
    caps.forEach((c) => scene.remove(c.m)); caps = []; const f = Math.round(P.h), pts = geodesic(f), size = 1.9 / f;
    pts.forEach(({ p, penta }, i) => { const sides = penta ? 5 : 6, g = new THREE.CylinderGeometry(size * 0.55, size * 0.62, size * 0.5, sides); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: penta ? 0xff7a5c : new THREE.Color().setHSL(0.52 + 0.08 * Math.sin(i), 0.6, 0.55), roughness: 0.45 })); m.lookAt(p); m.userData = { p, from: p.clone().multiplyScalar(R * (2.5 + Math.random() * 2)).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(8)), delay: Math.random() * 0.6 }; m.lookAt(p.clone().multiplyScalar(10)); scene.add(m); caps.push({ m }); });
    prog = P.assemble >= 0.5 && mode !== 'poster' ? 0 : 1; place();
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.86, 32, 24), new THREE.MeshStandardMaterial({ color: 0x3a2a5a, roughness: 0.9 })); scene.add(core);
  function place() { caps.forEach(({ m }) => { const u = m.userData, f = Math.max(0, Math.min(1, (prog - u.delay) / 0.4)), e = 1 - Math.pow(1 - f, 3); m.position.copy(u.from).lerp(u.p.clone().multiplyScalar(R), e); }); }
  build();
  const EX = { 1: 'satellite tobacco necrosis virus', 4: 'hepatitis B virus', 9: '(hypothetical)', 16: 'herpes simplex virus', 25: 'adenovirus' };
  return sim({ st, P, set(k) { if (k === 'h') build(); },
    action(a) { if (a === 'again') { prog = 0; } const m = { t1: 1, t4: 2, t16: 4, t25: 5 }[a]; if (m) { P.h = m; build(); } },
    step(dt) { if (prog < 1.1) { prog += dt * 0.35; place(); } },
    readouts: () => { const h = Math.round(P.h), T = h * h; return [['Triangulation number T', String(T)], ['Protein subunits', (60 * T).toLocaleString('en-US')], ['Capsomers', `${10 * T + 2} (12 pentamers + ${10 * (T - 1)} hexamers)`], ['Example', EX[T]], ['Symmetry', 'icosahedral (60 rotations)']]; } });
}
