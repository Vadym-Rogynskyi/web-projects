// Mycelium — a fungal network growing through a block of forest soil. Hyphal tips extend,
// branch, steer toward buried wood and fuse with each other (anastomosis); once the network is
// large enough, mushrooms push up through the leaf litter.
import * as THREE from 'three';
import { orbit, renderer, glowTexture } from '../kit/orbit.js';

export async function create(canvas, { params, mode }) {
  const P = { growth: 3, branching: 0.025, smell: 1, ...params };
  const R = renderer(THREE, canvas, { clear: 0x0d0a08 }); R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0d0a08, 60, 140);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 52 : 62, phi: 1.2, theta: 0.7, target: [0, -4, 0], auto: 0.04, min: 15, max: 140 });
  scene.add(new THREE.HemisphereLight(0xffe9c8, 0x221810, 0.9));
  const key = new THREE.DirectionalLight(0xffd9a0, 1.6); key.position.set(20, 40, 10); scene.add(key);
  const W = 20, D = 13;
  // soil block (cutaway), litter on top
  const soil = new THREE.Mesh(new THREE.BoxGeometry(W * 2, D, W * 2), new THREE.MeshStandardMaterial({ color: 0x3b2618, transparent: true, opacity: 0.16, roughness: 1, depthWrite: false }));
  soil.position.y = -D / 2; scene.add(soil);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(soil.geometry), new THREE.LineBasicMaterial({ color: 0x8a6a4a, transparent: true, opacity: 0.35 })); edges.position.y = -D / 2; scene.add(edges);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, W * 2), new THREE.MeshStandardMaterial({ color: 0x24170e, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -D; scene.add(floor);
  const litter = new THREE.Group(); scene.add(litter);
  const leafCols = [0x9a4b1e, 0xb8742a, 0x6e3a1a, 0xc79a3a, 0x7a5a2a];
  for (let i = 0; i < 260; i++) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.9 + Math.random() * 0.9, 7), new THREE.MeshStandardMaterial({ color: leafCols[i % 5], roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    l.scale.set(1, 0.55, 1); l.rotation.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.4, 0, Math.random() * 6.3);
    l.position.set((Math.random() - 0.5) * W * 1.9, 0.05 + Math.random() * 0.15, (Math.random() - 0.5) * W * 1.9); litter.add(l);
  }
  // buried wood
  const foods = [];
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5434, roughness: 1 });
  function addFood(x, y, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 6, 10), woodMat.clone()); m.rotation.set(Math.PI / 2, 0, Math.random() * 3);
    m.position.set(x, y, z); scene.add(m); foods.push({ p: new THREE.Vector3(x, y, z), left: 1, m, reached: false });
  }
  // hyphae buffers
  const MAXS = mode === 'embed' ? 26000 : 50000;
  const segPos = new Float32Array(MAXS * 6), segCol = new Float32Array(MAXS * 6);
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(segPos, 3)); hg.setAttribute('color', new THREE.BufferAttribute(segCol, 3));
  const hyphae = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  hyphae.frustumCulled = false; scene.add(hyphae);
  const MAXT = 500, tipPos = new Float32Array(MAXT * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tipPos, 3));
  const tipPts = new THREE.Points(tg, new THREE.PointsMaterial({ map: glowTexture(THREE, 'rgba(255,250,220,1)', 'rgba(255,220,150,0)'), size: 1.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  tipPts.frustumCulled = false; scene.add(tipPts);
  // nutrient pulses travelling along the network
  const NP = 300, pulsePos = new Float32Array(NP * 3), pulse = Array.from({ length: NP }, () => ({ s: -1, k: 0 }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
  const pulses = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTexture(THREE, 'rgba(140,255,200,1)', 'rgba(60,200,160,0)'), size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pulses.frustumCulled = false; scene.add(pulses);
  // mushrooms
  const shrooms = [];
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc98a4a, roughness: 0.6 }), stemMat = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.8 });
  function sprout(x, z) {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3, 12), stemMat); stem.position.y = 1.5; g.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMat); cap.scale.y = 0.6; cap.position.y = 2.9; g.add(cap);
    const gills = new THREE.Mesh(new THREE.CircleGeometry(1.55, 24), new THREE.MeshStandardMaterial({ color: 0x8a5a3a, side: THREE.DoubleSide })); gills.rotation.x = Math.PI / 2; gills.position.y = 2.9; g.add(gills);
    g.position.set(x, 0, z); g.scale.setScalar(0.01); scene.add(g); shrooms.push({ g, t: 0, s: 0.7 + Math.random() * 0.5 });
  }
  // spatial hash of segment end points (for fusion)
  const H = new Map(), C = 0.7; const hk = (x, y, z) => `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`;
  let nSeg = 0, tips = [], fusions = 0, branches = 0, length = 0;
  const rnd = (s) => (Math.random() * 2 - 1) * s;
  function reset() {
    nSeg = 0; tips = []; fusions = 0; branches = 0; length = 0; H.clear();
    foods.forEach((f) => scene.remove(f.m)); foods.length = 0;
    shrooms.forEach((s) => scene.remove(s.g)); shrooms.length = 0;
    addFood(-11, -6, 8); addFood(12, -8, -6); addFood(6, -4, 12); addFood(-9, -9, -11);
    // a spore germinates near the centre
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; tips.push({ p: new THREE.Vector3(0, -3, 0), d: new THREE.Vector3(Math.cos(a), rnd(0.3), Math.sin(a)).normalize(), age: 0, fed: 0 }); }
    hg.setDrawRange(0, 0);
  }
  function addSeg(a, b, fed) {
    if (nSeg >= MAXS) return false;
    const o = nSeg * 6; segPos[o] = a.x; segPos[o + 1] = a.y; segPos[o + 2] = a.z; segPos[o + 3] = b.x; segPos[o + 4] = b.y; segPos[o + 5] = b.z;
    const w = 0.55 + 0.45 * Math.min(1, fed); // hyphae near food glow warmer
    for (const k of [0, 3]) { segCol[o + k] = w; segCol[o + k + 1] = 0.85 * w + 0.1; segCol[o + k + 2] = 0.7 * w + 0.12 * (1 - w); }
    const key = hk(b.x, b.y, b.z); let arr = H.get(key); if (!arr) H.set(key, (arr = [])); arr.push(nSeg);
    nSeg++; length += a.distanceTo(b); return true;
  }
  const tmp = new THREE.Vector3(), toFood = new THREE.Vector3();
  function grow() {
    const next = [];
    for (const t of tips) {
      t.age++;
      // steer: persistence + wander + chemotropism toward the nearest wood + gentle gravitropism
      let best = null, bd = 1e9; for (const f of foods) { if (f.left <= 0) continue; const d = f.p.distanceTo(t.p); if (d < bd) { bd = d; best = f; } }
      t.d.x += rnd(0.35); t.d.y += rnd(0.25) - 0.01; t.d.z += rnd(0.35);
      if (best && bd < 18) { toFood.copy(best.p).sub(t.p).normalize().multiplyScalar(0.12 * P.smell * (1 - bd / 18)); t.d.add(toFood); }
      t.d.normalize();
      const np = tmp.copy(t.p).addScaledVector(t.d, 0.42).clone();
      if (Math.abs(np.x) > W - 0.3 || Math.abs(np.z) > W - 0.3 || np.y > -0.3 || np.y < -D + 0.3) continue; // tip dies at the edge
      if (best && bd < 3.2) { best.left -= 0.0025; t.fed = 1; if (!best.reached) best.reached = true; }
      t.fed *= 0.995;
      // fusion with another hypha (not its own recent trail)
      if (t.age > 6) {
        const arr = H.get(hk(np.x, np.y, np.z));
        if (arr && arr.length && Math.random() < 0.35 && arr[arr.length - 1] < nSeg - 40) { addSeg(t.p, np, t.fed); fusions++; continue; }
      }
      if (!addSeg(t.p, np, t.fed)) continue;
      t.p = np; next.push(t);
      const pb = P.branching * (1 + 3 * t.fed);
      if (next.length < MAXT && Math.random() < pb) {
        const d = t.d.clone().applyAxisAngle(new THREE.Vector3(rnd(1), rnd(1), rnd(1)).normalize(), 0.9 + Math.random() * 0.4);
        next.push({ p: np.clone(), d, age: 0, fed: t.fed }); branches++;
      }
    }
    tips = next.slice(0, MAXT);
    // keep the network alive: a buried tip resprouts from a random old segment if few remain
    if (tips.length < 12 && nSeg > 10 && nSeg < MAXS) for (let k = 0; k < 4; k++) {
      const s = (Math.random() * nSeg) | 0, o = s * 6;
      tips.push({ p: new THREE.Vector3(segPos[o + 3], segPos[o + 4], segPos[o + 5]), d: new THREE.Vector3(rnd(1), rnd(0.4), rnd(1)).normalize(), age: 0, fed: 0 });
    }
    // fruiting: a mushroom for every ~1,200 units of hyphae, above a dense patch
    if (shrooms.length < 9 && length > 1500 + shrooms.length * 1300 && nSeg > 0) {
      const s = (nSeg - 1 - ((Math.random() * Math.min(nSeg, 4000)) | 0)), o = s * 6; sprout(segPos[o + 3], segPos[o + 5]);
    }
  }
  function draw(dt) {
    hg.setDrawRange(0, nSeg * 2); hg.attributes.position.needsUpdate = true; hg.attributes.color.needsUpdate = true;
    for (let i = 0; i < MAXT; i++) { const t = tips[i]; if (t) { tipPos[i * 3] = t.p.x; tipPos[i * 3 + 1] = t.p.y; tipPos[i * 3 + 2] = t.p.z; } else tipPos[i * 3 + 1] = -999; }
    tg.attributes.position.needsUpdate = true;
    for (let i = 0; i < NP; i++) {
      const q = pulse[i];
      if (q.s < 0 || q.k > 1) { if (nSeg > 20) { q.s = (Math.random() * nSeg) | 0; q.k = 0; } else { pulsePos[i * 3 + 1] = -999; continue; } }
      q.k += dt * 2.5; const o = q.s * 6;
      pulsePos[i * 3] = segPos[o] + (segPos[o + 3] - segPos[o]) * q.k; pulsePos[i * 3 + 1] = segPos[o + 1] + (segPos[o + 4] - segPos[o + 1]) * q.k; pulsePos[i * 3 + 2] = segPos[o + 2] + (segPos[o + 5] - segPos[o + 2]) * q.k;
      if (q.k > 1 && q.s + 1 < nSeg) { q.s = Math.max(0, q.s - 1); q.k = 0; } // hop backwards along the hypha
    }
    pg.attributes.position.needsUpdate = true;
    for (const s of shrooms) { s.t = Math.min(1, s.t + dt * 0.25); const e = 1 - Math.pow(1 - s.t, 3); s.g.scale.setScalar(Math.max(0.01, e * s.s)); }
    for (const f of foods) f.m.material.color.setHSL(0.07, 0.4 * Math.max(0.2, f.left), 0.22 + 0.15 * Math.max(0, f.left));
  }
  reset();
  const pre = mode === 'poster' ? 700 : 140;
  for (let k = 0; k < pre; k++) grow();
  if (mode === 'poster') shrooms.forEach((s) => (s.t = 1));
  draw(0.016);
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; },
    action(a) {
      if (a === 'regrow') { reset(); for (let k = 0; k < 20; k++) grow(); }
      if (a === 'feed') addFood(rnd(W - 4), -2 - Math.random() * (D - 5), rnd(W - 4));
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      if (mode !== 'poster') { for (let k = 0; k < Math.round(P.growth); k++) grow(); if (nSeg >= MAXS - 10) { reset(); } }
      draw(mode === 'poster' ? 0 : dt); ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => [
      ['Hyphae grown', `${(length / 100).toFixed(1)} m (model scale)`],
      ['Growing tips', String(tips.length)],
      ['Branch points', branches.toLocaleString('en-US')],
      ['Fusions (anastomoses)', fusions.toLocaleString('en-US')],
      ['Wood reached', `${foods.filter((f) => f.reached).length} of ${foods.length}`],
      ['Mushrooms', String(shrooms.length)],
    ],
  };
}
