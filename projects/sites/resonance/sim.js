// Resonance — a mass on a spring shaken at its top. Drive near the natural frequency and small pushes build huge
// swings; light damping makes the peak tall and sharp. Steady amplitude A = F/m / √((ω₀²−ω²)² + (γω)²).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { drive: 0.9, damp: 0.1, force: 1, ...params }; // drive = ω/ω₀
  const st = stage(canvas, mode, { clear: 0x0b0d14, cam: { radius: 26, posterRadius: 21, phi: 1.4, theta: 0.3, target: [2, 0, 0], auto: 0 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 6, 10, 10] });
  const { scene } = st; const W0 = 2 * Math.PI * 0.8, Y0 = 6;
  const shaker = new THREE.Mesh(new THREE.BoxGeometry(4, 0.6, 2), new THREE.MeshStandardMaterial({ color: 0x5a6070, metalness: 0.6 })); scene.add(shaker);
  const mass = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2), new THREE.MeshStandardMaterial({ color: 0xff7a4a, roughness: 0.4 })); scene.add(mass);
  const NS = 200, sp = new Float32Array(NS * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const spring = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xc8d0e0 })); spring.frustumCulled = false; scene.add(spring);
  const gc = document.createElement('canvas'); gc.width = 512; gc.height = 360; const gx = gc.getContext('2d'); const tex = new THREE.CanvasTexture(gc);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(12, 8.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); panel.position.set(9, 0, -1); scene.add(panel);
  const amp = (r) => { const w = r * W0; return P.force * 20 / Math.sqrt((W0 * W0 - w * w) ** 2 + (P.damp * W0 * w) ** 2); };
  let x = 0, v = 0, t = 0, peak = 0;
  function graph() {
    gx.fillStyle = 'rgba(14,18,30,0.92)'; gx.fillRect(0, 0, 512, 360); gx.fillStyle = '#9aa4c0'; gx.font = '20px sans-serif'; gx.fillText('Steady swing size vs drive frequency', 16, 30); gx.fillText('ω/ω₀ →', 420, 345);
    const top = amp(1) * 1.1; gx.strokeStyle = '#ffb454'; gx.lineWidth = 3; gx.beginPath(); for (let i = 0; i <= 480; i++) { const r = i / 480 * 2.5, y = 330 - amp(r) / top * 280; i ? gx.lineTo(16 + i, y) : gx.moveTo(16, y); } gx.stroke();
    gx.strokeStyle = '#5a6080'; gx.beginPath(); gx.moveTo(16 + 480 / 2.5, 40); gx.lineTo(16 + 480 / 2.5, 330); gx.stroke();
    const px = 16 + P.drive / 2.5 * 480, py = 330 - amp(P.drive) / top * 280; gx.fillStyle = '#ff5c8a'; gx.beginPath(); gx.arc(px, py, 8, 0, 7); gx.fill(); tex.needsUpdate = true;
  }
  function update(dt) {
    const w = P.drive * W0, n = 20, h = dt / n;
    for (let k = 0; k < n; k++) { t += h; const base = 0.3 * P.force * Math.sin(w * t), a = -W0 * W0 * (x - base) - P.damp * W0 * v; v += a * h; x += v * h; }
    const base = 0.3 * P.force * Math.sin(w * t); peak = Math.max(peak * (1 - dt * 0.3), Math.abs(x));
    shaker.position.y = Y0 + base; const my = Math.max(-10, Math.min(3.5, x * 0.6)); mass.position.y = my - 1;
    for (let i = 0; i < NS; i++) { const f = i / (NS - 1), yy = Y0 + base - 0.3 + (my - 0.2 - (Y0 + base - 0.3)) * f; sp[i * 3] = Math.cos(f * 60) * 0.6; sp[i * 3 + 1] = yy; sp[i * 3 + 2] = Math.sin(f * 60) * 0.6; } sg.attributes.position.needsUpdate = true;
  }
  graph(); for (let i = 0; i < (mode === 'poster' ? 600 : 1); i++) update(1 / 30);
  return sim({ st, P, set() { graph(); x = v = 0; peak = 0; },
    action(a) { if (a === 'tune') { P.drive = 1; graph(); } if (a === 'low') { P.drive = 0.4; graph(); } if (a === 'high') { P.drive = 1.8; graph(); } },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Drive / natural frequency', fmt(P.drive, 2)], ['Damping ratio', fmt(P.damp / 2, 3)], ['Quality factor Q', fmt(1 / Math.max(P.damp, 1e-3), 1)], ['Steady amplitude (theory)', fmt(amp(P.drive) / amp(0.0001), 1) + '× the static stretch'], ['Phase lag', fmt(Math.atan2(P.damp * P.drive, 1 - P.drive * P.drive) * 180 / Math.PI, 0) + '°']] });
}
