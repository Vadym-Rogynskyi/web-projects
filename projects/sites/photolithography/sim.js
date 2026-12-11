// Photolithography — chips are printed with light. Each layer: coat the wafer with photoresist, shine light through
// a mask, wash away the exposed resist, etch, and repeat dozens of times. The smallest printable feature follows the
// Rayleigh criterion, CD = k₁·λ/NA, which is why the industry moved from 365 nm lamps to 13.5 nm extreme ultraviolet.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text, label } from '../kit/chart.js';
const SRC = [['i-line mercury lamp', 365, 0.6], ['KrF laser', 248, 0.8], ['ArF immersion laser', 193, 1.35], ['EUV (extreme ultraviolet)', 13.5, 0.33]];
const STEPS = ['Coat photoresist', 'Expose through mask', 'Develop', 'Etch', 'Strip resist'];
export async function create(canvas, { params, mode }) {
  const P = { source: 2, k1: 0.3, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07060a, cam: { radius: 26, posterRadius: 21, phi: 1.05, theta: 0.6, target: [0, 1, 0], auto: 0.01 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st;
  const wc = document.createElement('canvas'); wc.width = wc.height = 512; const g = wc.getContext('2d'); const grd = g.createRadialGradient(256, 256, 30, 256, 256, 256); grd.addColorStop(0, '#c8d0e8'); grd.addColorStop(1, '#6a7090'); g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) for (let y = 0; y < 512; y += 32) if (Math.hypot(x + 16 - 256, y + 16 - 256) < 230) { g.fillStyle = `hsl(${200 + ((x * 7 + y * 3) % 80)},50%,${45 + ((x + y) % 20)}%)`; g.fillRect(x + 2, y + 2, 28, 28); }
  const tex = new THREE.CanvasTexture(wc); tex.colorSpace = THREE.SRGBColorSpace;
  const wafer = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.15, 96), [new THREE.MeshStandardMaterial({ color: 0x8a90a8, metalness: 0.9, roughness: 0.2 }), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.7, roughness: 0.25 }), new THREE.MeshStandardMaterial({ color: 0x555 })]); wafer.position.set(-7, 0, 0); scene.add(wafer);
  const die = new THREE.Group(); die.position.set(6, 0, 0); scene.add(die); const base = new THREE.Mesh(new THREE.BoxGeometry(7, 0.6, 7), new THREE.MeshStandardMaterial({ color: 0x4a5068, metalness: 0.6 })); base.position.y = -0.3; die.add(base);
  const lab = text('Zoom on one die', { size: 0.6, color: '#c8d0ff' }); lab.position.set(6, -1, 4.2); scene.add(lab);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.5, 40), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.4, metalness: 0.2, roughness: 0 })); lens.position.set(6, 8, 0); scene.add(lens);
  const mask = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 5), new THREE.MeshStandardMaterial({ color: 0x20242e, transparent: true, opacity: 0.85 })); mask.position.set(6, 10.5, 0); scene.add(mask);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.4, 7.6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x8a5aff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(6, 4.2, 0); scene.add(beam);
  const resist = new THREE.Mesh(new THREE.BoxGeometry(7, 0.25, 7), new THREE.MeshStandardMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.75 })); die.add(resist);
  const stepT = label('', { size: 0.8, color: '#ffd27a' }); stepT.position.set(6, 12, 0); scene.add(stepT); let stepLabel = '';
  const layers = []; const COLS = [0x3a8aff, 0xffd23a, 0x5affb0, 0xff5a8a, 0xb07aff, 0x4affe0];
  let t = 0, layer = 0, h = 0;
  function addLayer() { const grp = new THREE.Group(); const c = COLS[layer % COLS.length]; const pitch = 0.5 + 0.4 * Math.sin(layer); for (let i = -3; i <= 3; i++) { if ((i + layer) % 2 === 0) continue; const ln = new THREE.Mesh(new THREE.BoxGeometry(layer % 2 ? 6.6 : 0.5, 0.28, layer % 2 ? 0.5 : 6.6), new THREE.MeshStandardMaterial({ color: c, metalness: 0.5, roughness: 0.35 })); if (layer % 2) ln.position.z = i * 0.9 * (1 + pitch * 0.1); else ln.position.x = i * 0.9; grp.add(ln); } grp.position.y = h + 0.14; die.add(grp); layers.push(grp); h += 0.3; layer++; if (layers.length > 14) { die.remove(layers.shift()); layers.forEach((l) => (l.position.y -= 0.3)); h -= 0.3; } }
  if (mode === 'poster') for (let i = 0; i < 8; i++) addLayer();
  const cd = () => { const s = SRC[Math.round(P.source)]; return P.k1 * s[1] / s[2]; };
  return sim({ st, P,
    step(dt) { wafer.rotation.y += dt * 0.15; t += dt * P.speed * (mode === 'poster' ? 0 : 1); const ph = Math.floor(t) % 5, f = t % 1; const s = STEPS[ph]; if (s !== stepLabel) { stepLabel = s; stepT.set(s); } resist.position.y = h + 0.13;
      resist.visible = ph <= 2; resist.scale.y = ph === 0 ? Math.max(0.05, f) : ph === 2 ? 1 - f * 0.6 : 1; beam.material.opacity = ph === 1 ? 0.35 * Math.sin(f * Math.PI) : 0; const lc = [0x8a5aff, 0x7a6aff, 0x6a8aff, 0xd06aff][Math.round(P.source)]; beam.material.color.setHex(lc);
      if (ph === 4 && f > 0.9 && !st._added) { st._added = true; addLayer(); } if (ph !== 4) st._added = false; },
    action(a) { const m = { lamp: 0, krf: 1, arf: 2, euv: 3 }[a]; if (m !== undefined) P.source = m; if (a === 'stack') for (let i = 0; i < 5; i++) addLayer(); },
    readouts: () => { const s = SRC[Math.round(P.source)]; return [['Light source', s[0]], ['Wavelength λ', fmt(s[1], 1) + ' nm'], ['Numerical aperture NA', fmt(s[2], 2)], ['Smallest feature (k₁·λ/NA)', fmt(cd(), 1) + ' nm'], ['Layers printed', String(layer)]]; } });
}
