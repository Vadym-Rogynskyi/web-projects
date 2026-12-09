// Ice Ages — Milankovitch cycles. Slow changes in Earth's orbit (eccentricity ~100,000 & 405,000 yr), axial tilt
// (~41,000 yr) and precession (~23,000 yr) change summer sunlight at 65°N. Ice sheets grow slowly when summers are
// weak and collapse quickly when they are strong. Orbit terms here are idealised sine waves, not the full
// Laskar/Berger solution, and the ice model is a simple two-timescale relaxation.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { speed: 1, tiltAmp: 1, ecc: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05070f, cam: { radius: 31, posterRadius: 26, phi: 1.12, theta: 0.25, target: [0, 3.5, 0], auto: 0.02 }, hemi: [0xffffff, 0x101420, 0.35], sun: false, starsN: 2000, starsR: 120 });
  const { scene } = st;
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffd27a })); scene.add(sun);
  scene.add(new THREE.PointLight(0xfff0d8, 600, 0, 2));
  const orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 257 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0x5a6a8a })); orbit.frustumCulled = false; scene.add(orbit);
  const earth = new THREE.Group(); scene.add(earth);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 32), new THREE.MeshStandardMaterial({ color: 0x2a6aa8, roughness: 0.7 })); earth.add(globe);
  const iceN = new THREE.Mesh(new THREE.SphereGeometry(1.13, 48, 16, 0, Math.PI * 2, 0, 1), new THREE.MeshStandardMaterial({ color: 0xf2f8ff, roughness: 0.4 })); earth.add(iceN);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 6), new THREE.MeshBasicMaterial({ color: 0xff8a5c })); earth.add(axis);
  // Graph panel
  const gc = document.createElement('canvas'); gc.width = 1024; gc.height = 300; const gx = gc.getContext('2d'); const gt = new THREE.CanvasTexture(gc);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(24, 7), new THREE.MeshBasicMaterial({ map: gt, transparent: true, side: THREE.DoubleSide })); panel.position.set(0, 8, -9); scene.add(panel);
  const TAU = Math.PI * 2;
  const ecc = (t) => Math.max(0.002, 0.0187 + P.ecc * (0.012 * Math.cos(TAU * t / 100) + 0.009 * Math.cos(TAU * t / 405 + 1) + 0.004 * Math.cos(TAU * t / 125 + 2))); // t in kyr ago
  const obl = (t) => 23.3 + P.tiltAmp * 1.15 * Math.cos(TAU * t / 41 + 0.4);
  const prec = (t) => TAU * t / 23 + 1.2;
  const insol = (t) => 480 + 9 * (obl(t) - 23.3) + 800 * ecc(t) * Math.sin(prec(t)); // W/m², 65°N mid-June (approx.)
  // Ice volume (0..1) integrated forward from 800 kyr ago
  const T0 = 800, DT = 0.5, ice = new Float32Array(T0 / DT + 1);
  function integrate() { let V = 0.3; for (let k = 0; k <= T0 / DT; k++) { const t = T0 - k * DT, I = insol(t), Veq = Math.min(1, Math.max(0, 0.5 - (I - 480) / 50)), tau = Veq > V ? 30 : 6; V += (Veq - V) * DT / tau; ice[k] = V; } }
  const iceAt = (t) => ice[Math.max(0, Math.min(ice.length - 1, Math.round((T0 - t) / DT)))];
  integrate();
  let tNow = mode === 'poster' ? 20 : 400, yr = 0; // kyr ago
  function graph() {
    gx.clearRect(0, 0, 1024, 300); gx.fillStyle = 'rgba(10,14,26,0.82)'; gx.fillRect(0, 0, 1024, 300);
    gx.font = '22px sans-serif'; gx.fillStyle = '#ffd27a'; gx.fillText('Summer sunlight at 65°N', 20, 32); gx.fillStyle = '#bfe0ff'; gx.fillText('Ice volume (model)', 380, 32); gx.fillStyle = '#8a95b0'; gx.fillText('800,000 years ago  →  today', 700, 32);
    const X = (t) => 20 + (T0 - t) / T0 * 984;
    gx.strokeStyle = '#ffd27a'; gx.lineWidth = 2; gx.beginPath(); for (let t = T0; t >= 0; t -= 1) { const y = 150 - (insol(t) - 480) * 1.8; t === T0 ? gx.moveTo(X(t), y) : gx.lineTo(X(t), y); } gx.stroke();
    gx.strokeStyle = '#bfe0ff'; gx.lineWidth = 3; gx.beginPath(); for (let t = T0; t >= 0; t -= 1) { const y = 290 - iceAt(t) * 110; t === T0 ? gx.moveTo(X(t), y) : gx.lineTo(X(t), y); } gx.stroke();
    gx.strokeStyle = '#ff8a5c'; gx.lineWidth = 2; gx.beginPath(); gx.moveTo(X(tNow), 40); gx.lineTo(X(tNow), 296); gx.stroke(); gt.needsUpdate = true;
  }
  function place(dt) {
    const e = ecc(tNow) * 6, a = 12, b = a * Math.sqrt(1 - e * e), c0 = a * e; // eccentricity exaggerated ×6 for visibility
    const op = orbit.geometry.attributes.position; for (let i = 0; i <= 256; i++) { const E = i / 256 * TAU; op.setXYZ(i, a * Math.cos(E) - c0, 0, b * Math.sin(E)); } op.needsUpdate = true;
    yr += dt * 0.6; const E = yr; earth.position.set(a * Math.cos(E) - c0, 0, b * Math.sin(E));
    const tilt = obl(tNow) * Math.PI / 180, pr = prec(tNow);
    earth.rotation.set(0, 0, 0); earth.rotateOnWorldAxis(new THREE.Vector3(Math.cos(pr), 0, Math.sin(pr)), tilt);
    globe.rotation.y += dt * 2;
    const V = Math.round(iceAt(tNow) * 50) / 50; if (V !== place.V) { place.V = V; iceN.geometry.dispose(); iceN.geometry = new THREE.SphereGeometry(1.13, 48, 16, 0, TAU, 0, 0.25 + V * 0.65); }
  }
  graph(); place(0);
  let acc = 0;
  return sim({
    st, P,
    set() { integrate(); graph(); },
    action(a) { if (a === 'lgm') tNow = 21; if (a === 'today') tNow = 0; if (a === 'mpt') tNow = 800; },
    step(dt) { if (mode === 'poster') { place(0); return; } tNow -= dt * 6 * P.speed; if (tNow < 0) tNow = T0; place(dt); acc += dt; if (acc > 0.1) { acc = 0; graph(); } },
    readouts: () => [
      ['Time', fmt(tNow, 0) + ',000 years ago'],
      ['Eccentricity', fmt(ecc(tNow), 4)],
      ['Axial tilt', fmt(obl(tNow), 2) + '°'],
      ['Summer sunlight, 65°N', fmt(insol(tNow), 0) + ' W/m²'],
      ['Ice volume (model)', fmt(iceAt(tNow) * 100, 0) + '%'],
    ],
  });
}
