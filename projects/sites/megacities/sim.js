// Megacities — the world's largest urban agglomerations as glowing towers on a globe, using the UN World
// Urbanization Prospects 2018 estimates (millions of people, 2018). Tokyo still leads, but most of the giants are
// now in Asia, and Delhi is projected to overtake Tokyo before 2030.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
import { mapTexture, ll } from '../kit/geo.js';
const C = [['Tokyo', 139.7, 35.7, 37.47], ['Delhi', 77.2, 28.6, 28.51], ['Shanghai', 121.5, 31.2, 25.58], ['São Paulo', -46.6, -23.5, 21.65], ['Mexico City', -99.1, 19.4, 21.58], ['Cairo', 31.2, 30.0, 20.08], ['Mumbai', 72.9, 19.1, 19.98], ['Beijing', 116.4, 39.9, 19.62], ['Dhaka', 90.4, 23.8, 19.58], ['Osaka', 135.5, 34.7, 19.28], ['New York', -74.0, 40.7, 18.82], ['Karachi', 67.0, 24.9, 15.40], ['Buenos Aires', -58.4, -34.6, 14.97], ['Chongqing', 106.5, 29.6, 14.84], ['Istanbul', 29.0, 41.0, 14.75], ['Kolkata', 88.4, 22.6, 14.68], ['Manila', 121.0, 14.6, 13.48], ['Lagos', 3.4, 6.5, 13.46], ['Rio de Janeiro', -43.2, -22.9, 13.29], ['Tianjin', 117.2, 39.1, 13.22], ['Kinshasa', 15.3, -4.3, 13.17], ['Guangzhou', 113.3, 23.1, 12.64], ['Los Angeles', -118.2, 34.0, 12.46], ['Moscow', 37.6, 55.8, 12.41], ['Shenzhen', 114.1, 22.5, 11.91], ['Lahore', 74.3, 31.5, 11.74], ['Bangalore', 77.6, 13.0, 11.44], ['Paris', 2.35, 48.9, 10.90], ['Bogotá', -74.1, 4.7, 10.57], ['Jakarta', 106.8, -6.2, 10.52], ['Chennai', 80.3, 13.1, 10.46], ['Lima', -77.0, -12.0, 10.39], ['Bangkok', 100.5, 13.8, 10.16], ['Seoul', 127.0, 37.6, 9.96], ['Nagoya', 136.9, 35.2, 9.51], ['Hyderabad', 78.5, 17.4, 9.48], ['London', -0.13, 51.5, 9.05], ['Tehran', 51.4, 35.7, 8.90], ['Chicago', -87.6, 41.9, 8.86]];
const CONT = { Asia: ['Tokyo', 'Delhi', 'Shanghai', 'Mumbai', 'Beijing', 'Dhaka', 'Osaka', 'Karachi', 'Chongqing', 'Kolkata', 'Manila', 'Tianjin', 'Guangzhou', 'Shenzhen', 'Lahore', 'Bangalore', 'Jakarta', 'Chennai', 'Bangkok', 'Seoul', 'Nagoya', 'Hyderabad', 'Tehran'] };
export async function create(canvas, { params, mode }) {
  const P = { min: 10, scale: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x020309, starsN: 2000, starsR: 400, cam: { radius: 4.3, posterRadius: 3.6, phi: 1.1, theta: 1.9, auto: 0.03, min: 1.6 }, hemi: [0xffffff, 0x203050, 1.5], sun: [0xffffff, 0.9, 5, 3, 5] });
  const { scene } = st; scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshStandardMaterial({ map: mapTexture({ ocean: '#0a2140', land: '#36506e', coast: '#7aa0d0' }), roughness: 1 })));
  const towers = C.map(([n, lo, la, p], i) => { const col = new THREE.Color().setHSL(0.08 + 0.5 * (1 - p / 38), 0.95, 0.55); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1, 10).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 }));
    const dir = ll(lo, la, 1).normalize(); m.position.copy(dir); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); scene.add(m);
    const lb = label(n + ' ' + fmt(p, 1) + 'M', { size: 0.045, color: '#ffffff', bg: 'rgba(0,0,0,0.5)' }); scene.add(lb); return { n, p, m, dir, lb, h: 0.001 }; });
  function target(t) { return t.p >= P.min ? t.p / 38 * 0.55 * P.scale : 0.0001; }
  if (mode === 'poster') towers.forEach((t) => (t.h = target(t)));
  const shown = () => towers.filter((t) => t.p >= P.min);
  return sim({ st, P,
    step(dt) { towers.forEach((t, i) => { const g = target(t); t.h += (g - t.h) * Math.min(1, dt * 3); t.m.scale.y = Math.max(0.0001, t.h); t.m.visible = t.h > 0.002; t.lb.visible = t.p >= P.min && t.p >= Math.max(P.min, 12.5); t.lb.position.copy(t.dir).multiplyScalar(1 + t.h + 0.04); }); },
    action(a) { const look = { asia: [110, 25], americas: [-75, 10], africa: [20, 10], europe: [15, 48] }[a]; if (look) { const v = ll(look[0], look[1]); st.ctl.state.theta = Math.atan2(v.x, v.z); st.ctl.state.phi = 1.15; } if (a === 'all') P.min = 8.8; if (a === 'top10') P.min = 19.2; },
    readouts: () => { const s = shown(), tot = s.reduce((a, t) => a + t.p, 0), asia = s.filter((t) => CONT.Asia.includes(t.n)).length; return [['Cities shown', String(s.length) + ' above ' + fmt(P.min, 1) + 'M'], ['Their combined population', fmt(tot, 0) + ' million'], ['Share in Asia', s.length ? fmt(asia / s.length * 100, 0) + '%' : '—'], ['Largest', 'Tokyo 37.5M (2018)'], ['Data', 'UN World Urbanization Prospects 2018']]; } });
}
