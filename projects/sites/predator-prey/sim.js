// Predator & Prey — rabbits graze, foxes hunt them, grass grows back. Populations chase each other in
// cycles, like the lynx and snowshoe hare in the Hudson's Bay Company fur records.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { grass: 1, foxHunger: 1, speed: 1, ...params };
  const G = 60, R = 30; // grass grid and island radius (scene units)
  const grass = new Float32Array(G * G).fill(1), land = new Uint8Array(G * G);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const dx = x - G / 2 + 0.5, dy = y - G / 2 + 0.5, a = Math.atan2(dy, dx); land[y * G + x] = Math.hypot(dx, dy) < G * 0.46 * (1 + 0.08 * Math.sin(3 * a) + 0.05 * Math.cos(5 * a)) ? 1 : 0; }
  const MAXR = 1400, MAXF = 220;
  let rabbits = [], foxes = [];
  const rp = () => { for (;;) { const x = Math.random() * G, y = Math.random() * G; if (land[(y | 0) * G + (x | 0)]) return [x, y]; } };
  function reset() { grass.fill(1); rabbits = Array.from({ length: 220 }, () => ({ p: rp(), e: 4 + Math.random() * 4, a: Math.random() * 6.28 })); foxes = Array.from({ length: 22 }, () => ({ p: rp(), e: 18 + Math.random() * 6, a: Math.random() * 6.28 })); hist.length = 0; t = 0; }
  const move = (o, sp) => { o.a += (Math.random() - 0.5) * 1.2; const nx = o.p[0] + Math.cos(o.a) * sp, ny = o.p[1] + Math.sin(o.a) * sp; if (nx < 0 || ny < 0 || nx >= G || ny >= G || !land[(ny | 0) * G + (nx | 0)]) { o.a += Math.PI; return; } o.p = [nx, ny]; };
  const hist = []; let t = 0;
  function tick() {
    for (let i = 0; i < G * G; i++) if (land[i]) grass[i] = Math.min(1, grass[i] + 0.012 * P.grass);
    const born = [];
    for (const r of rabbits) {
      move(r, 0.5); r.e -= 0.25; const k = (r.p[1] | 0) * G + (r.p[0] | 0); if (grass[k] > 0.3) { r.e += grass[k] * 1.2; grass[k] = 0; }
      if (r.e > 9 && rabbits.length + born.length < MAXR && Math.random() < 0.25) { r.e *= 0.5; born.push({ p: [...r.p], e: r.e, a: Math.random() * 6.28 }); }
    }
    rabbits = rabbits.filter((r) => r.e > 0).concat(born);
    // foxes: hunt nearby rabbits
    const cell = new Map(); rabbits.forEach((r, i) => { const key = ((r.p[0] / 3) | 0) + ',' + ((r.p[1] / 3) | 0); (cell.get(key) || cell.set(key, []).get(key)).push(i); });
    const eaten = new Set(), kits = [];
    for (const f of foxes) {
      let best = -1, bd = 9; const cx = (f.p[0] / 3) | 0, cy = (f.p[1] / 3) | 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const i of cell.get((cx + dx) + ',' + (cy + dy)) || []) { if (eaten.has(i)) continue; const d = (rabbits[i].p[0] - f.p[0]) ** 2 + (rabbits[i].p[1] - f.p[1]) ** 2; if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { f.a = Math.atan2(rabbits[best].p[1] - f.p[1], rabbits[best].p[0] - f.p[0]); if (bd < 0.8) { eaten.add(best); f.e += 7; } }
      move(f, 0.75); f.e -= 0.32 * P.foxHunger;
      if (f.e > 30 && foxes.length + kits.length < MAXF && Math.random() < 0.2) { f.e *= 0.5; kits.push({ p: [...f.p], e: f.e, a: Math.random() * 6.28 }); }
    }
    rabbits = rabbits.filter((_, i) => !eaten.has(i)); foxes = foxes.filter((f) => f.e > 0).concat(kits);
    if (foxes.length === 0 && Math.random() < 0.02) for (let k = 0; k < 6; k++) foxes.push({ p: rp(), e: 20, a: 0 }); // a few foxes swim over from the mainland
    if (rabbits.length < 4) for (let k = 0; k < 10; k++) rabbits.push({ p: rp(), e: 6, a: 0 });
    t++; if (t % 2 === 0) { hist.push([rabbits.length, foxes.length]); if (hist.length > 300) hist.shift(); }
  }
  const st = stage(canvas, mode, { clear: 0x8fc7e8, sky: [[0, '#5ea6d6'], [0.5, '#cfe7f5'], [1, '#2a6a8a']], fog: [0xcfe7f5, 90, 220], cam: { radius: 72, posterRadius: 58, phi: 0.92, theta: 0.5, target: [0, 4, 0], auto: 0.02 }, hemi: [0xffffff, 0x3a5a2a, 1.0], sun: [0xfff4dc, 1.8, 30, 60, 20] });
  const { scene } = st;
  const sea = new THREE.Mesh(new THREE.CircleGeometry(300, 64), new THREE.MeshStandardMaterial({ color: 0x2f7fb0, roughness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.4; scene.add(sea);
  const tex = new Uint8Array(G * G * 4), dt = new THREE.DataTexture(tex, G, G, THREE.RGBAFormat); dt.magFilter = THREE.LinearFilter; dt.colorSpace = THREE.SRGBColorSpace;
  const islG = new THREE.PlaneGeometry(2 * R, 2 * R, G, G); islG.rotateX(-Math.PI / 2);
  { const p = islG.attributes.position.array, uv = islG.attributes.uv.array; for (let i = 0; i < p.length / 3; i++) { const x = p[i * 3], z = p[i * 3 + 2], gx = Math.min(G - 1, ((x / (2 * R) + 0.5) * G) | 0), gz = Math.min(G - 1, ((z / (2 * R) + 0.5) * G) | 0); p[i * 3 + 1] = land[gz * G + gx] ? 0.6 + Math.sin(x * 0.3) * Math.cos(z * 0.25) * 0.6 : -1.2; uv[i * 2 + 1] = 1 - uv[i * 2 + 1]; } islG.computeVertexNormals(); }
  const island = new THREE.Mesh(islG, new THREE.MeshStandardMaterial({ map: dt, roughness: 1 })); scene.add(island);
  const rabbitM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf3ede2, roughness: 0.8 }), MAXR); rabbitM.frustumCulled = false; scene.add(rabbitM);
  const foxM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 1.8, 5).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe0661f, roughness: 0.6 }), MAXF); foxM.frustumCulled = false; scene.add(foxM);
  // floating population chart
  const chart = new THREE.Group(); chart.position.set(0, 26, -10); scene.add(chart);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(56, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); chart.add(board);
  const lr = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(300 * 3), 3)), new THREE.LineBasicMaterial({ color: 0x6b5a46 }));
  const lf = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(300 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xe0661f }));
  lr.position.z = lf.position.z = 0.1; chart.add(lr, lf);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const toW = (p) => v.set((p[0] / G - 0.5) * 2 * R, 1.1, (p[1] / G - 0.5) * 2 * R);
  function draw() {
    for (let i = 0; i < G * G; i++) { const o = i * 4, g = grass[i]; if (land[i]) { tex[o] = 150 - 90 * g; tex[o + 1] = 120 + 70 * g; tex[o + 2] = 70 - 20 * g; } else { tex[o] = 214; tex[o + 1] = 196; tex[o + 2] = 150; } tex[o + 3] = 255; }
    dt.needsUpdate = true;
    rabbits.forEach((r, i) => { q.setFromAxisAngle(up, -r.a); m4.compose(toW(r.p), q, one); rabbitM.setMatrixAt(i, m4); }); rabbitM.count = rabbits.length; rabbitM.instanceMatrix.needsUpdate = true;
    foxes.forEach((f, i) => { q.setFromAxisAngle(up, -f.a); m4.compose(toW(f.p), q, one); foxM.setMatrixAt(i, m4); }); foxM.count = foxes.length; foxM.instanceMatrix.needsUpdate = true;
    const mr = Math.max(50, ...hist.map((h) => h[0])), mf = Math.max(10, ...hist.map((h) => h[1]));
    const ar = lr.geometry.attributes.position.array, af = lf.geometry.attributes.position.array;
    hist.forEach(([r, f], i) => { const x = -27 + i / 300 * 54; ar[i * 3] = x; ar[i * 3 + 1] = -7 + r / mr * 14; af[i * 3] = x; af[i * 3 + 1] = -7 + f / mf * 14; });
    lr.geometry.setDrawRange(0, hist.length); lf.geometry.setDrawRange(0, hist.length); lr.geometry.attributes.position.needsUpdate = true; lf.geometry.attributes.position.needsUpdate = true;
    chart.lookAt(st.cam.position.x, chart.position.y, st.cam.position.z);
  }
  reset(); for (let k = 0; k < (mode === 'poster' ? 600 : 240); k++) tick();
  draw();
  let acc = 0;
  return sim({
    st, P,
    action(a) { if (a === 'reset') reset(); if (a === 'drought') grass.fill(0); if (a === 'cull') foxes = foxes.slice(0, Math.ceil(foxes.length / 4)); },
    step(dt) { if (mode !== 'poster') { acc += dt * 12 * P.speed; while (acc >= 1) { tick(); acc--; } } draw(); },
    readouts: () => { let g = 0, n = 0; for (let i = 0; i < G * G; i++) if (land[i]) { g += grass[i]; n++; } return [
      ['Rabbits', rabbits.length.toLocaleString('en-US')],
      ['Foxes', String(foxes.length)],
      ['Grass cover', fmt(g / n * 100, 0) + '%'],
      ['Rabbits per fox', fmt(rabbits.length / Math.max(1, foxes.length), 1)],
      ['Time', `${Math.floor(t / 24)} seasons`],
    ]; },
  });
}
