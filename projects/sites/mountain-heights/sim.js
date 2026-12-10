// Mountain Heights — the tallest peak on each continent side by side, to true scale, plus two tricks: Mauna Kea
// is taller than Everest if you measure from its base on the sea floor, and Chimborazo's summit is the farthest
// point from Earth's centre because the planet bulges at the equator.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const GR = (lat) => { const a = 6378.137, b = 6356.752, f = lat * Math.PI / 180, c = Math.cos(f), n = Math.sin(f); return Math.sqrt(((a * a * c) ** 2 + (b * b * n) ** 2) / ((a * c) ** 2 + (b * n) ** 2)); };
const M0 = [['Everest', 'Asia', 8849, 0, 27.99], ['K2', 'Asia', 8611, 0, 35.88], ['Aconcagua', 'South America', 6961, 0, -32.65], ['Chimborazo', 'South America', 6263, 0, -1.47], ['Denali', 'North America', 6190, 0, 63.07], ['Kilimanjaro', 'Africa', 5895, 0, -3.07], ['Elbrus', 'Europe', 5642, 0, 43.35], ['Mont Blanc', 'Europe', 4806, 0, 45.83], ['Vinson', 'Antarctica', 4892, 0, -78.53], ['Puncak Jaya', 'Oceania', 4884, 0, -4.08], ['Mauna Kea', 'Hawaii', 4207, 6004, 19.82], ['Kosciuszko', 'Australia', 2228, 0, -36.46]];
const M = M0.map((m) => [m[0], m[1], m[2], m[3], GR(m[4]) + m[2] / 1000]);
export async function create(canvas, { params, mode }) {
  const P = { measure: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0a1020, sky: [[0, '#0a1020'], [0.6, '#24406a'], [1, '#e8a070']], cam: { radius: 64, posterRadius: 56, phi: 1.32, theta: 0.1, target: [0, 9, 0], auto: 0.006 }, hemi: [0xdfe8ff, 0x203040, 1.2], sun: [0xfff0dc, 1.6, 20, 30, 25], fog: [0x0a1020, 60, 160] });
  const { scene } = st; const sc = 1 / 600; // 1 unit = 600 m
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshStandardMaterial({ color: 0x1a4a7a, transparent: true, opacity: 0.75, roughness: 0.2 })); sea.rotation.x = -Math.PI / 2; scene.add(sea);
  const mts = M.map((m, i) => { const x = (i - (M.length - 1) / 2) * 5.4; const g = new THREE.ConeGeometry(2.6, 1, 7, 6); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y < 0.49) { const f = 1 + 0.12 * Math.sin(k * 12.9898) ; p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } } g.translate(0, 0.5, 0); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: i === 10 ? 0x4a3a32 : 0x6a6050, roughness: 0.95, flatShading: true })); mesh.position.x = x; scene.add(mesh);
    const snow = new THREE.Mesh(new THREE.ConeGeometry(2.6 * 0.28, 0.28, 7).translate(0, -0.14, 0), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.6, flatShading: true })); scene.add(snow);
    const lb = label('', { size: 0.85, color: '#ffffff', bg: 'rgba(0,0,0,0.45)' }); scene.add(lb); return { m, x, mesh, snow, lb, h: 0.1, base: 0 }; });
  function tgt(o) { const k = Math.round(P.measure); if (k === 2) return [(o.m[4] - 6352) * 1000 * sc * 0.5, 0]; if (k === 1 && o.m[3]) return [(o.m[2] + o.m[3]) * sc, -o.m[3] * sc]; return [o.m[2] * sc, 0]; }
  function lbl(o) { const k = Math.round(P.measure); return o.m[0] + ' ' + (k === 2 ? fmt(o.m[4], 1) + ' km from centre' : k === 1 && o.m[3] ? fmt(o.m[2] + o.m[3], 0) + ' m base to peak' : fmt(o.m[2], 0) + ' m'); }
  if (mode === 'poster') mts.forEach((o) => { [o.h, o.base] = tgt(o); });
  const best = () => { const k = Math.round(P.measure); return mts.reduce((a, o) => (tgt(o)[0] > tgt(a)[0] ? o : a)); };
  return sim({ st, P,
    step(dt) { mts.forEach((o) => { const [h, b] = tgt(o); o.h += (h - o.h) * Math.min(1, dt * 2.5); o.base += (b - o.base) * Math.min(1, dt * 2.5); o.mesh.scale.y = Math.max(0.05, o.h); o.mesh.position.y = o.base; o.snow.position.set(o.x, o.base + o.h, 0); o.snow.scale.set(1, Math.max(0.05, o.h), 1); o.lb.set(lbl(o)); o.lb.position.set(o.x, o.base + o.h + 1.4 + (mts.indexOf(o) % 2) * 1.2, 0); }); sea.position.y = 0.01; },
    action(a) { const m = { sea: 0, base: 1, centre: 2 }[a]; if (m !== undefined) P.measure = m; },
    readouts: () => { const b = best(), k = Math.round(P.measure); return [['Measured', ['above sea level', 'from base (Mauna Kea starts on the sea floor)', 'from Earth\'s centre'][k]], ['Winner', b.m[0]], ['Everest', '8,849 m (2020 survey)'], ['Mauna Kea base to peak', '≈ 10,211 m'], ['Chimborazo from centre', '6,384.4 km (2 km more than Everest)']]; } });
}
