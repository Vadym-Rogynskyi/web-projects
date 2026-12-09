// Deep Time — Earth's 4.54-billion-year history wound into a 3D spiral, one turn per 500 million years.
// A traveller moves along it; the "24-hour clock" readout squeezes all of history into one day.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07060c, cam: { radius: 30, posterRadius: 24, phi: 1.15, theta: 0.3, target: [0, 9, 0], auto: 0.03 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1, 10, 20, 10], starsN: 1500, starsR: 120 });
  const { scene } = st; const AGE = 4540; // million years
  const pt = (ma) => { const f = (AGE - ma) / AGE, ang = f * AGE / 500 * Math.PI * 2, r = 10 - f * 5; return new THREE.Vector3(Math.cos(ang) * r, f * 20, Math.sin(ang) * r); };
  const eras = [[4540, 4000, '#a83a2a', 'Hadean'], [4000, 2500, '#c4682a', 'Archean'], [2500, 538.8, '#d6a84a', 'Proterozoic'], [538.8, 251.9, '#4a9a8a', 'Paleozoic'], [251.9, 66, '#6a9ad8', 'Mesozoic'], [66, 0, '#e6d47a', 'Cenozoic']];
  eras.forEach(([a, b, col]) => { const pts = []; for (let m = a; m >= b; m -= Math.max(0.5, (a - b) / 300)) pts.push(pt(m)); pts.push(pt(b)); const curve = new THREE.CatmullRomCurve3(pts); scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(20, pts.length), 0.28, 8, false), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, emissive: col, emissiveIntensity: 0.15 }))); });
  const events = [[4540, 'Earth forms'], [4400, 'Oldest zircon crystals'], [3700, 'Earliest signs of life'], [2400, 'Great Oxidation Event'], [1800, 'Complex cells (eukaryotes)'], [700, 'Snowball Earth'], [538.8, 'Cambrian explosion'], [470, 'Plants reach land'], [252, 'Great Dying'], [230, 'First dinosaurs'], [66, 'Asteroid ends the dinosaurs'], [0.3, 'Homo sapiens']];
  const label = (text) => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.font = '600 30px sans-serif'; g.fillStyle = 'rgba(8,8,14,0.75)'; const w = Math.min(500, g.measureText(text).width + 24); g.fillRect(0, 8, w, 48); g.fillStyle = '#fff'; g.fillText(text, 12, 42); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(6, 0.75, 1); s.center.set(0, 0.5); return s; };
  events.forEach(([ma, name], k) => { const p = pt(ma); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); dot.position.copy(p); scene.add(dot); const l = label(name); l.position.copy(p).add(new THREE.Vector3(0.7, ma < 600 ? (k % 2 ? 1.1 : -0.6) : 0.5, 0)); scene.add(l); });
  const trav = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,240,200,1)', 'rgba(255,160,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false })); trav.scale.setScalar(3.5); scene.add(trav);
  let ma = mode === 'poster' ? 520 : AGE;
  const era = () => eras.find(([a, b]) => ma <= a && ma >= b) || eras[5];
  const clock = () => { const s = (AGE - ma) / AGE * 86400, h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = Math.floor(s % 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`; };
  const next = () => events.find(([m]) => m < ma - 0.01);
  trav.position.copy(pt(ma));
  return sim({
    st, P,
    action(a) { if (a === 'start') ma = AGE; if (a === 'cambrian') ma = 540; if (a === 'dinos') ma = 235; if (a === 'today') ma = 0.3; },
    step(dt) { if (mode === 'poster') return; const rate = ma > 600 ? 120 : ma > 70 ? 25 : 6; ma -= dt * rate * P.speed; if (ma < 0) ma = AGE; trav.position.copy(pt(ma)); },
    readouts: () => { const n = next(); return [
      ['Time', ma >= 1 ? fmt(ma, 0) + ' million years ago' : fmt(ma * 1000, 0) + ' thousand years ago'],
      ['Eon / era', era()[3]],
      ['On a 24-hour clock', clock()],
      ['Next event', n ? n[1] : '—'],
      ['Humans on the clock', 'the last ~6 seconds'],
    ]; },
  });
}
