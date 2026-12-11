// A tokamak confines a 150-million-degree plasma in a doughnut of magnetic field. Coils make a toroidal field; the
// plasma's own current adds a poloidal one, so field lines spiral around the torus. The safety factor q is how many
// times a line goes the long way round per short-way turn. Ions gyrate tightly around the lines and follow them.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { polyline } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { q: 3, temp: 1, n: 1500, coils: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 22, posterRadius: 17, phi: 0.9, theta: 0.5, auto: 0.02 }, hemi: [0xdfe8ff, 0x101828, 0.8], sun: [0xffffff, 1.2, 10, 14, 8] });
  const { scene } = st; const R0 = 6, a = 2.2;
  const vessel = new THREE.Mesh(new THREE.TorusGeometry(R0, a + 0.35, 32, 96, Math.PI * 1.55), new THREE.MeshStandardMaterial({ color: 0x8090a8, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 0.35, depthWrite: false })); vessel.rotation.x = Math.PI / 2; vessel.rotation.z = Math.PI * 0.45; scene.add(vessel);
  const coils = new THREE.Group(); for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(a + 1.1, 0.14, 8, 40), new THREE.MeshStandardMaterial({ color: 0xc87a3a, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.45, depthWrite: false })); const ph = i / 18 * Math.PI * 2; c.position.set(R0 * Math.cos(ph), 0, R0 * Math.sin(ph)); c.rotation.y = -ph; coils.add(c); } scene.add(coils);
  const cs = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 9, 32), new THREE.MeshStandardMaterial({ color: 0x5a6a8a, metalness: 0.6, roughness: 0.4 })); scene.add(cs);
  const lines = []; for (let k = 0; k < 4; k++) { const l = polyline(1200, [0x5ad0ff, 0xc78af2, 0x6aff9a, 0xffd23a][k], { opacity: 0.7 }); scene.add(l); lines.push(l); }
  const MAX = 3000, geo = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const plasma = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); plasma.frustumCulled = false; scene.add(plasma);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(R0, a * 0.55, 24, 96), new THREE.MeshBasicMaterial({ color: 0xff6aff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false })); glow.rotation.x = Math.PI / 2; scene.add(glow);
  const pts = []; for (let i = 0; i < MAX; i++) pts.push({ r: a * Math.sqrt(Math.random()) * 0.9, ph: Math.random() * 6.283, th: Math.random() * 6.283, g: Math.random() * 6.283, s: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random()) });
  const P3 = (r, ph, th) => [(R0 + r * Math.cos(th)) * Math.cos(ph), r * Math.sin(th), (R0 + r * Math.cos(th)) * Math.sin(ph)];
  let key = '';
  function fieldLines() { lines.forEach((l, k) => { const r = a * (0.25 + 0.22 * k), q = P.q * (1 + 0.6 * (r / a) ** 2), arr = []; for (let i = 0; i < 1200; i++) { const ph = i / 1200 * Math.PI * 2 * 3; arr.push(new THREE.Vector3(...P3(r, ph, ph / q + k))); } l.setPoints(arr); }); }
  fieldLines(); const c = new THREE.Color();
  function step(dt) { const n = Math.round(P.n), v = 1.2 * P.temp; for (let i = 0; i < n; i++) { const p = pts[i]; const q = P.q * (1 + 0.6 * (p.r / a) ** 2); p.ph += dt * v * p.s * 0.5; p.th += dt * v * p.s * 0.5 / q; p.g += dt * 25; const gr = 0.07 * P.temp; const b = P3(p.r, p.ph, p.th); pos[i * 3] = b[0] + gr * Math.cos(p.g) * Math.cos(p.ph + 1.57); pos[i * 3 + 1] = b[1] + gr * Math.sin(p.g); pos[i * 3 + 2] = b[2] + gr * Math.cos(p.g) * Math.sin(p.ph + 1.57); c.setHSL(0.83 - 0.25 * (1 - p.r / a) * P.temp / 1.5, 0.9, 0.55 + 0.2 * (1 - p.r / a)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; glow.material.opacity = 0.04 + 0.06 * P.temp; }
  step(mode === 'poster' ? 0.5 : 0.01);
  return sim({ st, P, step(dt) { const k = P.q.toFixed(2); if (k !== key) { key = k; fieldLines(); } coils.visible = P.coils > 0.5; step(mode === 'poster' ? 0 : dt); },
    action(a) { if (a === 'low') P.q = 1.2; if (a === 'safe') P.q = 3; if (a === 'hot') P.temp = 1.8; if (a === 'cold') P.temp = 0.4; if (a === 'coils') P.coils = P.coils > 0.5 ? 0 : 1; },
    readouts: () => [['Safety factor q (edge)', fmt(P.q * 1.6, 2)], ['Stability', P.q * 1.6 < 2 ? 'kink-unstable (q < 2)' : 'stable range'], ['Plasma temperature', fmt(150 * P.temp, 0) + ' million °C'], ['Major / minor radius', 'R = 6.2 m, a = 2.0 m (ITER)'], ['Fuel', 'deuterium + tritium → helium + neutron (17.6 MeV)'], ['Particles shown', String(Math.round(P.n))]] });
}
