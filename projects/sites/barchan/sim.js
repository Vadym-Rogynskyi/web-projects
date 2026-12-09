// Barchan — Werner's (1995) slab model of wind-blown sand, rendered as a 3D desert.
// Slabs are picked up, hop downwind, land with a probability that's higher on sand,
// avoid wind shadows and avalanche when slopes exceed the angle of repose. Crescent dunes emerge.
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0xf0c9a0 });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf3d4ae); scene.fog = new THREE.Fog(0xf3d4ae, 70, 170);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 78 : 92, phi: 1.02, theta: -0.75, target: [0, 0, 0], auto: 0.03 });
  const P = { ...params };
  const NX = 160, NY = 100, CELL = 0.8, SLAB = 0.18;
  let h = new Int16Array(NX * NY);
  const idx = (x, y) => ((y + NY) % NY) * NX + ((x + NX) % NX);
  function seed() {
    h.fill(0);
    // patchy sand on bedrock: a few heaps plus a thin random layer
    const total = Math.round(NX * NY * P.sand);
    for (let i = 0; i < total; i++) { const cx = (Math.random() * NX) | 0, cy = (Math.random() * NY) | 0; h[idx(cx, cy)]++; }
    for (let k = 0; k < 10; k++) { const cx = (Math.random() * NX) | 0, cy = (Math.random() * NY) | 0; for (let j = 0; j < 220 * P.sand * 4; j++) { const a = Math.random() * 6.28, r = Math.random() * 6; h[idx(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r))]++; } }
  }
  seed();
  const shadow = (x, y) => { // is (x,y) in the lee of upwind sand? (15° shadow zone)
    const hc = h[idx(x, y)];
    for (let d = 1; d < 14; d++) { if (h[idx(x - d, y)] - hc > d * Math.tan(15 * Math.PI / 180) / (SLAB / CELL) * 1) return true; }
    return false;
  };
  function avalanche(x, y) { // keep slopes under the angle of repose (~34° → height step ≤ 3 slabs per cell)
    for (let guard = 0; guard < 20; guard++) {
      const hc = h[idx(x, y)]; let best = null, bd = 3;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = hc - h[idx(x + dx, y + dy)]; if (d > bd) { bd = d; best = [dx, dy]; } }
      if (!best) return; h[idx(x, y)]--; x += best[0]; y += best[1]; h[idx(x, y)]++;
    }
  }
  let moves = 0, cmx0 = null, drift = 0, ticks = 0;
  function step(n) {
    const L = Math.round(P.wind);
    for (let i = 0; i < n; i++) {
      let x = (Math.random() * NX) | 0, y = (Math.random() * NY) | 0;
      if (h[idx(x, y)] <= 0 || shadow(x, y)) continue;
      h[idx(x, y)]--; avalanche(x - 1, y); moves++;
      for (let hop = 0; hop < 30; hop++) {
        x += L; const k = idx(x, y);
        const pDep = shadow(x, y) ? 1 : h[k] > 0 ? 0.6 : 0.4 * P.bare;
        if (Math.random() < pDep) { h[k]++; avalanche(x, y); break; }
      }
    }
  }
  // terrain mesh
  const geo = new THREE.PlaneGeometry(NX * CELL, NY * CELL, NX - 1, NY - 1); geo.rotateX(-Math.PI / 2);
  const colors = new Float32Array(NX * NY * 3); geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false }));
  terrain.receiveShadow = terrain.castShadow = true; scene.add(terrain);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xa8774c, roughness: 1 })); bed.rotation.x = -Math.PI / 2; bed.position.y = -0.05; scene.add(bed);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x7a5230, 0.9));
  const sun = new THREE.DirectionalLight(0xffe0b0, 2.6); sun.position.set(-50, 38, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 60, bottom: -60, far: 200 }); sun.shadow.camera.updateProjectionMatrix(); scene.add(sun);
  // blowing sand streaks
  const NS = 1400, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) sp.set([(Math.random() - 0.5) * NX * CELL, Math.random() * 1.5, (Math.random() - 0.5) * NY * CELL], i * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const streaks = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff0d6, size: 0.25, transparent: true, opacity: 0.6, depthWrite: false })); streaks.frustumCulled = false; scene.add(streaks);
  const sand = new THREE.Color(0xe7b77d), dark = new THREE.Color(0xb07a45), rock = new THREE.Color(0x9c6b42), c = new THREE.Color();
  function draw() {
    const pos = geo.attributes.position;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const v = y * NX + x, hh = h[idx(x, y)];
      pos.setY(v, hh * SLAB);
      const slope = (h[idx(x + 1, y)] - h[idx(x - 1, y)]);
      if (hh <= 0) c.copy(rock); else c.copy(sand).lerp(dark, Math.max(0, Math.min(1, slope * 0.25 + 0.15)));
      colors.set([c.r, c.g, c.b], v * 3);
    }
    pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  if (mode === 'poster') step(2600000);
  draw();
  let acc = 0;
  return {
    resize(w, hgt, dpr) { R.setPixelRatio(dpr); R.setSize(w, hgt, false); cam.aspect = w / hgt; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'sand') { seed(); moves = 0; } },
    action(a) { if (a === 'reset') { seed(); moves = 0; } if (a === 'storm') step(400000); },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      step(Math.round(26000 * P.speed));
      acc += dt; if (acc > 0.12) { acc = 0; draw(); }
      // centre of sand mass drift (dune migration, in cells)
      if (++ticks % 30 === 0) { let sx = 0, s = 0; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const v = h[y * NX + x]; s += v; sx += v * Math.cos(2 * Math.PI * x / NX); } drift = s; }
      for (let i = 0; i < NS; i++) { sp[i * 3] += dt * (6 + P.wind * 2) * (0.6 + (i % 7) / 7); if (sp[i * 3] > NX * CELL / 2) sp[i * 3] -= NX * CELL; }
      sg.attributes.position.needsUpdate = true;
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => {
      let s = 0, mx = 0, bare = 0; for (let i = 0; i < h.length; i++) { s += h[i]; if (h[i] > mx) mx = h[i]; if (h[i] <= 0) bare++; }
      return [['Slab hops', moves.toLocaleString()], ['Sand slabs', s.toLocaleString()], ['Tallest dune', (mx * SLAB * 2.5).toFixed(1) + ' m (scaled)'], ['Bare ground', Math.round(bare / h.length * 100) + '%'], ['Wind (hop length)', Math.round(P.wind) + ' cells'], ['Dune type', bare / h.length > 0.45 ? 'Barchans (sparse sand)' : bare / h.length > 0.15 ? 'Barchanoid ridges' : 'Transverse dunes'] ];
    },
  };
}
