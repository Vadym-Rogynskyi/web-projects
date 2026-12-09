// Pulsar — a city-sized neutron star spinning many times a second, with radio beams from its magnetic poles.
// The magnetic axis is tilted from the spin axis, so the beams sweep around like a lighthouse; we see a pulse
// each time one crosses our line of sight. Spin is slowed down enormously so you can watch it.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { tilt: 45, view: 50, period: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x020308, cam: { radius: 22, posterRadius: 17, phi: 1.2, theta: 0.8, auto: 0.02 }, hemi: [0xffffff, 0x101020, 0.6], sun: false, starsN: 3000, starsR: 140 });
  const { scene } = st; const spin = new THREE.Group(); scene.add(spin); const mag = new THREE.Group(); spin.add(mag);
  const star = new THREE.Mesh(new THREE.SphereGeometry(1.2, 48, 32), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, emissive: 0x4a6aaa, emissiveIntensity: 1 })); scene.add(star);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(160,200,255,1)', 'rgba(80,120,255,0)'), blending: THREE.AdditiveBlending })); halo.scale.setScalar(6); scene.add(halo);
  const beamM = new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  [1, -1].forEach((s) => { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 32, 1, true).translate(0, -7, 0), beamM); c.rotation.x = s > 0 ? Math.PI : 0; mag.add(c); });
  const axisS = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })); spin.add(axisS);
  // field lines: dipole loops
  for (let k = 0; k < 8; k++) { const pts = []; for (let i = 0; i <= 60; i++) { const th = 0.2 + i / 60 * (Math.PI - 0.4), r = 4 * Math.sin(th) ** 2; pts.push(new THREE.Vector3(r * Math.sin(th), r * Math.cos(th), 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), k / 8 * Math.PI * 2)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xff9a5c, transparent: true, opacity: 0.35 })); mag.add(l); }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: 0x7fffb0 })); scene.add(eye);
  const sight = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0x7fffb0, dashSize: 0.3, gapSize: 0.2 })); scene.add(sight);
  const gc = document.createElement('canvas'); gc.width = 512; gc.height = 120; const gx = gc.getContext('2d'); const tex = new THREE.CanvasTexture(gc);
  const panel = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); panel.scale.set(10, 2.35, 1); panel.position.set(0, -7, 0); scene.add(panel);
  const hist = new Float32Array(256); let ph = 0, pulses = 0, last = 0;
  function update(dt) {
    ph += dt * 2 * Math.PI / P.period; spin.rotation.set(0, ph, 0); mag.rotation.set(0, 0, P.tilt * Math.PI / 180);
    const vi = P.view * Math.PI / 180, dir = new THREE.Vector3(Math.sin(vi), Math.cos(vi), 0); eye.position.copy(dir).multiplyScalar(12);
    const sp = sight.geometry.attributes.position; sp.setXYZ(1, eye.position.x, eye.position.y, eye.position.z); sp.needsUpdate = true; sight.computeLineDistances();
    const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(mag.getWorldQuaternion(new THREE.Quaternion()));
    const ang = Math.acos(Math.min(1, Math.abs(ax.dot(dir)))), w = 2.2 / 14 * 1.0, I = Math.exp(-((ang / Math.atan(2.2 / 14)) ** 2) * 2);
    hist.copyWithin(0, 1); hist[255] = I; if (I > 0.5 && last <= 0.5) pulses++; last = I;
    gx.fillStyle = 'rgba(6,10,20,0.85)'; gx.fillRect(0, 0, 512, 120); gx.strokeStyle = '#7fffb0'; gx.lineWidth = 2; gx.beginPath(); for (let i = 0; i < 256; i++) { const y = 105 - hist[i] * 85; i ? gx.lineTo(i * 2, y) : gx.moveTo(0, y); } gx.stroke(); gx.fillStyle = '#9aa4c0'; gx.font = '18px sans-serif'; gx.fillText('Signal received', 10, 22); tex.needsUpdate = true;
    beamM.opacity = 0.18 + 0.2 * I;
  }
  for (let i = 0; i < (mode === 'poster' ? 160 : 2); i++) update(1 / 30);
  return sim({ st, P,
    action(a) { if (a === 'aligned') P.view = P.tilt; if (a === 'miss') P.view = 5; if (a === 'crab') P.period = 0.6; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Shown spin period', fmt(P.period, 2) + ' s (slowed)'], ['Magnetic tilt', fmt(P.tilt, 0) + '°'], ['Our viewing angle', fmt(P.view, 0) + '° from the spin axis'], ['Pulses seen', String(pulses)], ['Real pulsars', '1.4 ms to ~23 s per turn']] });
}
