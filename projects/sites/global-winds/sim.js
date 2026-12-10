// Global Winds — sunlight heats the tropics most, air rises at the equator and sinks near 30°, making the Hadley
// cells; Ferrel and polar cells sit above them. Earth's spin turns the returning surface winds sideways (Coriolis),
// giving the trade winds, the westerlies and the polar easterlies. Thousands of tracers ride this idealized flow.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
import { mapTexture, ll } from '../kit/geo.js';
export async function create(canvas, { params, mode }) {
  const P = { season: 0, speed: 1, cells: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x02040a, starsN: 1500, starsR: 400, cam: { radius: 4.4, posterRadius: 3.7, phi: 1.35, theta: 0.8, auto: 0.02, min: 1.8 }, hemi: [0xffffff, 0x203050, 1.2], sun: [0xffffff, 1, 5, 3, 5] });
  const { scene } = st; scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshStandardMaterial({ map: mapTexture({ ocean: '#0a2a4a', land: '#4a6a3a' }), roughness: 1 })));
  const N = 3000, tr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), N); tr.frustumCulled = false; scene.add(tr);
  const ps = []; for (let i = 0; i < N; i++) ps.push({ lo: Math.random() * 360 - 180, la: Math.asin(Math.random() * 2 - 1) * 180 / Math.PI, age: Math.random() * 6 });
  const itcz = () => P.season * 8;
  function wind(la) { const s = la - itcz() * Math.cos(la * Math.PI / 180), a = Math.abs(s), sg = Math.sign(s) || 1; let u, v; // u east (deg/s), v north
    if (a < 30) { const k = Math.sin(a / 30 * Math.PI); u = -1.0 * k - 0.15; v = -sg * 0.45 * k; } else if (a < 60) { const k = Math.sin((a - 30) / 30 * Math.PI); u = 1.4 * k + 0.1; v = sg * 0.35 * k; } else { const k = Math.sin((a - 60) / 30 * Math.PI); u = -0.6 * k; v = -sg * 0.3 * k; } return [u, v]; }
  const cellG = new THREE.Group(); scene.add(cellG);
  function cells() { cellG.clear(); const bands = [[0, 30, 0xff7a5a, 'Hadley'], [30, 60, 0x7affb0, 'Ferrel'], [60, 90, 0x7ab0ff, 'Polar']]; [1, -1].forEach((h) => bands.forEach(([a, b, c, n]) => { for (const lon of [-150, -30, 90]) { const pts = []; for (let k = 0; k <= 40; k++) { const th = k / 40 * Math.PI * 2; const la = itcz() + h * ((a + b) / 2 + (b - a) / 2 * 0.8 * Math.cos(th)) - (h < 0 ? 0 : 0); const r = 1.08 + 0.06 * Math.sin(th) * (n === 'Ferrel' ? -h : h); pts.push(ll(lon, Math.max(-89, Math.min(89, la)), r)); }
      cellG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.7 }))); }
      if (h > 0) { const lb = label(n + ' cell', { size: 0.07, color: '#' + c.toString(16).padStart(6, '0') }); lb.position.copy(ll(-30, itcz() + (a + b) / 2, 1.24)); cellG.add(lb); } }));
    [['Trade winds', 15], ['Westerlies', 45], ['Polar easterlies', 72]].forEach(([n, la]) => { const lb = label(n, { size: 0.065, color: '#ffffff', bg: 'rgba(0,0,0,0.45)' }); lb.position.copy(ll(150, la, 1.12)); cellG.add(lb); }); cellG.visible = P.cells > 0.5; }
  cells(); const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function step(dt) { ps.forEach((p, i) => { const [u, v] = wind(p.la); p.lo += u * dt * 12 * P.speed / Math.max(0.2, Math.cos(p.la * Math.PI / 180)); p.la += v * dt * 12 * P.speed; if (p.lo > 180) p.lo -= 360; if (p.lo < -180) p.lo += 360; p.age += dt; if (p.la > 89 || p.la < -89 || p.age > 8) { p.lo = Math.random() * 360 - 180; p.la = Math.asin(Math.random() * 2 - 1) * 180 / Math.PI; p.age = 0; }
      const q = ll(p.lo, p.la, 1.012); m4.makeTranslation(q.x, q.y, q.z); tr.setMatrixAt(i, m4); col.setHSL(u < 0 ? 0.08 : 0.55, 0.9, 0.6 + Math.min(0.3, Math.hypot(u, v) * 0.15)); tr.setColorAt(i, col); }); tr.instanceMatrix.needsUpdate = true; tr.instanceColor.needsUpdate = true; }
  for (let i = 0; i < 20; i++) step(0.05);
  return sim({ st, P, set(k) { if (k === 'season' || k === 'cells') cells(); },
    step(dt) { step(mode === 'poster' ? 0 : dt); },
    action(a) { if (a === 'july') { P.season = 1; cells(); } if (a === 'january') { P.season = -1; cells(); } if (a === 'equinox') { P.season = 0; cells(); } if (a === 'toggle') { P.cells = P.cells > 0.5 ? 0 : 1; cells(); } },
    readouts: () => [['Season', P.season > 0.3 ? 'northern summer' : P.season < -0.3 ? 'southern summer' : 'equinox'], ['ITCZ (rising air) near', fmt(Math.abs(itcz()), 0) + '°' + (itcz() >= 0 ? 'N' : 'S')], ['0–30°', 'trade winds from the east (orange)'], ['30–60°', 'westerlies (blue)'], ['60–90°', 'polar easterlies']] });
}
