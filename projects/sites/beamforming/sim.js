// Beamforming — a row of antennas sends the same wave with small time delays. Where the waves add up in phase a
// strong beam forms; shift the delays and the beam steers without moving anything. 5G base stations, radar and Wi-Fi
// routers all do this. The surface below is the real sum of waves from every antenna.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 8, steer: 20, spacing: 0.5, ...params };
  const st = stage(canvas, mode, { clear: 0x05070d, cam: { radius: 34, posterRadius: 28, phi: 0.85, theta: 0.0, target: [0, 0, 4], auto: 0.0 }, hemi: [0xffffff, 0x203040, 1], sun: [0xffffff, 1, 10, 30, 10] });
  const { scene } = st; const GX = 140, GZ = 90, W = 40, D = 26, lam = 2;
  const geo = new THREE.PlaneGeometry(W, D, GX - 1, GZ - 1).rotateX(-Math.PI / 2).translate(0, 0, D / 2 - 1); const pos = geo.attributes.position; const col = new Float32Array(pos.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const surf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })); scene.add(surf);
  let ants = []; const antG = new THREE.Group(); scene.add(antG);
  function setup() { antG.clear(); const n = Math.round(P.n), d = P.spacing * lam; ants = []; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * d; ants.push(x); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2, 10).translate(0, 1, 0), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x553300 })); m.position.set(x, 0, -1); antG.add(m); } }
  setup(); let t = 0; const c = new THREE.Color(); const k = 2 * Math.PI / lam;
  function field() { const n = ants.length, th = P.steer * Math.PI / 180, ph = -k * Math.sin(th); for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i) + 1; let re = 0, im = 0; for (let a = 0; a < n; a++) { const r = Math.hypot(x - ants[a], z) + 0.3; const p = k * r - t * 4 + ph * ants[a]; const amp = 1 / Math.sqrt(r); re += Math.cos(p) * amp; im += Math.sin(p) * amp; } const v = re / n * 2.2; pos.setY(i, v); const e = Math.hypot(re, im) / n * 2.2; c.setHSL(0.62 - Math.min(0.55, e * 0.6), 0.9, 0.12 + Math.min(0.5, e * 0.5)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; }
  field();
  const af = (th) => { const n = ants.length, d = P.spacing * lam; const psi = k * d * (Math.sin(th) - Math.sin(P.steer * Math.PI / 180)); const s = Math.sin(n * psi / 2) / (n * Math.sin(psi / 2) || 1e-9); return Math.abs(isFinite(s) ? s : 1); };
  return sim({ st, P, set(key) { if (key === 'n' || key === 'spacing') setup(); field(); },
    step(dt) { t += dt * (mode === 'poster' ? 0 : 1); field(); },
    action(a) { if (a === 'left') P.steer = -35; if (a === 'center') P.steer = 0; if (a === 'right') P.steer = 35; if (a === 'big') { P.n = 16; setup(); } if (a === 'grating') { P.spacing = 1.2; setup(); } field(); },
    readouts: () => { const n = Math.round(P.n); let side = 0; for (let a = -89; a <= 89; a += 0.5) { const th = a * Math.PI / 180; if (Math.abs(a - P.steer) > 2 * 180 / Math.PI * 2 / (n * P.spacing * 2)) side = Math.max(side, af(th)); } return [['Antennas', String(n)], ['Beam direction', fmt(P.steer, 0) + '°'], ['Beam width (approx.)', fmt(102 / (n * P.spacing), 1) + '°'], ['Phase step between antennas', fmt(-360 * P.spacing * Math.sin(P.steer * Math.PI / 180), 0) + '°'], ['Grating lobes', P.spacing > 0.5 ? 'possible (spacing > λ/2)' : 'none (spacing ≤ λ/2)']]; } });
}
