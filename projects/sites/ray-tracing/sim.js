// Ray Tracing — for each pixel, shoot a ray from the camera into the scene, find the first sphere it hits, then
// shoot more rays toward the light (shadows) and along the mirror direction (reflections). The image fills in
// progressively on the screen while sample rays are drawn through the 3D scene.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
const SPH = [[0, 1, 0, 1, [1, 0.35, 0.3], 0.3], [2.3, 0.7, 1, 0.7, [0.3, 0.7, 1], 0.6], [-2.2, 0.8, 0.8, 0.8, [0.4, 1, 0.5], 0.1], [0, -1000, 0, 1000, [0.8, 0.8, 0.85], 0.25]];
export async function create(canvas, { params, mode }) {
  const P = { bounces: 3, res: 96, speed: 600, ...params };
  const st = stage(canvas, mode, { clear: 0x05060a, cam: { radius: 15, posterRadius: 12.5, phi: 1.3, theta: 0.35, target: [0, 1.6, 2], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.4, 5, 10, 5] });
  const { scene } = st;
  SPH.slice(0, 3).forEach(([x, y, z, r, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), metalness: 0.3, roughness: 0.3 })); m.position.set(x, y, z); scene.add(m); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0x3a3a44 })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const L = new THREE.Vector3(-4, 6, 5); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); lamp.position.copy(L); scene.add(lamp);
  const eye = new THREE.Vector3(0, 2.2, 8); const camM = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff })); camM.position.copy(eye); scene.add(camM);
  const pn = panel(4, 3, 512); pn.position.set(-1.2, 2.2, 5.6); pn.rotation.y = 0.25; scene.add(pn);
  const rays = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.6 })); rays.frustumCulled = false; scene.add(rays);
  let W, H, img, k = 0, raysShot = 0, hold = 0; const seg = [];
  function reset() { W = Math.round(P.res); H = Math.round(W * 0.75); img = pn.ctx.createImageData(W, H); k = 0; raysShot = 0; pn.ctx.fillStyle = '#000'; pn.ctx.fillRect(0, 0, pn.cw, pn.ch); pn.refresh(); }
  function hit(o, d) { let best = Infinity, id = -1; SPH.forEach(([x, y, z, r], i) => { const ox = o.x - x, oy = o.y - y, oz = o.z - z; const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c; if (h < 0) return; const t = -b - Math.sqrt(h); if (t > 1e-3 && t < best) { best = t; id = i; } }); return [best, id]; }
  function trace(o, d, depth, rec) { const [t, id] = hit(o, d); if (id < 0) { const s = 0.5 + 0.5 * d.y; if (rec) seg.push(o.clone(), o.clone().addScaledVector(d, 6)); return [0.1 + 0.3 * s, 0.15 + 0.35 * s, 0.3 + 0.5 * s]; }
    const p = o.clone().addScaledVector(d, t); if (rec) seg.push(o.clone(), p.clone()); const [cx, cy, cz, , c, refl] = SPH[id]; const n = p.clone().sub(new THREE.Vector3(cx, cy, cz)).normalize(); let base = c; if (id === 3) base = ((Math.floor(p.x) + Math.floor(p.z)) & 1) ? [0.85, 0.85, 0.9] : [0.25, 0.25, 0.3];
    const ld = L.clone().sub(p); const dist = ld.length(); ld.normalize(); const [ts, sid] = hit(p, ld); const lit = sid < 0 || ts > dist ? 1 : 0; if (rec && depth === 0) seg.push(p.clone(), lit ? L.clone() : p.clone().addScaledVector(ld, ts));
    const diff = Math.max(0, n.dot(ld)) * lit; let col = base.map((v) => v * (0.12 + 0.88 * diff));
    if (depth < P.bounces - 1 && refl > 0) { const r = d.clone().sub(n.clone().multiplyScalar(2 * d.dot(n))); const rc = trace(p, r, depth + 1, rec); col = col.map((v, i) => v * (1 - refl) + rc[i] * refl); } raysShot++; return col; }
  reset(); const tgt = new THREE.Vector3(0, 1, 0);
  function shoot(n, show) { const f = tgt.clone().sub(eye).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    for (let q = 0; q < n && k < W * H; q++, k++) { const x = k % W, y = Math.floor(k / W); const d = f.clone().addScaledVector(r, (x / W - 0.5) * 1.1).addScaledVector(u, (0.5 - y / H) * 0.82).normalize(); const rec = show && q % 97 === 0; const c = trace(eye, d, 0, rec); const cw = pn.cw / W, ch = pn.ch / H; pn.ctx.fillStyle = 'rgb(' + Math.min(255, c[0] * 255 | 0) + ',' + Math.min(255, c[1] * 255 | 0) + ',' + Math.min(255, c[2] * 255 | 0) + ')'; pn.ctx.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.ceil(cw), Math.ceil(ch)); }
    pn.refresh(); }
  if (mode === 'poster') shoot(1e6, false);
  return sim({ st, P, set(k2) { if (k2 !== 'speed') reset(); },
    step(dt) { if (mode === 'poster') return; seg.length = 0; if (k >= W * H) { hold += dt; if (hold > 4) { hold = 0; reset(); } return; } shoot(Math.ceil(P.speed * Math.max(dt, 0.03) * 10), true); rays.geometry.dispose(); rays.geometry = new THREE.BufferGeometry().setFromPoints(seg.slice(-240)); },
    action(a) { if (a === 'restart') reset(); if (a === 'mirror') { P.bounces = 6; reset(); } if (a === 'flat') { P.bounces = 1; reset(); } if (a === 'sharp') { P.res = 192; reset(); } },
    readouts: () => [['Image', W + ' × ' + H + ' pixels'], ['Progress', fmt(Math.min(100, k / (W * H) * 100), 0) + '%'], ['Max bounces', String(Math.round(P.bounces))], ['Rays shot so far', fmt(raysShot, 0)], ['Yellow lines', 'a sample of camera, shadow and reflection rays']] });
}
