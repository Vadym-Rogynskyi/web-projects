// Ideal Gas — hundreds of molecules bounce in a cylinder under a piston. Pressure is just the average push of
// molecules hitting the piston. Measured pressure tracks PV = NkT: halve the volume, double the pressure.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { temp: 1, vol: 1, n: 400, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0b12, cam: { radius: 24, posterRadius: 19, phi: 1.25, theta: 0.5, target: [0, 4, 0], auto: 0.03 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 8, 20, 8] });
  const { scene } = st; const B = 4, HMAX = 12, NMAX = 800;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2 * B, HMAX + 1, 2 * B), new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.08, side: THREE.BackSide, depthWrite: false })); glass.position.y = (HMAX + 1) / 2; scene.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0x4a5a7a })); edges.position.copy(glass.position); scene.add(edges);
  const piston = new THREE.Mesh(new THREE.BoxGeometry(2 * B, 0.5, 2 * B), new THREE.MeshStandardMaterial({ color: 0x8a909a, metalness: 0.7, roughness: 0.3 })); scene.add(piston);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 8, 12), piston.material); scene.add(rod);
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.3 }), NMAX); mesh.frustumCulled = false; scene.add(mesh);
  const p = new Float32Array(NMAX * 3), v = new Float32Array(NMAX * 3); const m4 = new THREE.Matrix4(), c = new THREE.Color();
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  let H = HMAX * P.vol, imp = 0, tacc = 0, Pmeas = 0;
  for (let i = 0; i < NMAX; i++) { p[i * 3] = (Math.random() * 2 - 1) * B; p[i * 3 + 1] = Math.random() * H; p[i * 3 + 2] = (Math.random() * 2 - 1) * B; for (let k = 0; k < 3; k++) v[i * 3 + k] = gauss() * Math.sqrt(P.temp) * 3; }
  let Tcur = P.temp;
  function update(dt) {
    const n = Math.round(P.n); H += (HMAX * P.vol - H) * Math.min(1, dt * 3); piston.position.y = H + 0.25; rod.position.y = H + 4.5;
    const s = Math.sqrt(P.temp / Tcur); if (Math.abs(s - 1) > 1e-6) { for (let i = 0; i < NMAX * 3; i++) v[i] *= s; Tcur = P.temp; }
    for (let i = 0; i < n; i++) { const o = i * 3; for (let k = 0; k < 3; k++) p[o + k] += v[o + k] * dt;
      for (const k of [0, 2]) { if (p[o + k] > B) { p[o + k] = 2 * B - p[o + k]; v[o + k] *= -1; } if (p[o + k] < -B) { p[o + k] = -2 * B - p[o + k]; v[o + k] *= -1; } }
      if (p[o + 1] < 0) { p[o + 1] *= -1; v[o + 1] *= -1; } if (p[o + 1] > H) { p[o + 1] = 2 * H - p[o + 1]; if (v[o + 1] > 0) { imp += 2 * v[o + 1]; v[o + 1] *= -1; } }
      const sp = Math.hypot(v[o], v[o + 1], v[o + 2]); m4.makeTranslation(p[o], p[o + 1], p[o + 2]); mesh.setMatrixAt(i, m4); c.setHSL(0.66 - Math.min(0.66, sp / 18 * 0.66), 0.85, 0.6); mesh.setColorAt(i, c); }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    tacc += dt; if (tacc > 1) { Pmeas = Pmeas ? Pmeas * 0.5 + 0.5 * imp / tacc / (4 * B * B) : imp / tacc / (4 * B * B); imp = 0; tacc = 0; }
  }
  for (let i = 0; i < (mode === 'poster' ? 60 : 2); i++) update(1 / 30);
  const theory = () => { const n = Math.round(P.n), V = 4 * B * B * H; return n * P.temp * 9 / V; }; // m=1, <v_y²> = 9T
  return sim({ st, P,
    action(a) { if (a === 'squeeze') P.vol = 0.4; if (a === 'expand') P.vol = 1; if (a === 'heat') P.temp = Math.min(3, P.temp * 2); },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Molecules', String(Math.round(P.n))], ['Temperature', fmt(P.temp * 300, 0) + ' K (model)'], ['Volume', fmt(P.vol * 100, 0) + '%'], ['Pressure measured', fmt(Pmeas, 2) + ' (model units)'], ['Pressure from PV = NkT', fmt(theory(), 2)]] });
}
