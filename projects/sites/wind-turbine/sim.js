// Wind Turbine — power in the wind grows with the cube of wind speed: P = ½ρAv³. No rotor can capture more than
// 16/27 (59.3%) of it, the Betz limit, because the air must keep flowing out behind. Streamlines slow and widen
// through the rotor; the power curve shows cut-in, rated power and cut-out like a real 3 MW turbine.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { wind: 9, diam: 112, a: 0.33, ...params };
  const st = stage(canvas, mode, { clear: 0x9ac8f0, sky: [[0, '#3a7ac8'], [0.55, '#9ac8f0'], [1, '#e8f4ff']], cam: { radius: 62, posterRadius: 54, phi: 1.35, theta: 0.75, target: [6, 14, 0], auto: 0.006 }, hemi: [0xffffff, 0x4a6a3a, 1.2], sun: [0xffffff, 1.6, 20, 40, 20], fog: [0xbfdcf8, 90, 260] });
  const { scene } = st; const H = 18;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x6a9a4a, roughness: 1 })); gr.rotation.x = -Math.PI / 2; scene.add(gr);
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.4 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, H, 24).translate(0, H / 2, 0), white); scene.add(tower);
  const nac = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 2.6), white); nac.position.set(0, H + 0.4, -0.4); scene.add(nac);
  const rotor = new THREE.Group(); rotor.position.set(0, H + 0.4, 0.95); scene.add(rotor); rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14).scale(1, 1, 1.4), white));
  const blades = []; for (let k = 0; k < 3; k++) { const s = new THREE.Shape(); s.moveTo(0, -0.35); s.quadraticCurveTo(1.6, -0.5, 1, 0); s.lineTo(0.12, 0); s.lineTo(0.06, -0.35); const bl = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).rotateZ(Math.PI / 2), white); bl.rotation.z = k * Math.PI * 2 / 3; rotor.add(bl); blades.push(bl); }
  const NP = 600, parts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), NP); parts.frustumCulled = false; scene.add(parts); const pp = []; for (let i = 0; i < NP; i++) pp.push({ r: Math.sqrt(Math.random()) * 1.3, th: Math.random() * 6.283, z: -30 + Math.random() * 60 });
  const ax = axes({ x: [0, 30, 'Wind speed (m/s)'], y: [0, 3.6, 'Power (MW)'], size: [16, 9, 0], ticksY: 4 }); ax.group.position.set(14, 6, -6); ax.group.rotation.y = -0.6; scene.add(ax.group);
  const curve = polyline(200, 0x2a6aff); curve.position.copy(ax.group.position); curve.rotation.copy(ax.group.rotation); scene.add(curve); const betz = polyline(200, 0xff5a3a, { opacity: 0.7 }); betz.position.copy(ax.group.position); betz.rotation.copy(ax.group.rotation); scene.add(betz);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff2a6a })); ax.group.add(dot);
  const rho = 1.225, RATED = 3.0e6, CUTIN = 3, CUTOUT = 25;
  const area = () => Math.PI * (P.diam / 2) ** 2; const cp = () => 4 * P.a * (1 - P.a) ** 2;
  const power = (v) => (v < CUTIN || v > CUTOUT) ? 0 : Math.min(RATED, 0.5 * rho * area() * v ** 3 * cp() * 0.92);
  function curves() { const a = [], b = []; for (let i = 0; i <= 199; i++) { const v = i / 199 * 30; a.push(ax.map(v, power(v) / 1e6, 0)); b.push(ax.map(v, Math.min(3.6, 0.5 * rho * area() * v ** 3 * 16 / 27 / 1e6), 0)); } curve.setPoints(a); betz.setPoints(b); }
  curves(); let ang = 0; const m4 = new THREE.Matrix4();
  return sim({ st, P, set() { curves(); },
    step(dt) { const v = P.wind, run = v >= CUTIN && v <= CUTOUT; const tsr = 7; ang += (run ? tsr * Math.min(v, 12) / (P.diam / 2) * 6 : 0.05) * dt; rotor.rotation.z = -ang; const Lb = P.diam / 2 / 5; blades.forEach((b) => b.scale.set(2.2, Lb, 1)); dot.position.copy(ax.map(v, power(v) / 1e6, 0.1));
      const a = run ? P.a : 0.02; pp.forEach((p, i) => { const zr = p.z / 6; const slow = 1 - a * (1 + Math.tanh(zr * 1.2)); p.z += dt * Math.max(0.6, v * slow) * 1.2; if (p.z > 30) { p.z = -30; p.r = Math.sqrt(Math.random()) * 1.3; } const widen = Math.sqrt(1 / Math.max(0.3, slow)); const R = p.r * Lb * widen * 0.95; m4.makeTranslation(Math.cos(p.th) * R, H + 0.4 + Math.sin(p.th) * R, p.z + 0.95); parts.setMatrixAt(i, m4); }); parts.instanceMatrix.needsUpdate = true; },
    action(a) { if (a === 'calm') P.wind = 2.5; if (a === 'breeze') P.wind = 8; if (a === 'rated') P.wind = 13; if (a === 'storm') P.wind = 27; if (a === 'betz') P.a = 1 / 3; },
    readouts: () => { const v = P.wind, pw = 0.5 * rho * area() * v ** 3; return [['Wind speed', fmt(v, 1) + ' m/s (' + fmt(v * 3.6, 0) + ' km/h)'], ['Power in the wind', fmt(pw / 1e6, 2) + ' MW'], ['Rotor power coefficient Cp', fmt(cp() * 100, 1) + '% (Betz max 59.3%)'], ['Electrical output', fmt(power(v) / 1e6, 2) + ' MW' + (v < CUTIN ? ' (below cut-in)' : v > CUTOUT ? ' (storm shutdown)' : power(v) >= RATED ? ' (rated)' : '')], ['Homes powered (≈ 1.2 kW avg each)', fmt(power(v) / 1200, 0)]]; } });
}
