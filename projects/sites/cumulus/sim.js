// Cumulus Clouds — a warm bubble of air rises and cools by 9.8 °C per km. Where it cools to its dew point it
// condenses: the flat cloud base, about 125 m higher per °C of dew-point spread. Above, released latent heat
// slows cooling to ~6 °C/km, so the parcel keeps rising while warmer than the surrounding air.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { temp: 28, dew: 18, lapse: 5.6, ...params };
  const st = stage(canvas, mode, { clear: 0x6a9ad8, sky: [[0, '#2f6ab8'], [0.6, '#7ab0e8'], [1, '#cfe2f5']], cam: { radius: 46, posterRadius: 38, phi: 1.42, theta: 0.3, target: [0, 9, 0], auto: 0.02 }, hemi: [0xffffff, 0x4a6a3a, 1.2], sun: [0xfff2dc, 1.4, 20, 40, 10] });
  const { scene } = st; const KM = 3; // scene units per km
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 64), new THREE.MeshStandardMaterial({ color: 0x5a8a3a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: 0xc8a050 })); field.rotation.x = -Math.PI / 2; field.position.y = 0.02; scene.add(field);
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: false }), 400); puffs.frustumCulled = false; scene.add(puffs);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, side: THREE.DoubleSide })); base.rotation.x = -Math.PI / 2; scene.add(base);
  const NT = 300, tp = new Float32Array(NT * 3), ty = new Float32Array(NT); for (let i = 0; i < NT; i++) ty[i] = Math.random() * 10;
  const th = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(tp, 3)), new THREE.PointsMaterial({ color: 0xffc080, size: 0.25, transparent: true, opacity: 0.7 })); th.frustumCulled = false; scene.add(th);
  let lcl = 0, top = 0; const m4 = new THREE.Matrix4(); const seeds = Array.from({ length: 400 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  function solve() { lcl = Math.max(0, 0.125 * (P.temp - P.dew)); let z = 0, Tp = P.temp, Te = P.temp; const dz = 0.01; top = lcl; if (lcl * (9.8 - P.lapse) < 0) { top = 0; return; }
    for (z = 0; z < 12; z += dz) { Te = z < lcl ? P.temp - 9.8 * z : P.temp - 9.8 * lcl - P.lapse * (z - lcl); Tp = 0.6 + (z < lcl ? P.temp - 9.8 * z : P.temp - 9.8 * lcl - 6 * (z - lcl)); if (Tp < Te) break; } top = z; if (top < lcl) top = lcl; }
  function draw() { solve(); const H = (top - lcl) * KM, n = top - lcl < 0.05 ? 0 : 400; base.position.y = lcl * KM; puffs.count = n;
    for (let i = 0; i < n; i++) { const [a, b, c2, d] = seeds[i]; const h = Math.pow(a, 0.8) * H, w = (2.5 + 3 * Math.min(1, H / 10)) * (1 - 0.5 * Math.pow(h / Math.max(H, 0.01), 2)) * Math.sqrt(b); const ang = c2 * 6.283; const r = 1.2 + d * 1.8 * (0.6 + 0.4 * Math.min(1, H / 8)); m4.makeScale(r, r * 0.85, r); m4.setPosition(Math.cos(ang) * w, lcl * KM + h + r * 0.4, Math.sin(ang) * w); puffs.setMatrixAt(i, m4); } puffs.instanceMatrix.needsUpdate = true; }
  draw();
  return sim({ st, P, set() { draw(); },
    action(a) { if (a === 'fair') { P.temp = 26; P.dew = 14; P.lapse = 5; } if (a === 'storm') { P.temp = 32; P.dew = 22; P.lapse = 8.5; } if (a === 'stable') { P.lapse = 3; P.dew = 8; } draw(); },
    step(dt) { for (let i = 0; i < NT; i++) { ty[i] += dt * 2.5; if (ty[i] > lcl * KM) ty[i] = 0; const a = i * 2.39996, r = 2 + (i % 7) * 0.6; tp[i * 3] = Math.cos(a) * r * (1 - ty[i] / (lcl * KM + 1) * 0.6); tp[i * 3 + 1] = ty[i]; tp[i * 3 + 2] = Math.sin(a) * r * (1 - ty[i] / (lcl * KM + 1) * 0.6); } th.geometry.attributes.position.needsUpdate = true; },
    readouts: () => [['Cloud base', fmt(lcl * 1000, 0) + ' m'], ['Cloud top', top > lcl + 0.05 ? fmt(top * 1000, 0) + ' m' : 'no cloud'], ['Cloud depth', fmt(Math.max(0, top - lcl) * 1000, 0) + ' m'], ['Type', top - lcl > 7 ? 'Cumulonimbus (thunderstorm)' : top - lcl > 2.5 ? 'Towering cumulus' : top - lcl > 0.05 ? 'Fair-weather cumulus' : 'Clear (stable air)'], ['Air temperature lapse', fmt(P.lapse, 1) + ' °C per km']] });
}
