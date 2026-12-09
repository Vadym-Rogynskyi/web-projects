// Harmonograph — a Victorian drawing machine: swinging pendulums move a pen and a table at once.
// Each pendulum is a damped sine wave; their frequency ratio decides the figure.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

const RATIOS = [[1, 1], [2, 1], [3, 2], [4, 3], [5, 4], [3, 1], [5, 3]];
export async function create(canvas, { params, mode }) {
  const P = { ratio: 2, detune: 0.006, damping: 0.012, phase: 0.6, ...params };
  const st = stage(canvas, mode, { clear: 0x1b1712, cam: { radius: 34, posterRadius: 26, phi: 0.55, theta: 0.3, target: [0, 0, 0], auto: 0.02 }, hemi: [0xfff4e0, 0x2a2016, 1.0], sun: [0xffe9c8, 1.6, 10, 30, 12] });
  const { scene } = st;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.55 }), brass = new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.85, roughness: 0.3 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 30), wood); table.position.y = -1.2; scene.add(table);
  for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 12, 12), wood); leg.position.set(x, -7.5, z); scene.add(leg); }
  const plat = new THREE.Group(); scene.add(plat);
  const paper = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 18), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.95 })); plat.add(paper);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 0.6), brass); arm.position.set(-11, 3, 0); scene.add(arm);
  const pen = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2.2, 12), new THREE.MeshStandardMaterial({ color: 0x8a1c24 })); pen.rotation.x = Math.PI; scene.add(pen);
  const MAXP = 20000, ink = new Float32Array(MAXP * 3), inkG = new THREE.BufferGeometry(); inkG.setAttribute('position', new THREE.BufferAttribute(ink, 3));
  const inkL = new THREE.Line(inkG, new THREE.LineBasicMaterial({ color: 0x1f2a6b })); inkL.frustumCulled = false; plat.add(inkL);
  let t = 0, n = 0;
  const S = 7;
  function xy(t) {
    const [a, b] = RATIOS[Math.round(P.ratio) % RATIOS.length], d = Math.exp(-P.damping * t), w = 2.2;
    const penX = Math.sin(w * a * t + P.phase) * d, penY = Math.sin(w * b * (1 + P.detune) * t) * d; // pen pendulums
    const tabX = Math.sin(w * b * t + 1.3) * d * 0.25, tabY = Math.sin(w * a * (1 - P.detune) * t + 0.4) * d * 0.25; // table pendulum
    return [penX, penY, tabX, tabY];
  }
  function restart() { t = 0; n = 0; inkG.setDrawRange(0, 0); }
  function advance(dt) {
    const steps = Math.ceil(dt / 0.004);
    for (let s = 0; s < steps && n < MAXP; s++) { t += dt / steps; const [px, py, tx, ty] = xy(t); ink[n * 3] = (px - tx) * S; ink[n * 3 + 1] = 0.08; ink[n * 3 + 2] = (py - ty) * S; n++; }
    inkG.setDrawRange(0, n); inkG.attributes.position.needsUpdate = true;
    const [px, py, tx, ty] = xy(t); plat.position.set(tx * S, 0, ty * S); pen.position.set(px * S, 1.2, py * S); arm.position.set(px * S - 11, 3, py * S);
  }
  if (mode === 'poster') advance(150); else advance(20);
  return sim({
    st, P,
    set() { restart(); },
    action(a) { if (a === 'restart') restart(); if (a === 'next') { P.ratio = (Math.round(P.ratio) + 1) % RATIOS.length; restart(); } },
    step(dt) { if (mode === 'poster') return; advance(dt * 2.5); if (n >= MAXP || Math.exp(-P.damping * t) < 0.03) restart(); },
    readouts: () => { const [a, b] = RATIOS[Math.round(P.ratio) % RATIOS.length]; return [
      ['Frequency ratio', `${a} : ${b}`],
      ['Detune', fmt(P.detune * 100, 2) + '%'],
      ['Swing left', fmt(Math.exp(-P.damping * t) * 100, 0) + '%'],
      ['Ink points', n.toLocaleString('en-US')],
    ]; },
  });
}
