// Rossby Waves — the jet stream meanders around the pole in giant waves. Because Earth's spin effect changes with
// latitude (β), long waves drift westward against the wind while short ones are carried east: phase speed
// c = U − β/k². When the two balance, waves stall and weather gets stuck for days ("blocking").
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { k: 5, amp: 12, U: 25, ...params }; // wavenumber, amplitude (deg), jet speed m/s
  const st = stage(canvas, mode, { clear: 0x03050c, cam: { radius: 15, posterRadius: 11.5, phi: 0.35, theta: 0.2, auto: 0.01 }, hemi: [0xffffff, 0x102030, 0.8], sun: [0xffffff, 1.2, 10, 20, 10], starsN: 1500, starsR: 100 });
  const { scene } = st; const RE = 5;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#123a5c'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#3a5a32'; [[-100, 50, 30, 18], [20, 52, 30, 12], [90, 55, 55, 18], [-45, 72, 14, 8], [20, 8, 18, 25], [-60, -15, 14, 25]].forEach(([lo, la, w, h]) => { g.beginPath(); g.ellipse((lo + 180) / 360 * 1024, (90 - la) / 180 * 512, w / 360 * 1024, h / 180 * 512, 0, 0, 7); g.fill(); }); g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, 1024, 18);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(RE, 96, 64), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: 0.9 })); scene.add(globe);
  const v = (lon, lat, r) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180; return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)); };
  const NJ = 360, jet = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((NJ + 1) * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffd27a })); jet.frustumCulled = false; scene.add(jet);
  const NP = 900, pp = new Float32Array(NP * 3), plon = new Float32Array(NP), poff = new Float32Array(NP); for (let i = 0; i < NP; i++) { plon[i] = Math.random() * 360; poff[i] = (Math.random() - 0.5) * 6; }
  const parts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3)), new THREE.PointsMaterial({ color: 0x9fe8ff, size: 0.12, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); parts.frustumCulled = false; scene.add(parts);
  const LAT0 = 50, a = 6.371e6, Om = 7.292e-5, beta = 2 * Om * Math.cos(LAT0 * Math.PI / 180) / a;
  const cPhase = () => { const kk = P.k / (a * Math.cos(LAT0 * Math.PI / 180)); return P.U - beta / (kk * kk); };
  let phase = 0, hrs = 0;
  function update(dt) {
    const c = cPhase(), circ = 2 * Math.PI * a * Math.cos(LAT0 * Math.PI / 180), degPerSec = c / circ * 360; // real deg per second
    const simSec = dt * 3600 * 6; hrs += simSec / 3600; phase += degPerSec * simSec;
    const lat = (lon) => LAT0 + P.amp * Math.sin((P.k * lon - P.k * phase) * Math.PI / 180);
    const ja = jet.geometry.attributes.position; for (let i = 0; i <= NJ; i++) { const lon = i / NJ * 360, p = v(lon, lat(lon), RE * 1.03); ja.setXYZ(i, p.x, p.y, p.z); } ja.needsUpdate = true;
    const wind = P.U / circ * 360 * simSec; for (let i = 0; i < NP; i++) { plon[i] = (plon[i] + wind * 2) % 360; const p = v(plon[i], lat(plon[i]) + poff[i], RE * 1.035); pp[i * 3] = p.x; pp[i * 3 + 1] = p.y; pp[i * 3 + 2] = p.z; } parts.geometry.attributes.position.needsUpdate = true;
  }
  update(0);
  return sim({ st, P,
    action(x) { if (x === 'block') { const kk = Math.sqrt(beta / P.U) * a * Math.cos(LAT0 * Math.PI / 180); P.k = Math.round(kk * 10) / 10; } if (x === 'long') P.k = 3; if (x === 'short') P.k = 8; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => { const c = cPhase(); return [['Waves around the globe', fmt(P.k, 1)], ['Jet speed', fmt(P.U, 0) + ' m/s'], ['Wave drift', fmt(Math.abs(c), 1) + ' m/s ' + (Math.abs(c) < 1 ? '(nearly stalled: blocking)' : c > 0 ? 'eastward' : 'westward')], ['Stationary wavenumber', fmt(Math.sqrt(beta / P.U) * a * Math.cos(LAT0 * Math.PI / 180), 1)], ['Model hours', fmt(hrs, 0)]]; } });
}
