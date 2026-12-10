// Reaction Rate — molecules A and B fly around a box; when they collide with enough energy (above the activation
// energy Ea) they react to form product. Heat speeds them up, so far more collisions clear the barrier; a catalyst
// lowers the barrier instead. The live curve shows reactant A being used up.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { temp: 400, conc: 160, cat: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0710, cam: { radius: 26, posterRadius: 22, phi: 1.2, theta: 0.5, target: [3, 0, 0], auto: 0.012 }, hemi: [0xffffff, 0x302040, 1], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; const L = 6;
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * L, 2 * L, 2 * L)), new THREE.LineBasicMaterial({ color: 0x6a5a8a })); scene.add(box);
  const MAX = 600; const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.3 }), MAX); mesh.frustumCulled = false; scene.add(mesh);
  const pn = panel(10, 7, 640); pn.position.set(13, 0, 0); pn.rotation.y = -0.35; scene.add(pn);
  const flash = []; const flashM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.5 }), 40); flashM.frustumCulled = false; scene.add(flashM);
  let ps = [], t = 0, hist = [], acc = 0, A0 = 0, reacted = 0, hits = 0;
  const Ea = () => (P.cat > 0.5 ? 0.9 : 2.2);
  function reset() { ps = []; const n = Math.round(P.conc); A0 = n; for (let i = 0; i < n * 2; i++) ps.push({ p: new THREE.Vector3((Math.random() * 2 - 1) * L, (Math.random() * 2 - 1) * L, (Math.random() * 2 - 1) * L), v: new THREE.Vector3(), type: i % 2 }); speeds(); t = 0; hist = [[0, 1]]; reacted = 0; hits = 0; }
  function speeds() { const s = Math.sqrt(P.temp / 300); ps.forEach((q) => q.v.set(gauss(), gauss(), gauss()).multiplyScalar(s * 1.6)); }
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return u - 3; };
  function step(dt) { t += dt; const R = 0.44; const grid = new Map(); const key = (p) => Math.floor(p.x + 20) + ',' + Math.floor(p.y + 20) + ',' + Math.floor(p.z + 20);
    ps.forEach((q) => { q.p.addScaledVector(q.v, dt); ['x', 'y', 'z'].forEach((a) => { if (q.p[a] > L) { q.p[a] = L; q.v[a] *= -1; } if (q.p[a] < -L) { q.p[a] = -L; q.v[a] *= -1; } }); if (q.type < 2) { const k = key(q.p); (grid.get(k) || grid.set(k, []).get(k)).push(q); } });
    grid.forEach((arr) => { for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) { const a = arr[i], b = arr[j]; if (a.type === b.type || a.type > 1 || b.type > 1) continue; if (a.p.distanceTo(b.p) > R) continue; hits++;
      const e = 0.25 * a.v.clone().sub(b.v).lengthSq(); if (e > Ea() * 2.2) { a.type = 2; b.type = 3; b.p.copy(a.p); b.v.copy(a.v); reacted++; flash.push({ p: a.p.clone(), life: 0.4 }); } else { const tv = a.v.clone(); a.v.copy(b.v); b.v.copy(tv); } } });
    ps = ps.filter((q) => q.type !== 3); acc += dt; if (acc > 0.25) { acc = 0; hist.push([t, (A0 - reacted) / A0]); if (hist.length > 400) hist.shift(); drawPanel(); } }
  const m4 = new THREE.Matrix4(), cA = new THREE.Color(0x4ab0ff), cB = new THREE.Color(0xff5a6a), cP = new THREE.Color(0xb0ff6a);
  function draw() { let k = 0; ps.forEach((q) => { if (k >= MAX) return; const s = q.type === 2 ? 1.5 : 1; m4.makeScale(s, s, s); m4.setPosition(q.p); mesh.setMatrixAt(k, m4); mesh.setColorAt(k, q.type === 0 ? cA : q.type === 1 ? cB : cP); k++; }); mesh.count = k; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    let f = 0; flash.forEach((x) => { if (f < 40) { const s = 0.5 + (0.4 - x.life) * 3; m4.makeScale(s, s, s); m4.setPosition(x.p); flashM.setMatrixAt(f++, m4); } }); flashM.count = f; flashM.instanceMatrix.needsUpdate = true; }
  function drawPanel() { const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(20,14,30,0.85)'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8d0f0'; g.font = '600 26px Inter, sans-serif'; g.fillText('Reactant A remaining', 24, 40);
    const x0 = 60, y0 = H - 50, w = W - 90, h = H - 110; g.strokeStyle = '#6a5a8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - h); g.lineTo(x0, y0); g.lineTo(x0 + w, y0); g.stroke(); g.font = '20px Inter, sans-serif'; g.fillText('100%', 6, y0 - h + 6); g.fillText('0', 30, y0 + 6); g.fillText('time →', x0 + w - 70, y0 + 32);
    const tm = Math.max(10, t); g.strokeStyle = '#4ab0ff'; g.lineWidth = 4; g.beginPath(); hist.forEach(([a, b], i) => { const X = x0 + a / tm * w, Y = y0 - b * h; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); pn.refresh(); }
  reset(); if (mode === 'poster') { for (let i = 0; i < 160; i++) step(0.03); } drawPanel(); draw();
  return sim({ st, P, set(k) { if (k === 'temp') speeds(); if (k === 'conc') reset(); },
    step(dt) { if (mode === 'poster') return; for (let i = 0; i < 2; i++) step(dt / 2); flash.forEach((x) => (x.life -= dt)); while (flash.length && flash[0].life < 0) flash.shift(); draw(); },
    action(a) { if (a === 'reset') reset(); if (a === 'hot') { P.temp = 700; speeds(); } if (a === 'cold') { P.temp = 200; speeds(); } if (a === 'cat') P.cat = P.cat > 0.5 ? 0 : 1; },
    readouts: () => [['Temperature', fmt(P.temp, 0) + ' K'], ['Activation energy', P.cat > 0.5 ? 'low (catalyst)' : 'high (no catalyst)'], ['Reactant A left', fmt((A0 - reacted) / A0 * 100, 0) + '%'], ['Product formed', String(reacted)], ['Successful collisions', hits ? fmt(reacted / hits * 100, 1) + '%' : '—']] });
}
