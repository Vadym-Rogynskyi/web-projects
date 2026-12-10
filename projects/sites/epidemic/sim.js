// Epidemic — an agent-based SIR model. People wander a town square; an infected person can pass the disease to
// anyone within reach; after a while they recover and are immune. Vaccination removes people from the susceptible
// pool, and once enough are protected (the herd-immunity threshold, 1 − 1/R₀), outbreaks fizzle.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { beta: 0.5, vacc: 0, distance: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0c0e14, cam: { radius: 40, posterRadius: 32, phi: 0.85, theta: 0.4, auto: 0.02 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; const N = mode === 'embed' ? 500 : 800, L = 30, RAD = 0.9, TREC = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L * 2 + 2, L * 2 + 2), new THREE.MeshStandardMaterial({ color: 0x2a3040, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const mesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.25, 0.5, 3, 8).translate(0, 0.55, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N); mesh.frustumCulled = false; scene.add(mesh);
  const gc = document.createElement('canvas'); gc.width = 512; gc.height = 200; const gx = gc.getContext('2d'); const gt = new THREE.CanvasTexture(gc);
  const panel = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, transparent: true, depthTest: false })); panel.scale.set(22, 8.6, 1); panel.position.set(0, 14, -L); scene.add(panel);
  let x, z, vx, vz, s, tinf, hist, t, peak, ever; const m4 = new THREE.Matrix4(), cols = [new THREE.Color(0x9fd8ff), new THREE.Color(0xff4a4a), new THREE.Color(0x7a8a7a), new THREE.Color(0x7fffb0)];
  function reset() { x = new Float32Array(N); z = new Float32Array(N); vx = new Float32Array(N); vz = new Float32Array(N); s = new Uint8Array(N); tinf = new Float32Array(N); hist = []; t = 0; peak = 0; ever = 0;
    for (let i = 0; i < N; i++) { x[i] = (Math.random() * 2 - 1) * L; z[i] = (Math.random() * 2 - 1) * L; const a = Math.random() * 6.28; vx[i] = Math.cos(a) * 3; vz[i] = Math.sin(a) * 3; if (Math.random() < P.vacc) s[i] = 3; }
    for (let k = 0; k < 5; k++) { const i = (Math.random() * N) | 0; if (s[i] === 0) { s[i] = 1; ever++; } } }
  reset();
  const grid = new Map();
  function update(dt) {
    t += dt; const still = P.distance; grid.clear();
    for (let i = 0; i < N; i++) { if (i / N >= still) { x[i] += vx[i] * dt; z[i] += vz[i] * dt; } if (Math.abs(x[i]) > L) { vx[i] *= -1; x[i] = Math.sign(x[i]) * L; } if (Math.abs(z[i]) > L) { vz[i] *= -1; z[i] = Math.sign(z[i]) * L; } const k = ((x[i] + L) / 2 | 0) * 100 + ((z[i] + L) / 2 | 0); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
    for (let i = 0; i < N; i++) { if (s[i] !== 1) continue; tinf[i] += dt; if (tinf[i] > TREC) { s[i] = 2; continue; } const cx = (x[i] + L) / 2 | 0, cz = (z[i] + L) / 2 | 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const cell = grid.get((cx + a) * 100 + cz + b); if (!cell) continue; for (const j of cell) if (s[j] === 0 && (x[i] - x[j]) ** 2 + (z[i] - z[j]) ** 2 < RAD * RAD && Math.random() < P.beta * dt * 3) { s[j] = 1; tinf[j] = 0; ever++; } } }
    let cnt = [0, 0, 0, 0]; for (let i = 0; i < N; i++) { cnt[s[i]]++; m4.makeTranslation(x[i], 0, z[i]); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, cols[s[i]]); } mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; peak = Math.max(peak, cnt[1]);
    if (!hist.length || t - hist[hist.length - 1][0] > 0.25) { hist.push([t, cnt]); if (hist.length > 240) hist.shift(); }
    gx.fillStyle = 'rgba(12,14,20,0.85)'; gx.fillRect(0, 0, 512, 200); const W = 488, H = 160; hist.forEach(([, c], i) => { const xx = 12 + i / 239 * W; let y = 190; [[1, '#ff4a4a'], [0, '#9fd8ff'], [2, '#7a8a7a'], [3, '#7fffb0']].forEach(([k, col]) => { const h = c[k] / N * H; gx.fillStyle = col; gx.fillRect(xx, y - h, W / 239 + 1, h); y -= h; }); }); gx.fillStyle = '#fff'; gx.font = '18px sans-serif'; gx.fillText('red infected · blue susceptible · grey recovered · green vaccinated', 12, 22); gt.needsUpdate = true;
    update.cnt = cnt;
  }
  for (let i = 0; i < (mode === 'poster' ? 300 : 1); i++) update(1 / 30);
  const R0 = () => { const vrel = 4.2 * (1 - 0.5 * P.distance), rate = 2 * RAD * vrel * N / (4 * L * L) * (1 - P.distance * 0.5), pass = 1 - Math.exp(-P.beta * 3 * (Math.PI / 4 * 2 * RAD) / vrel); return rate * pass * TREC; };
  return sim({ st, P, set(k) { if (k !== 'distance') reset(); },
    action(a) { if (a === 'reset') reset(); if (a === 'vax') { P.vacc = 0.7; reset(); } if (a === 'distance') P.distance = 0.75; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => { const c = update.cnt, r = R0(); return [['Infected now', String(c[1])], ['Ever infected', fmt(ever / N * 100, 0) + '%'], ['Peak infected', String(peak)], ['Rough R₀', fmt(r, 1)], ['Herd immunity threshold', r > 1 ? fmt((1 - 1 / r) * 100, 0) + '% immune' : 'none needed']]; } });
}
