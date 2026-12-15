// A night flight over a procedural neon city. 1,600 towers are placed on a grid with heights drawn from a skewed
// distribution, lit by a window texture and neon rooftop rims. The camera glides along a looping path between them.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, height: 1, hue: 0.85, fog: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07030f, fog: [0x10061c, 20, 160], hemi: [0x6a4aff, 0x100820, 0.5], sun: false, cam: { radius: 1, auto: 0, fov: 60 } });
  const { scene } = st; st.ctl.update = () => {};
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#0a0814'; g.fillRect(0, 0, 64, 128); for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) { if (Math.random() < 0.55) { const w = Math.random(); g.fillStyle = w < 0.6 ? '#ffd9a0' : w < 0.85 ? '#a0e0ff' : '#ff8ad8'; g.globalAlpha = 0.4 + Math.random() * 0.6; g.fillRect(x, y, 4, 5); } } g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  const N = 1600, box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); const mat = new THREE.MeshStandardMaterial({ color: 0x1a1528, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.1, roughness: 0.6, metalness: 0.4 });
  const towers = new THREE.InstancedMesh(box, mat, N); scene.add(towers); const rims = new THREE.InstancedMesh(new THREE.BoxGeometry(1.03, 0.4, 1.03), new THREE.MeshBasicMaterial(), N); scene.add(rims);
  const S = 40, sp = 6, B = []; const m4 = new THREE.Matrix4(), c = new THREE.Color(); let i = 0;
  for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) { const w = 2.4 + Math.random() * 2, d = 2.4 + Math.random() * 2, h = 4 + Math.pow(Math.random(), 3) * 60 * (1 - Math.min(1, Math.hypot(x - S / 2, z - S / 2) / 30) * 0.6); B.push({ x: (x - S / 2) * sp, z: (z - S / 2) * sp, w, d, h, k: Math.random() }); i++; }
  function place() { B.forEach((b, i) => { const h = b.h * P.height; m4.makeScale(b.w, h, b.d).setPosition(b.x, 0, b.z); towers.setMatrixAt(i, m4); m4.makeScale(b.w, 1, b.d).setPosition(b.x, h, b.z); rims.setMatrixAt(i, m4); rims.setColorAt(i, c.setHSL((P.hue + b.k * 0.25) % 1, 1, 0.55)); }); towers.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = true; rims.instanceColor.needsUpdate = true; }
  place(); const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x0a0612, roughness: 0.2, metalness: 0.8 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const grid = new THREE.GridHelper(240, 40, 0xff3ad8, 0x3a1a6a); grid.position.y = 0.02; scene.add(grid);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffd0f0, fog: false })); moon.position.set(-120, 70, -220); scene.add(moon);
  let T = mode === 'poster' ? 8 : 0, key = '';
  function cam() { const r = 55, a = T * 0.05; const x = Math.cos(a) * r * 1.4, z = Math.sin(a * 1.3) * r * 1.1, y = 62 + 14 * Math.sin(a * 2.1); st.cam.position.set(x, y, z); const b = a + 0.25; st.cam.lookAt(Math.cos(b) * r * 0.3, 0, Math.sin(b * 1.3) * r * 0.25); }
  cam();
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed * 3; const k = P.height + ':' + P.hue; if (k !== key) { key = k; place(); } scene.fog.far = 90 + 140 / Math.max(0.2, P.fog); tex.offset.y = Math.floor(T * 0.5) * 0.0; cam(); },
    action(a) { if (a === 'skyline') P.height = 1.8; if (a === 'low') P.height = 0.5; if (a === 'pink') P.hue = 0.85; if (a === 'cyan') P.hue = 0.5; if (a === 'gold') P.hue = 0.1; if (a === 'haze') P.fog = 0.35; if (a === 'clear') P.fog = 2; },
    readouts: () => [['Towers', N.toLocaleString('en-US')], ['Tallest', fmt(Math.max(...B.map((b) => b.h)) * P.height * 5, 0) + ' m (scaled)'], ['Neon hue', fmt(P.hue * 360, 0) + '°'], ['Flight speed', fmt(P.speed, 1) + '×'], ['Draw calls', '2 (instanced)']] });
}
