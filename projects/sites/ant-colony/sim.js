// Ant Colony — foragers explore at random, lay a "home" scent as they go, and a "food" scent on
// the way back with something to carry. Trails that work get reinforced; the rest evaporate.
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

export async function create(canvas, { params, mode }) {
  const P = { evap: 0.008, wander: 0.35, speed: 2, ...params };
  const G = 200, NA = mode === 'embed' ? 450 : 700, SIZE = 44;
  const home = new Float32Array(G * G), food = new Float32Array(G * G), tmpA = new Float32Array(G * G);
  const ax = new Float32Array(NA), ay = new Float32Array(NA), aa = new Float32Array(NA), carry = new Uint8Array(NA), walk = new Float32Array(NA);
  const NEST = [G / 2, G / 2];
  let piles = [], delivered = 0, maxTrail = 0;
  const idx = (x, y) => (Math.min(G - 1, Math.max(0, y | 0))) * G + Math.min(G - 1, Math.max(0, x | 0));
  function addPile(x, y) { piles.push({ x, y, left: 140 }); }
  function reset() {
    home.fill(0); food.fill(0); delivered = 0; piles = [];
    for (let i = 0; i < NA; i++) { ax[i] = NEST[0] + (Math.random() - 0.5) * 4; ay[i] = NEST[1] + (Math.random() - 0.5) * 4; aa[i] = Math.random() * 6.283; carry[i] = 0; walk[i] = 0; }
    addPile(40, 46); addPile(160, 60); addPile(120, 168);
  }
  function sense(map, x, y, a) { const s = map[idx(x + Math.cos(a) * 5, y + Math.sin(a) * 5)]; return s; }
  function step() {
    for (let i = 0; i < NA; i++) {
      const map = carry[i] ? home : food;
      const l = sense(map, ax[i], ay[i], aa[i] - 0.6), c = sense(map, ax[i], ay[i], aa[i]), r = sense(map, ax[i], ay[i], aa[i] + 0.6);
      if (c > l && c > r) { /* straight on */ } else if (l > r) aa[i] -= 0.25; else if (r > l) aa[i] += 0.25;
      aa[i] += (Math.random() - 0.5) * P.wander;
      // homing instinct (path integration) for loaded ants that lost the trail
      if (carry[i] && Math.max(l, c, r) < 0.02) { const want = Math.atan2(NEST[1] - ay[i], NEST[0] - ax[i]); aa[i] += Math.sin(want - aa[i]) * 0.15; }
      let nx = ax[i] + Math.cos(aa[i]) * 0.9, ny = ay[i] + Math.sin(aa[i]) * 0.9;
      if (nx < 2 || nx > G - 3 || ny < 2 || ny > G - 3) { aa[i] += Math.PI * (0.6 + Math.random() * 0.8); nx = ax[i]; ny = ay[i]; }
      ax[i] = nx; ay[i] = ny; walk[i]++;
      // lay scent: stronger near where the trip started
      const k = idx(nx, ny), dep = Math.max(0.05, 1 - walk[i] / 600);
      if (carry[i]) food[k] = Math.min(4, food[k] + dep); else home[k] = Math.min(4, home[k] + dep * 0.6);
      if (!carry[i]) {
        for (const p of piles) if (p.left > 0 && (p.x - nx) ** 2 + (p.y - ny) ** 2 < 25) { carry[i] = 1; p.left--; aa[i] += Math.PI; walk[i] = 0; break; }
      } else if ((NEST[0] - nx) ** 2 + (NEST[1] - ny) ** 2 < 25) { carry[i] = 0; delivered++; aa[i] += Math.PI; walk[i] = 0; }
    }
    piles = piles.filter((p) => p.left > 0);
  }
  function evaporate() {
    const e = 1 - P.evap * 3; maxTrail = 0;
    for (const m of [home, food]) {
      // light diffusion
      for (let y = 1; y < G - 1; y++) for (let x = 1; x < G - 1; x++) { const i = y * G + x; tmpA[i] = (m[i] * 4 + m[i - 1] + m[i + 1] + m[i - G] + m[i + G]) / 8; }
      for (let i = 0; i < G * G; i++) { m[i] = tmpA[i] * e; if (m === food && m[i] > maxTrail) maxTrail = m[i]; }
    }
  }
  // --- 3D ---
  const R = renderer(THREE, canvas, { clear: 0xe9e1cf }); R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe9e1cf); scene.fog = new THREE.Fog(0xe9e1cf, 70, 150);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 44 : 56, phi: mode === 'poster' ? 0.75 : 0.85, theta: 0.5, auto: 0.025, min: 10, max: 120 });
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x6b5a40, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(20, 40, 15); scene.add(sun);
  const tex = new Uint8Array(G * G * 4); const dt = new THREE.DataTexture(tex, G, G, THREE.RGBAFormat);
  dt.magFilter = THREE.LinearFilter; dt.minFilter = THREE.LinearFilter; dt.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshStandardMaterial({ map: dt, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const toW = (gx, gy, v = new THREE.Vector3()) => v.set((gx / G - 0.5) * SIZE, 0, (0.5 - gy / G) * SIZE);
  // nest mound
  const mound = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.6, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x9c7a52, roughness: 1, side: THREE.DoubleSide })); mound.position.y = 0.75; scene.add(mound);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), new THREE.MeshBasicMaterial({ color: 0x1a1208 })); hole.rotation.x = -Math.PI / 2; hole.position.y = 1.56; scene.add(hole);
  // pebbles and grass tufts
  const peb = new THREE.MeshStandardMaterial({ color: 0xb3a58c, roughness: 0.9 }), grass = new THREE.MeshStandardMaterial({ color: 0x6f8f3a, roughness: 0.8 });
  for (let i = 0; i < 90; i++) {
    const r = 6 + Math.random() * 16, a = Math.random() * 6.28;
    const m = Math.random() < 0.6 ? new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + Math.random() * 0.5), peb) : new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.2 + Math.random(), 4), grass);
    m.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r); m.rotation.set(Math.random(), Math.random(), Math.random() * 0.3); scene.add(m);
  }
  // food piles (seeds) as instanced spheres
  const SEEDS = 3 * 140 + 400, seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fbf3a, roughness: 0.6 }), SEEDS);
  seeds.frustumCulled = false; scene.add(seeds);
  // ants
  const antGeo = new THREE.SphereGeometry(0.1, 8, 6); antGeo.scale(2.6, 0.9, 1.1);
  const ants = new THREE.InstancedMesh(antGeo, new THREE.MeshStandardMaterial({ color: 0x1b120c, roughness: 0.5 }), NA); ants.frustumCulled = false; scene.add(ants);
  const crumbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshStandardMaterial({ color: 0xa8d84a, emissive: 0x334a10 }), NA); crumbs.frustumCulled = false; scene.add(crumbs);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(0, 0, 0);
  function paint() {
    for (let i = 0; i < G * G; i++) {
      const h = Math.min(1, home[i] * 0.6), f = Math.min(1, food[i] * 0.5), o = i * 4;
      const x = i % G, y = (i / G) | 0, n = ((x * 928371 + y * 123457) % 17) / 17 * 10;
      tex[o] = 202 + n - 110 * h * 0.6 + 40 * f; tex[o + 1] = 186 + n - 40 * h - 60 * f; tex[o + 2] = 150 + n + 70 * h - 120 * f; tex[o + 3] = 255;
    }
    dt.needsUpdate = true;
    for (let i = 0; i < NA; i++) {
      toW(ax[i], ay[i], v); v.y = 0.09; q.setFromAxisAngle(up, aa[i]); m4.compose(v, q, one); ants.setMatrixAt(i, m4);
      v.x += Math.cos(aa[i]) * SIZE / G * 1.3; v.z -= Math.sin(aa[i]) * SIZE / G * 1.3; v.y = 0.18; m4.compose(v, q, carry[i] ? one : zero); crumbs.setMatrixAt(i, m4);
    }
    ants.instanceMatrix.needsUpdate = true; crumbs.instanceMatrix.needsUpdate = true;
    let s = 0;
    for (const p of piles) for (let k = 0; k < p.left && s < SEEDS; k++) {
      const a = k * 2.399, r = Math.sqrt(k) * 0.16; toW(p.x, p.y, v); v.x += Math.cos(a) * r; v.z += Math.sin(a) * r; v.y = 0.12 + Math.max(0, 1.1 - r) * 0.45;
      m4.compose(v, q.identity(), one); seeds.setMatrixAt(s++, m4);
    }
    seeds.count = s; seeds.instanceMatrix.needsUpdate = true;
  }
  reset();
  const pre = mode === 'poster' ? 2600 : 900;
  for (let k = 0; k < pre; k++) { step(); if (k % 3 === 0) evaporate(); }
  let n = 0; paint();
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, val) { P[k] = val; },
    action(a) {
      if (a === 'food') { const ang = Math.random() * 6.28, r = 45 + Math.random() * 45; addPile(NEST[0] + Math.cos(ang) * r, NEST[1] + Math.sin(ang) * r); }
      if (a === 'reset') reset();
      if (a === 'wipe') { food.fill(0); home.fill(0); }
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dtt) {
      if (mode !== 'poster') { for (let k = 0; k < Math.round(P.speed); k++) { step(); if (++n % 3 === 0) evaporate(); } paint(); }
      ctl.update(dtt); R.render(scene, cam);
    },
    readouts() {
      let c = 0; for (let i = 0; i < NA; i++) c += carry[i];
      return [
        ['Ants', NA.toLocaleString('en-US')],
        ['Carrying food', String(c)],
        ['Seeds delivered', delivered.toLocaleString('en-US')],
        ['Seeds left', String(piles.reduce((s, p) => s + p.left, 0))],
        ['Strongest food trail', (maxTrail * 25).toFixed(0) + '%'],
        ['Evaporation', `${(P.evap * 100).toFixed(1)}% per tick`],
      ];
    },
  };
}
