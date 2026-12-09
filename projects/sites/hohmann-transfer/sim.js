// Hohmann Transfer — the cheapest two-burn route between circular orbits: half an ellipse that touches both.
// Earth → Mars takes about 259 days and needs Mars about 44° ahead at launch. Planets move on circles (r in AU,
// period = r^1.5 years); the craft follows the transfer ellipse by solving Kepler's equation.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { target: 1, speed: 1, ...params };
  const TG = [['Venus', 0.723, 0xe8c07a], ['Mars', 1.524, 0xd8603a], ['Jupiter', 5.203, 0xd8b088]];
  const st = stage(canvas, mode, { clear: 0x04050b, cam: { radius: 30, posterRadius: 24, phi: 0.55, theta: 0.3, auto: 0.01 }, hemi: [0xffffff, 0x101020, 0.5], sun: false, starsN: 2500, starsR: 160 });
  const { scene } = st; const S = 8; // scene units per AU (scaled below for Jupiter)
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,230,160,1)', 'rgba(255,160,60,0)'), blending: THREE.AdditiveBlending })); sun.scale.setScalar(5); scene.add(sun);
  scene.add(new THREE.PointLight(0xffffff, 400, 0, 1.6));
  const planet = (col, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25 }));
  const earth = planet(0x3a8aff, 0.45), tgt = planet(0xd8603a, 0.4); scene.add(earth, tgt);
  const craft = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(craft);
  const ring = (r, col) => { const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 200 }, (_, i) => new THREE.Vector3(Math.cos(i / 200 * 6.283) * r, 0, Math.sin(i / 200 * 6.283) * r))), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.4 })); scene.add(l); return l; };
  let orbits = [], ell = null, scale = S, t = 0, launchT = null, phase = 'wait';
  const r2 = () => TG[Math.round(P.target)][1];
  function build() {
    orbits.forEach((o) => scene.remove(o)); if (ell) scene.remove(ell); const R2 = r2(); scale = R2 > 2 ? 12 / R2 * 1.0 : S;
    orbits = [ring(scale, 0x3a8aff), ring(R2 * scale, TG[Math.round(P.target)][2])]; tgt.material.color.set(TG[Math.round(P.target)][2]); tgt.material.emissive.set(TG[Math.round(P.target)][2]);
    const a = (1 + R2) / 2, e = Math.abs(R2 - 1) / (1 + R2), pts = [];
    for (let i = 0; i <= 100; i++) { const E = i / 100 * Math.PI; const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E); pts.push(new THREE.Vector3(x * scale, 0, -y * scale)); }
    if (R2 < 1) pts.forEach((p) => { p.x = -p.x; p.z = -p.z; });
    ell = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.4, gapSize: 0.3, transparent: true, opacity: 0.9 })); ell.computeLineDistances(); scene.add(ell);
    phase = 'wait'; launchT = null;
  }
  const lead = () => { const R2 = r2(), tt = 0.5 * Math.pow((1 + R2) / 2, 1.5); return (Math.PI - 2 * Math.PI * tt / Math.pow(R2, 1.5)); }; // radians target must lead
  const angE = (tt) => 2 * Math.PI * tt, angT = (tt) => 2 * Math.PI * tt / Math.pow(r2(), 1.5) + 0.7;
  function update(dt) {
    t += dt * 0.08 * P.speed; const R2 = r2(), a = (1 + R2) / 2, e = Math.abs(R2 - 1) / (1 + R2), Tt = 0.5 * Math.pow(a, 1.5);
    const ae = angE(t), at = angT(t); earth.position.set(Math.cos(ae) * scale, 0, -Math.sin(ae) * scale); tgt.position.set(Math.cos(at) * R2 * scale, 0, -Math.sin(at) * R2 * scale);
    if (phase === 'wait') { let d = ((at - ae - lead()) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); if (d < 0.02 || d > 2 * Math.PI - 0.02) { phase = 'fly'; launchT = t; ell.rotation.y = ae; } craft.position.copy(earth.position).add(new THREE.Vector3(0, 0.7, 0)); }
    if (phase === 'fly') { const f = (t - launchT) / Tt; if (f >= 1) { phase = 'arrived'; launchT = t; } else { const M = f * Math.PI; let E = M; for (let k = 0; k < 20; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); let x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E); if (R2 < 1) { x = -x; y = -y; } const v = new THREE.Vector3(x * scale, 0, -y * scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), ell.rotation.y); craft.position.copy(v); } }
    if (phase === 'arrived') { craft.position.copy(tgt.position).add(new THREE.Vector3(0, 0.7, 0)); if (t - launchT > 0.6) phase = 'wait'; }
  }
  build(); for (let i = 0; i < (mode === 'poster' ? 400 : 1); i++) update(1 / 30);
  const dv = () => { const R2 = r2(), v1 = 29.78, v2 = 29.78 / Math.sqrt(R2); return [v1 * Math.abs(Math.sqrt(2 * R2 / (1 + R2)) - 1), v2 * Math.abs(1 - Math.sqrt(2 / (1 + R2)))]; };
  return sim({ st, P, set(k) { if (k === 'target') build(); },
    action(a) { if (a === 'venus') { P.target = 0; build(); } if (a === 'mars') { P.target = 1; build(); } if (a === 'jupiter') { P.target = 2; build(); } },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => { const R2 = r2(), Tt = 0.5 * Math.pow((1 + R2) / 2, 1.5); const [d1, d2] = dv(); return [['Destination', TG[Math.round(P.target)][0] + ' (' + R2 + ' AU)'], ['Transfer time', fmt(Tt * 365.25, 0) + ' days'], ['Target must lead by', fmt(lead() * 180 / Math.PI, 0) + '°'], ['Burns (Δv)', fmt(d1, 2) + ' + ' + fmt(d2, 2) + ' km/s'], ['Status', phase === 'wait' ? 'Waiting for launch window' : phase === 'fly' ? 'Coasting' : 'Arrived']]; } });
}
