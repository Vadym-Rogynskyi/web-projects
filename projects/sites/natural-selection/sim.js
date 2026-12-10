// Natural Selection — peppered moths on tree bark. Birds catch the moths that stand out. When soot darkened the
// trunks in industrial England, dark moths became common; as air was cleaned, pale ones returned. Here each
// generation, the less visible moths are more likely to survive and breed; colour is inherited with rare mutations.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { soot: 0.1, birds: 0.5, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x10140e, sky: [[0, '#5a6a50'], [1, '#1a2016']], cam: { radius: 24, posterRadius: 18, phi: 1.42, theta: 0.35, target: [2, 6, 0], auto: 0 }, hemi: [0xffffff, 0x303828, 1.1], sun: [0xfff2dc, 1, 5, 10, 10] });
  const { scene } = st; const N = 200;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 16, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); trunk.position.y = 6; scene.add(trunk);
  const moth = new THREE.InstancedMesh(new THREE.CircleGeometry(0.28, 3).scale(1.4, 0.8, 1), new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), N); moth.frustumCulled = false; scene.add(moth);
  const gc = document.createElement('canvas'); gc.width = 512; gc.height = 200; const gx = gc.getContext('2d'); const gt = new THREE.CanvasTexture(gc);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.7), new THREE.MeshBasicMaterial({ map: gt, transparent: true })); panel.position.set(6.6, 9.5, 2); panel.rotation.y = -0.3; scene.add(panel);
  let pop = [], gen = 0, hist = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const bark = () => 0.82 - 0.7 * P.soot;
  function paintBark() { const b = bark(); for (let y = 0; y < 512; y += 2) for (let x = 0; x < 256; x += 4) { const v = Math.max(0, Math.min(1, b + (Math.random() - 0.5) * 0.25)); g.fillStyle = `rgb(${v * 210 | 0},${v * 205 | 0},${v * 190 | 0})`; g.fillRect(x, y, 4, 2); } for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${(b * 0.5) * 255 | 0},${(b * 0.55) * 255 | 0},${(b * 0.4) * 255 | 0},0.6)`; g.fillRect(Math.random() * 256, Math.random() * 512, 2 + Math.random() * 10, 1 + Math.random() * 3); } if (P.soot < 0.4) { g.fillStyle = 'rgba(160,190,120,0.35)'; for (let k = 0; k < 60; k++) g.fillRect(Math.random() * 256, Math.random() * 512, 6 + Math.random() * 14, 4 + Math.random() * 8); } tex.needsUpdate = true; }
  function seed() { pop = Array.from({ length: N }, () => ({ dark: Math.random() < 0.05 ? 1 : 0, a: Math.random() * Math.PI * 1.1 - 0.55, y: 0.5 + Math.random() * 11 })); gen = 0; hist = [frac()]; draw(); }
  const frac = () => pop.filter((m) => m.dark).length / N;
  function generation() {
    const b = bark(), vis = (m) => Math.abs((m.dark ? 0.18 : 0.85) - b), surv = pop.filter((m) => Math.random() > P.birds * Math.min(1, vis(m) * 1.6));
    const parents = surv.length ? surv : pop; pop = Array.from({ length: N }, () => { const p = parents[(Math.random() * parents.length) | 0]; let d = p.dark; if (Math.random() < 0.01) d = 1 - d; return { dark: d, a: Math.random() * Math.PI * 1.1 - 0.55, y: 0.5 + Math.random() * 11 }; });
    gen++; hist.push(frac()); if (hist.length > 200) hist.shift(); draw();
  }
  function draw() { pop.forEach((m, i) => { const x = Math.sin(m.a) * 3.25, z = Math.cos(m.a) * 3.25; q.setFromEuler(new THREE.Euler(0, m.a, 0)); m4.compose(new THREE.Vector3(x, m.y, z), q, new THREE.Vector3(1, 1, 1)); moth.setMatrixAt(i, m4); c.setRGB(...(m.dark ? [0.13, 0.12, 0.11] : [0.9, 0.88, 0.8])); moth.setColorAt(i, c); }); moth.instanceMatrix.needsUpdate = true; moth.instanceColor.needsUpdate = true;
    gx.fillStyle = 'rgba(12,14,10,0.88)'; gx.fillRect(0, 0, 512, 200); gx.font = '20px sans-serif'; gx.fillStyle = '#e8e4d0'; gx.fillText('Share of dark moths by generation', 12, 26); gx.strokeStyle = '#5a6050'; gx.strokeRect(12, 40, 488, 148); gx.strokeStyle = '#ffd27a'; gx.lineWidth = 3; gx.beginPath(); hist.forEach((f, i) => { const x = 12 + i / 199 * 488, y = 188 - f * 148; i ? gx.lineTo(x, y) : gx.moveTo(x, y); }); gx.stroke(); gt.needsUpdate = true; }
  paintBark(); seed(); if (mode === 'poster') { P.soot = 0.9; paintBark(); for (let k = 0; k < 40; k++) generation(); }
  let acc = 0;
  return sim({ st, P, set(k) { if (k === 'soot') paintBark(); },
    action(a) { if (a === 'industrial') { P.soot = 0.9; paintBark(); } if (a === 'clean') { P.soot = 0.1; paintBark(); } if (a === 'reset') seed(); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; if (acc > 0.5) { acc = 0; generation(); } },
    readouts: () => [['Generation', String(gen)], ['Dark moths', fmt(frac() * 100, 0) + '%'], ['Bark', P.soot > 0.5 ? 'sooty, dark' : 'clean, pale with lichen'], ['Bird predation', fmt(P.birds * 100, 0) + '% strength'], ['Real history', 'dark form ~98% near Manchester by 1895']] });
}
