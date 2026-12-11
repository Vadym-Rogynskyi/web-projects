// Solar Panel — how much energy a panel collects depends on the angle between it and the Sun. The Sun's path is
// computed for your latitude and day of year; a fixed panel, a single-axis tracker and a dual-axis tracker are
// compared over the whole day (clear-sky irradiance model, 20% efficient panels).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline } from '../kit/chart.js';
const rad = Math.PI / 180;
export async function create(canvas, { params, mode }) {
  const P = { lat: 35.7, day: 172, tilt: 30, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x7ab0e0, sky: [[0, '#2a5aa0'], [0.6, '#8ac0f0'], [1, '#f0e0c0']], cam: { radius: 26, posterRadius: 22, phi: 1.15, theta: 0.9, target: [2, 2, 0], auto: 0.006 }, hemi: [0xffffff, 0x4a6a3a, 1.1], sun: [0xffffff, 0.4, 10, 30, 10], fog: [0xbcd8f0, 60, 160] });
  const { scene } = st; const gr = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: 0x7a9a5a })); gr.rotation.x = -Math.PI / 2; scene.add(gr);
  const sunL = new THREE.DirectionalLight(0xfff2d0, 2.2); scene.add(sunL); const sun = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe14a })); scene.add(sun);
  const arc = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xffe14a, dashSize: 0.4, gapSize: 0.3 })); scene.add(arc);
  const pc = document.createElement('canvas'); pc.width = 128; pc.height = 192; const g = pc.getContext('2d'); g.fillStyle = '#10205a'; g.fillRect(0, 0, 128, 192); g.strokeStyle = '#8aa0d0'; g.lineWidth = 2; for (let x = 0; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 192); g.stroke(); } for (let y = 0; y <= 192; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } const tex = new THREE.CanvasTexture(pc);
  const mk = (x, lbl) => { const grp = new THREE.Group(); grp.position.set(x, 0, 0); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 10).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x888 })); grp.add(post); const piv = new THREE.Group(); piv.position.y = 1.6; grp.add(piv); const pan = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 3.6), [0, 0, new THREE.MeshStandardMaterial({ map: tex, metalness: 0.4, roughness: 0.3 }), 0, 0, 0].map((m) => m || new THREE.MeshStandardMaterial({ color: 0xc0c4cc }))); piv.add(pan); scene.add(grp); return { piv, e: 0 }; };
  const pans = [mk(-5, 'Fixed'), mk(0, '1-axis'), mk(5, '2-axis')];
  const ax = axes({ x: [4, 20, 'Hour'], y: [0, 1.1, 'Power (kW/m² × η)'], size: [10, 5, 0], ticksY: 2 }); ax.group.position.set(-5, 5.5, -6); scene.add(ax.group); const cvs = [0xff8a3a, 0x3ad0ff, 0x5affb0].map((c) => { const l = polyline(200, c); ax.group.add(l); return l; });
  function sunPos(h) { const d = -23.44 * Math.cos(2 * Math.PI * (P.day + 10) / 365) * rad, f = P.lat * rad, H = (h - 12) * 15 * rad; const e = -Math.cos(d) * Math.sin(H), n = Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(H), u = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H); return new THREE.Vector3(e, u, -n).normalize(); }
  const irr = (s) => s.y <= 0 ? 0 : 1.1 * Math.pow(0.7, Math.pow(1 / Math.max(0.05, s.y), 0.678));
  const normals = (s) => { const t = P.tilt * rad, south = P.lat >= 0 ? -1 : 1; const fixed = new THREE.Vector3(0, Math.cos(t), P.lat >= 0 ? Math.sin(t) : -Math.sin(t)).normalize(); const ew = new THREE.Vector3(s.x, s.y, 0); const one = ew.lengthSq() < 1e-6 ? new THREE.Vector3(0, 1, 0) : ew.normalize(); return [fixed, one, s.clone()]; };
  let hour = 6, en = [0, 0, 0];
  function curves() { const pts = [[], [], []]; en = [0, 0, 0]; for (let i = 0; i <= 160; i++) { const h = 4 + i / 160 * 16; const s = sunPos(h); const I = irr(s); normals(s).forEach((n, k) => { const p = I * Math.max(0, n.dot(s)) * 0.2 * 5; pts[k].push(ax.map(h, Math.min(1.1, p), 0.02 * k)); en[k] += p / 5 * 0.1; }); } cvs.forEach((c, k) => c.setPoints(pts[k])); const ap = []; for (let h = 0; h <= 24; h += 0.25) { const s = sunPos(h); if (s.y > -0.05) ap.push(s.clone().multiplyScalar(18)); } arc.geometry.dispose(); arc.geometry = new THREE.BufferGeometry().setFromPoints(ap); arc.computeLineDistances(); }
  curves(); if (mode === 'poster') hour = 10;
  function draw() { const s = sunPos(hour); sun.position.copy(s).multiplyScalar(18); sunL.position.copy(sun.position); sunL.intensity = s.y > 0 ? 2.2 : 0; normals(s).forEach((n, k) => pans[k].piv.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.y < 0.05 && k > 0 ? new THREE.Vector3(0, 1, 0) : n)); }
  draw();
  return sim({ st, P, set() { curves(); draw(); },
    step(dt) { if (mode !== 'poster') { hour += dt * P.speed; if (hour > 20) hour = 4; } draw(); },
    action(a) { if (a === 'summer') P.day = 172; if (a === 'winter') P.day = 355; if (a === 'equator') P.lat = 0; if (a === 'north') P.lat = 60; if (a === 'hickory') P.lat = 35.7; curves(); },
    readouts: () => { const s = sunPos(hour); return [['Time (solar)', Math.floor(hour) + ':' + String(Math.floor(hour % 1 * 60)).padStart(2, '0')], ['Sun elevation', fmt(Math.max(0, Math.asin(s.y) / rad), 1) + '°'], ['Daily energy per m² (fixed)', fmt(en[0], 2) + ' kWh'], ['Single-axis tracker', fmt(en[1], 2) + ' kWh (+' + fmt((en[1] / Math.max(1e-9, en[0]) - 1) * 100, 0) + '%)'], ['Dual-axis tracker', fmt(en[2], 2) + ' kWh (+' + fmt((en[2] / Math.max(1e-9, en[0]) - 1) * 100, 0) + '%)']]; } });
}
