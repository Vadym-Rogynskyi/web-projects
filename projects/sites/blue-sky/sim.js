// Blue Sky — air molecules scatter short (blue) wavelengths far more than long (red) ones: Rayleigh scattering ∝ 1/λ⁴.
// At noon the sky is blue; at sunset sunlight crosses up to ~38 times more air, losing its blue and turning red.
// A single-scattering model with three wavelengths; air mass from the Kasten–Young formula.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { elev: 30, air: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x000000, cam: { radius: 0.01, phi: 1.85, theta: 0, target: [0, 1.6, 0], auto: 0, min: 0.01, max: 0.02 }, hemi: false, sun: false });
  const { scene, cam } = st; cam.fov = 75; cam.updateProjectionMatrix();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 96, 48), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })); scene.add(dome);
  const col = new Float32Array(dome.geometry.attributes.position.count * 3); dome.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sunD = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(sunD);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x202020, 1); scene.add(hemi);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(100, 64), new THREE.MeshStandardMaterial({ color: 0x3a4a2a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  for (let k = 0; k < 40; k++) { const a = Math.random() * 6.28, d = 30 + Math.random() * 50, h = 2 + Math.random() * 5; const tr = new THREE.Mesh(new THREE.ConeGeometry(h * 0.3, h, 6), new THREE.MeshStandardMaterial({ color: 0x1a2a14 })); tr.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); scene.add(tr); }
  const LAM = [680, 550, 440], beta = (l) => 0.12 * Math.pow(550 / l, 4) * P.air; // optical depth at zenith (Rayleigh, approx.)
  const am = (zDeg) => { const z = Math.min(zDeg, 90); return 1 / (Math.cos(z * Math.PI / 180) + 0.50572 * Math.pow(96.07995 - z, -1.6364)); };
  let sunRGB = [1, 1, 1];
  function build() {
    const el = P.elev, sd = new THREE.Vector3(0, Math.sin(el * Math.PI / 180), -Math.cos(el * Math.PI / 180)); sunD.position.copy(sd).multiplyScalar(90);
    const mSun = el > -2 ? am(90 - el) : 60, pa = dome.geometry.attributes.position, v = new THREE.Vector3();
    sunRGB = LAM.map((l) => Math.exp(-beta(l) * mSun)); const night = Math.max(0, Math.min(1, (el + 6) / 8));
    for (let i = 0; i < pa.count; i++) { v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).normalize(); const elv = Math.max(0.5, Math.asin(Math.max(-1, v.y)) * 180 / Math.PI), mView = am(90 - elv), ct = v.dot(sd), phase = 0.75 * (1 + ct * ct);
      for (let c = 0; c < 3; c++) { const b = beta(LAM[c]); col[i * 3 + c] = Math.min(1, 1.5 * phase * sunRGB[c] * (1 - Math.exp(-b * mView)) * night + 0.004); } }
    dome.geometry.attributes.color.needsUpdate = true;
    const mx = Math.max(...sunRGB); sunD.material.color.setRGB(sunRGB[0] / mx, sunRGB[1] / mx, sunRGB[2] / mx); sunD.visible = el > -1.5;
    hemi.color.setRGB(sunRGB[0], sunRGB[1], sunRGB[2]); hemi.intensity = 0.2 + 1.2 * night;
  }
  build();
  const look = { th: 0 };
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'noon') P.elev = 70; if (a === 'golden') P.elev = 6; if (a === 'sunset') P.elev = 0.5; build(); },
    step(dt) { look.th += dt * 0.02; st.ctl.state.theta = Math.sin(look.th) * 0.6; },
    readouts: () => { const el = P.elev, m = el > -2 ? am(90 - el) : Infinity; return [['Sun elevation', fmt(el, 1) + '°'], ['Air the sunlight crosses', isFinite(m) ? fmt(m, 1) + '× the overhead amount' : 'below horizon'], ['Red / green / blue reaching you', sunRGB.map((x) => fmt(x * 100, 0) + '%').join(' / ')], ['Blue scatters more than red by', fmt(Math.pow(680 / 440, 4), 1) + '×'], ['Air density', fmt(P.air, 2) + '× Earth']]; } });
}
