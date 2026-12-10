// Day Length — hours of daylight for every latitude on every day of the year, as a 3D landscape. The equator
// stays near 12 hours; the poles swing between 24 hours of sun and 24 hours of night. Pick a latitude and date to
// read the exact value (standard sunrise formula, with refraction and the Sun's radius: −0.833°).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline, label } from '../kit/chart.js';
const rad = Math.PI / 180;
const decl = (d) => -23.44 * Math.cos(2 * Math.PI * (d + 10) / 365);
function hours(lat, d) { const f = lat * rad, s = decl(d) * rad; const c = (Math.sin(-0.833 * rad) - Math.sin(f) * Math.sin(s)) / (Math.cos(f) * Math.cos(s)); if (c <= -1) return 24; if (c >= 1) return 0; return 2 * Math.acos(c) / rad / 15; }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MD = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export async function create(canvas, { params, mode }) {
  const now = new Date(); const doy = Math.floor((now - new Date(now.getFullYear(), 0, 1)) / 864e5);
  const P = { lat: 35.7, day: doy, ...params };
  const st = stage(canvas, mode, { clear: 0x07080f, cam: { radius: 34, posterRadius: 28, phi: 1.0, theta: 0.65, target: [0, 3, 0], auto: 0.012 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st; const W = 20, D = 16, H = 8;
  const ax = axes({ x: [0, 365, 'Day of year'], y: [0, 24, 'Hours of daylight'], z: [-90, 90, 'Latitude'], size: [W, H, D], ticksY: 4, fmtZ: (v) => (v > 0 ? v + '°N' : v < 0 ? -v + '°S' : '0°') }); scene.add(ax.group);
  const NX = 120, NZ = 90; const g = new THREE.PlaneGeometry(1, 1, NX, NZ); const p = g.attributes.position; const col = new Float32Array(p.count * 3); const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const ix = i % (NX + 1), iz = Math.floor(i / (NX + 1)); const d = ix / NX * 365, lat = 90 - iz / NZ * 180; const h = hours(lat, d); const v = ax.map(d, h, lat); p.setXYZ(i, v.x, v.y, v.z); c.setHSL(0.66 - h / 24 * 0.55, 0.85, 0.32 + h / 24 * 0.3); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 })));
  const latLine = polyline(200, 0xffffff), dayLine = polyline(200, 0xffd27a); scene.add(latLine, dayLine);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff3b6a })); scene.add(dot); const lb = label('', { size: 0.8, color: '#ffffff', bg: 'rgba(0,0,0,0.55)' }); scene.add(lb);
  function upd() { const pts = [], pts2 = []; for (let i = 0; i <= 199; i++) { const d = i / 199 * 365; pts.push(ax.map(d, hours(P.lat, d) + 0.15, P.lat)); const la = 90 - i / 199 * 180; pts2.push(ax.map(P.day, hours(la, P.day) + 0.15, la)); } latLine.setPoints(pts); dayLine.setPoints(pts2);
    const h = hours(P.lat, P.day); dot.position.copy(ax.map(P.day, h + 0.15, P.lat)); lb.position.copy(dot.position).add(new THREE.Vector3(0, 1.4, 0)); lb.set(fmt(h, 1) + ' h'); }
  const dateStr = (d) => { let m = 11; while (MD[m] > d) m--; return MON[m] + ' ' + (Math.floor(d - MD[m]) + 1); };
  upd();
  return sim({ st, P, set() { upd(); },
    action(a) { const m = { hickory: 35.7, kyiv: 50.45, equator: 0, tromso: 69.65, sydney: -33.9 }[a]; if (m !== undefined) P.lat = m; const d = { june: 171, december: 354, march: 78 }[a]; if (d !== undefined) P.day = d; upd(); },
    readouts: () => { const h = hours(P.lat, P.day), dl = h; return [['Latitude', fmt(Math.abs(P.lat), 1) + '°' + (P.lat >= 0 ? 'N' : 'S')], ['Date', dateStr(P.day)], ['Daylight', h >= 24 ? '24 h (midnight sun)' : h <= 0 ? '0 h (polar night)' : Math.floor(h) + ' h ' + Math.round((h % 1) * 60) + ' min'], ['Sunrise / sunset (solar time)', h > 0 && h < 24 ? fmt(12 - h / 2, 2).replace(/(\d+)\.(\d+)/, (m, a, b) => a + ':' + String(Math.round(+('0.' + b) * 60)).padStart(2, '0')) + ' / ' + fmt(12 + h / 2, 2).replace(/(\d+)\.(\d+)/, (m, a, b) => a + ':' + String(Math.round(+('0.' + b) * 60)).padStart(2, '0')) : '—'], ['Noon Sun height', fmt(Math.max(0, 90 - Math.abs(P.lat - decl(P.day))), 1) + '°']]; } });
}
