// Great Circles — the shortest path between two cities on a sphere is an arc of a great circle, which is why
// flights from New York to Tokyo pass over Alaska. On a flat Mercator map the same route looks curved and the
// straight line (a rhumb line, constant compass heading) is longer. Distances use the haversine formula.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label, panel } from '../kit/chart.js';
import { mapTexture, mapCanvas, ll } from '../kit/geo.js';
const R = [['New York', -73.8, 40.6, 'Tokyo', 139.8, 35.6], ['London', -0.45, 51.5, 'Los Angeles', -118.4, 33.9], ['Dubai', 55.4, 25.3, 'Los Angeles', -118.4, 33.9], ['Sydney', 151.2, -33.9, 'Santiago', -70.8, -33.4], ['Singapore', 104, 1.35, 'New York', -73.8, 40.6], ['Kyiv', 30.9, 50.3, 'Charlotte', -80.9, 35.2]];
const RE = 6371, rad = Math.PI / 180;
function slerpLL(a, b, t) { const A = ll(a[0], a[1]), B = ll(b[0], b[1]); const w = A.angleTo(B); return A.clone().multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).add(B.clone().multiplyScalar(Math.sin(t * w) / Math.sin(w))); }
const toLL = (v) => { const la = 90 - Math.acos(Math.max(-1, Math.min(1, v.y / v.length()))) / rad; let lo = Math.atan2(v.z, -v.x) / rad - 180; if (lo < -180) lo += 360; return [lo, la]; };
function hav(a, b) { const dl = (b[1] - a[1]) * rad, dn = (b[0] - a[0]) * rad; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dn / 2) ** 2; return 2 * RE * Math.asin(Math.sqrt(h)); }
function rhumb(a, b) { const f1 = a[1] * rad, f2 = b[1] * rad; let dl = (b[0] - a[0]) * rad; if (Math.abs(dl) > Math.PI) dl -= Math.sign(dl) * 2 * Math.PI; const dp = Math.log(Math.tan(Math.PI / 4 + f2 / 2) / Math.tan(Math.PI / 4 + f1 / 2)); const q = Math.abs(dp) > 1e-12 ? (f2 - f1) / dp : Math.cos(f1); return [Math.sqrt((f2 - f1) ** 2 + q * q * dl * dl) * RE, dl]; }
export async function create(canvas, { params, mode }) {
  const P = { route: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x03050c, starsN: 1800, starsR: 400, cam: { radius: 4.6, posterRadius: 3.9, phi: 0.95, theta: 0, auto: 0.0, min: 1.8 }, hemi: [0xffffff, 0x203050, 1.3], sun: [0xffffff, 1.1, 5, 5, 5] });
  const { scene } = st; const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshStandardMaterial({ map: mapTexture({ ocean: '#0e2f55', land: '#3e7a52', coast: '#9ad0aa', grid: 'rgba(255,255,255,0.1)' }), roughness: 0.9 })); scene.add(earth);
  const arcM = new THREE.MeshBasicMaterial({ color: 0xffd23a }), rhM = new THREE.MeshBasicMaterial({ color: 0xff5a7a, transparent: true, opacity: 0.8 }); let arc, rh, la, lb, ends = [];
  const plane = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(plane);
  const pn = panel(1.3, 0.65, 1024); scene.add(st.cam); st.cam.add(pn); pn.position.set(0.62, -0.75, -3.2); const base = mapCanvas(1024, 512, { ocean: '#0e2f55', land: '#3e7a52' });
  const merc = (lo, la) => [(lo + 180) / 360 * 1024, 256 - Math.log(Math.tan(Math.PI / 4 + Math.max(-1.4, Math.min(1.4, la * rad)) / 2)) / Math.PI * 256];
  let gc = [], t = 0, cur = null;
  function build() { [arc, rh, la, lb, ...ends].forEach((m) => m && scene.remove(m)); const r = R[Math.round(P.route)], A = [r[1], r[2]], B = [r[4], r[5]]; cur = { r, A, B };
    gc = []; for (let i = 0; i <= 200; i++) gc.push(slerpLL(A, B, i / 200)); const lift = gc.map((v, i) => v.clone().multiplyScalar(1 + 0.04 * Math.sin(Math.PI * i / 200) + 0.003));
    arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lift), 300, 0.008, 6), arcM); scene.add(arc);
    const [, dl] = rhumb(A, B); const rp = []; const f1 = A[1] * rad, f2 = B[1] * rad; for (let i = 0; i <= 200; i++) { const s = i / 200; const y1 = Math.log(Math.tan(Math.PI / 4 + f1 / 2)), y2 = Math.log(Math.tan(Math.PI / 4 + f2 / 2)); const f = 2 * Math.atan(Math.exp(y1 + (y2 - y1) * s)) - Math.PI / 2; rp.push(ll(A[0] + dl / rad * s, f / rad, 1.004)); }
    rh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 300, 0.005, 6), rhM); scene.add(rh);
    ends = [A, B].map((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.copy(ll(p[0], p[1], 1.005)); scene.add(m); return m; });
    la = label(r[0], { size: 0.08, color: '#ffffff', bg: 'rgba(0,0,0,0.5)' }); la.position.copy(ll(A[0], A[1], 1.13)); lb = label(r[3], { size: 0.08, color: '#ffffff', bg: 'rgba(0,0,0,0.5)' }); lb.position.copy(ll(B[0], B[1], 1.13)); scene.add(la, lb);
    const mid = gc[100].clone().normalize(); st.ctl.state.theta = Math.atan2(mid.x, mid.z); st.ctl.state.phi = Math.acos(Math.max(-0.9, Math.min(0.9, mid.y))) * 0.95 + 0.05;
    const g = pn.ctx; g.drawImage(base, 0, 0); g.lineWidth = 5; g.strokeStyle = '#ffd23a'; g.beginPath(); let px = null; gc.forEach((v) => { const [lo, lat] = toLL(v); const [x, y] = merc(lo, lat); if (px !== null && Math.abs(x - px) > 500) g.moveTo(x, y); else if (px === null) g.moveTo(x, y); else g.lineTo(x, y); px = x; }); g.stroke();
    g.strokeStyle = '#ff5a7a'; g.setLineDash([14, 10]); g.beginPath(); px = null; rp.forEach((v) => { const [lo, lat] = toLL(v); const [x, y] = merc(lo, lat); if (px === null || Math.abs(x - px) > 500) g.moveTo(x, y); else g.lineTo(x, y); px = x; }); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, 560, 50); g.fillStyle = '#fff'; g.font = '600 28px Inter, sans-serif'; g.fillText('Same routes on a Mercator map', 14, 35); pn.refresh(); t = 0; }
  build();
  return sim({ st, P, set(k) { if (k === 'route') build(); },
    step(dt) { t = (t + dt * 0.08 * P.speed) % 1; const i = t * 200, a = Math.floor(i); const p = gc[a].clone().lerp(gc[Math.min(200, a + 1)], i - a).multiplyScalar(1 + 0.04 * Math.sin(Math.PI * t) + 0.01); plane.position.copy(p); plane.lookAt(gc[Math.min(200, a + 2)].clone().multiplyScalar(1 + 0.04 * Math.sin(Math.PI * t) + 0.01));
 },
    action(a) { const m = { ny: 0, london: 1, dubai: 2, sydney: 3, singapore: 4, kyiv: 5 }[a]; if (m !== undefined) { P.route = m; build(); } },
    readouts: () => { const { r, A, B } = cur; const d = hav(A, B), [rd] = rhumb(A, B); return [['Route', r[0] + ' → ' + r[3]], ['Great-circle distance', fmt(d, 0) + ' km'], ['Rhumb-line distance', fmt(rd, 0) + ' km'], ['Saved by the great circle', fmt(rd - d, 0) + ' km (' + fmt((rd - d) / rd * 100, 1) + '%)'], ['Highest latitude on route', fmt(Math.max(...gc.map((v) => toLL(v)[1])), 1) + '°']]; } });
}
