// GPS Trilateration — each satellite broadcasts the time; the delay tells your receiver how far away it is, so you
// lie on a sphere around it. Three spheres meet at two points (one on Earth); a fourth satellite fixes the
// receiver's clock error. A clock off by just one microsecond would move you about 300 m.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { mapTexture, ll } from '../kit/geo.js';
export async function create(canvas, { params, mode }) {
  const P = { sats: 4, clock: 0, noise: 5, ...params };
  const st = stage(canvas, mode, { clear: 0x02040a, starsN: 2000, starsR: 400, cam: { radius: 30, posterRadius: 26, phi: 1.1, theta: 0.0, target: [-1, 1, 0], auto: 0.01, min: 4, max: 80 }, hemi: [0xffffff, 0x203050, 1.1], sun: [0xffffff, 1.1, 5, 5, 5] });
  const { scene } = st; const RE = 6371, RS = 26560, K = 1 / RE * 2; // units: Earth radius = 2
  const earth = new THREE.Mesh(new THREE.SphereGeometry(2, 96, 48), new THREE.MeshStandardMaterial({ map: mapTexture({ ocean: '#0e2f55', land: '#3e7a52', coast: '#9ad0aa' }), roughness: 1 })); scene.add(earth);
  const rx = ll(-81.34, 35.73, 2); // Hickory, NC
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff3a5a })); pin.position.copy(rx); scene.add(pin);
  const sats = []; const dirs = [[-60, 55], [-120, 40], [-40, 10], [-95, -5], [-20, 45], [-150, 20]];
  dirs.forEach(([lo, la], i) => { const p = ll(lo, la, RS * K); const g = new THREE.Group(); g.position.copy(p); g.scale.setScalar(1.6); const body = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.6 })); const pan = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a4aaa })); g.add(body, pan); scene.add(g);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(i / 6, 0.8, 0.6), transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false })); sph.position.copy(p); scene.add(sph);
    const wire = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(i / 6, 0.8, 0.6), wireframe: true, transparent: true, opacity: 0.12 })); wire.position.copy(p); scene.add(wire);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, rx]), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.4 })); line.computeLineDistances(); scene.add(line); sats.push({ p, g, sph, wire, line }); });
  const est = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0x3affb0, transparent: true, opacity: 0.85 })); scene.add(est);
  const c = 299792.458; let fix = null, err = 0, t = 0;
  function solve() { const n = Math.round(P.sats); const use = sats.slice(0, n); const bias = P.clock * 1e-6 * c; // km
    const meas = use.map((s) => s.p.distanceTo(rx) / K + bias + (Math.random() - 0.5) * 2 * P.noise / 1000);
    let x = new THREE.Vector3(0, 0, 0.5).add(rx.clone().multiplyScalar(0.0)).multiplyScalar(1 / K); x = rx.clone().normalize().multiplyScalar(RE * 0.9).add(new THREE.Vector3(300, -200, 150)); let b = 0; const solveB = n >= 4;
    for (let it = 0; it < 20; it++) { const J = [], r = []; use.forEach((s, i) => { const sp = s.p.clone().multiplyScalar(1 / K); const d = x.distanceTo(sp); const u = x.clone().sub(sp).divideScalar(d); J.push(solveB ? [u.x, u.y, u.z, 1] : [u.x, u.y, u.z]); r.push(meas[i] - (d + (solveB ? b : 0))); });
      if (!solveB) { J.push([x.x / x.length(), x.y / x.length(), x.z / x.length()]); r.push(RE - x.length()); }
      const m = J[0].length; const A = Array.from({ length: m }, () => new Array(m).fill(0)), y = new Array(m).fill(0); J.forEach((row, k) => { for (let a = 0; a < m; a++) { y[a] += row[a] * r[k]; for (let bb = 0; bb < m; bb++) A[a][bb] += row[a] * row[bb]; } });
      for (let i = 0; i < m; i++) { let p = i; for (let k = i + 1; k < m; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; [y[i], y[p]] = [y[p], y[i]]; for (let k = i + 1; k < m; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < m; j++) A[k][j] -= f * A[i][j]; y[k] -= f * y[i]; } }
      const dx = new Array(m); for (let i = m - 1; i >= 0; i--) { let s = y[i]; for (let j = i + 1; j < m; j++) s -= A[i][j] * dx[j]; dx[i] = s / A[i][i]; } x.add(new THREE.Vector3(dx[0], dx[1], dx[2])); if (solveB) b += dx[3]; }
    fix = x; err = x.distanceTo(rx.clone().multiplyScalar(1 / K)) * 1000; est.position.copy(x.clone().multiplyScalar(K));
    use.forEach((s, i) => { const R = meas[i] * K; s.sph.scale.setScalar(R); s.wire.scale.setScalar(R); }); sats.forEach((s, i) => { const on = i < n; s.g.visible = s.sph.visible = s.wire.visible = s.line.visible = on; }); }
  solve(); let acc = 0;
  return sim({ st, P, set() { solve(); },
    step(dt) { t += dt; acc += dt; if (acc > 1) { acc = 0; solve(); } sats.forEach((s) => (s.g.rotation.y += dt * 0.5)); est.scale.setScalar(1 + 0.2 * Math.sin(t * 5)); },
    action(a) { if (a === 'three') { P.sats = 3; } if (a === 'four') P.sats = 4; if (a === 'six') P.sats = 6; if (a === 'micro') P.clock = 1; if (a === 'fix') P.clock = 0; solve(); },
    readouts: () => { const n = Math.round(P.sats); return [['Satellites used', String(n) + (n >= 4 ? ' (solves position + clock)' : ' (assumes clock is perfect)')], ['Receiver clock error', fmt(P.clock, 2) + ' µs = ' + fmt(P.clock * 1e-6 * c * 1000, 0) + ' m of range'], ['Range noise', fmt(P.noise, 0) + ' m'], ['Position error', err > 9999 ? fmt(err / 1000, 1) + ' km' : fmt(err, 1) + ' m'], ['True location', 'Hickory, NC']]; } });
}
