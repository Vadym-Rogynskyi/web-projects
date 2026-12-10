// Food Web — Yellowstone's trophic cascade. Wolves eat elk; elk browse willow and aspen; beavers need willow. When
// wolves were removed, elk boomed and streamside willows suffered; after wolves returned in 1995, willow began to
// recover in places. A five-species population model (scaled units) shows the cascade — real dynamics are debated.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { wolves: 1, hunt: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0e0a, cam: { radius: 32, posterRadius: 26, phi: 1.2, theta: 0.3, target: [0, 4, 0], auto: 0.02 }, hemi: [0xffffff, 0x203020, 0.9], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st;
  const SP = [['Grass', 0x7fbf4f, [-8, 0, 0]], ['Willow', 0x3a8a3a, [6, 0, 0]], ['Elk', 0xb08050, [-2, 6, 0]], ['Beaver', 0x7a5a3a, [10, 6, 0]], ['Wolf', 0x8a8a9a, [0, 12, 0]]];
  const nodes = SP.map(([name, col, p]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })); m.position.set(...p); scene.add(m); const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true })); s.scale.set(5, 1.25, 1); scene.add(s); return { m, s, cv, name }; });
  const LINKS = [[0, 2], [1, 2], [1, 3], [2, 4]]; // prey → predator
  const N = 600, pp = new Float32Array(N * 3), pl = new Int16Array(N), pt = new Float32Array(N); pl.fill(-1);
  const flow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3)), new THREE.PointsMaterial({ color: 0xffe08a, size: 0.3, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flow.frustumCulled = false; scene.add(flow);
  LINKS.forEach(([a, b]) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([nodes[a].m.position, nodes[b].m.position]), new THREE.LineBasicMaterial({ color: 0x5a6a5a })); scene.add(l); });
  const gc = document.createElement('canvas'); gc.width = 512; gc.height = 180; const gx = gc.getContext('2d'); const gt = new THREE.CanvasTexture(gc);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.9), new THREE.MeshBasicMaterial({ map: gt, transparent: true, side: THREE.DoubleSide })); panel.position.set(0, -5, -2); scene.add(panel);
  let x = [1, 1, 1, 0.6, 0.35], hist = [], yr = 1995 - 70, acc = 0;
  function deriv([G, Wi, E, B, Wo]) { const wolfOn = P.wolves >= 0.5;
    return [0.8 * G * (1 - G) - 0.5 * G * E, 0.3 * Wi * (1 - Wi) - 0.6 * Wi * E * (wolfOn ? 1 / (1 + 1.5 * Wo) : 1) - 0.05 * Wi * B, 0.35 * E * (0.6 * G + 0.4 * Wi) - 0.12 * E - 0.6 * P.hunt * E * Wo * (wolfOn ? 1 : 0) - 0.05 * E * E, 0.25 * B * Wi - 0.1 * B, wolfOn ? 0.25 * Wo * E - 0.12 * Wo : -0.8 * Wo]; }
  function update(dt) {
    const h = dt * 1.5 * P.speed; for (let k = 0; k < 5; k++) { const d = deriv(x); x = x.map((v, i) => Math.max(0.001, v + d[i] * h / 5)); }
    if (P.wolves >= 0.5 && x[4] < 0.02) x[4] = 0.05; yr += h * 2; acc += h; if (acc > 0.05) { acc = 0; hist.push(x.slice()); if (hist.length > 240) hist.shift(); }
    nodes.forEach((n, i) => { const r = 0.4 + 1.6 * Math.sqrt(x[i]); n.m.scale.setScalar(r); n.s.position.copy(n.m.position).add(new THREE.Vector3(0, r + 0.9, 0)); const g = n.cv.getContext('2d'); g.clearRect(0, 0, 256, 64); g.font = '600 26px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(`${n.name} ${Math.round(x[i] * 100)}`, 128, 40); n.s.material.map.needsUpdate = true; });
    for (let j = 0; j < N; j++) { if (pl[j] < 0) { if (Math.random() < 0.02) { pl[j] = (Math.random() * LINKS.length) | 0; pt[j] = 0; } else { pp[j * 3 + 1] = -99; continue; } } const [a, b] = LINKS[pl[j]]; const rate = x[a] * x[b]; pt[j] += dt * (0.2 + rate); if (pt[j] > 1) { pl[j] = -1; continue; } const A = nodes[a].m.position, B2 = nodes[b].m.position; pp[j * 3] = A.x + (B2.x - A.x) * pt[j]; pp[j * 3 + 1] = A.y + (B2.y - A.y) * pt[j]; pp[j * 3 + 2] = A.z + (B2.z - A.z) * pt[j] + Math.sin(pt[j] * 3 + j) * 0.3; } flow.geometry.attributes.position.needsUpdate = true;
    gx.fillStyle = 'rgba(10,14,10,0.88)'; gx.fillRect(0, 0, 512, 180); const cols = ['#7fbf4f', '#3a8a3a', '#b08050', '#7a5a3a', '#bfbfcf']; cols.forEach((cl, i) => { gx.strokeStyle = cl; gx.lineWidth = 2.5; gx.beginPath(); hist.forEach((h2, k) => { const xx = 10 + k / 239 * 492, yy = 170 - Math.min(1.4, h2[i]) / 1.4 * 150; k ? gx.lineTo(xx, yy) : gx.moveTo(xx, yy); }); gx.stroke(); }); gt.needsUpdate = true;
  }
  for (let i = 0; i < (mode === 'poster' ? 400 : 1); i++) update(1 / 30);
  return sim({ st, P, action(a) { if (a === 'remove') P.wolves = 0; if (a === 'return') { P.wolves = 1; if (x[4] < 0.05) x[4] = 0.05; } if (a === 'reset') { x = [1, 1, 1, 0.6, 0.35]; hist = []; } },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Wolves', P.wolves >= 0.5 ? 'present' : 'removed'], ['Elk (relative)', fmt(x[2] * 100, 0)], ['Willow (relative)', fmt(x[1] * 100, 0)], ['Beavers (relative)', fmt(x[3] * 100, 0)], ['Real event', 'wolves reintroduced to Yellowstone in 1995']] });
}
