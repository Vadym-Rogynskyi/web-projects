// Tsunami — the linear shallow-water equations on a 400 × 280 km ocean. An undersea earthquake lifts
// the sea surface; the wave races across deep water at jet-airliner speed, then slows and grows on the shelf.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { uplift: 1.5, speed: 1, shelf: 1, ...params };
  const NX = mode === 'embed' ? 160 : 200, NY = mode === 'embed' ? 112 : 140, DX = 2000, G = 9.81;
  const h = new Float32Array(NX * NY), eta = new Float32Array(NX * NY), u = new Float32Array(NX * NY), v = new Float32Array(NX * NY), maxEta = new Float32Array(NX * NY);
  function bathy() {
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const fx = x / NX, coast = 0.86 - 0.05 * Math.sin(y / NY * Math.PI * 3) - (Math.abs(y - NY * 0.55) < NY * 0.08 ? 0.07 : 0); // a bay
      const shelfStart = coast - 0.18 * P.shelf;
      let d = fx < shelfStart ? 4000 - 300 * Math.sin(y * 0.13) * Math.sin(x * 0.07) : fx < coast ? 4000 * Math.pow((coast - fx) / (coast - shelfStart), 2) + 20 : -30;
      if (fx < shelfStart && fx > shelfStart - 0.08) d = 200 + (4000 - 200) * (shelfStart - fx) / 0.08; // continental slope
      h[y * NX + x] = d;
    }
  }
  let t = 0, arrival = -1, quakes = 0;
  function quake() { for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const dx = (x - NX * 0.18) / 7, dy = (y - NY * 0.5) / 30; const i = y * NX + x; if (h[i] > 0) eta[i] += P.uplift * Math.exp(-dx * dx - dy * dy) * (dx > -0.3 ? 1 : -0.4); } t = 0; arrival = -1; maxEta.fill(0); quakes++; }
  function step(dt) {
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX - 1; x++) { const i = y * NX + x; if (h[i] <= 0 || h[i + 1] <= 0) { u[i] = 0; continue; } u[i] -= G * dt * (eta[i + 1] - eta[i]) / DX; }
    for (let y = 0; y < NY - 1; y++) for (let x = 0; x < NX; x++) { const i = y * NX + x; if (h[i] <= 0 || h[i + NX] <= 0) { v[i] = 0; continue; } v[i] -= G * dt * (eta[i + NX] - eta[i]) / DX; }
    for (let y = 1; y < NY - 1; y++) for (let x = 1; x < NX - 1; x++) {
      const i = y * NX + x; if (h[i] <= 0) { eta[i] = 0; continue; }
      const he = 0.5 * (h[i] + Math.max(0, h[i + 1])), hw = 0.5 * (h[i] + Math.max(0, h[i - 1])), hn = 0.5 * (h[i] + Math.max(0, h[i + NX])), hs = 0.5 * (h[i] + Math.max(0, h[i - NX]));
      eta[i] -= dt * ((he * u[i] - hw * u[i - 1]) + (hn * v[i] - hs * v[i - NX])) / DX;
      const a = Math.abs(eta[i]); if (a > maxEta[i]) maxEta[i] = a;
    }
    for (let y = 0; y < NY; y++) { eta[y * NX] *= 0.9; eta[y * NX + NX - 1] *= 0.9; } for (let x = 0; x < NX; x++) { eta[x] *= 0.9; eta[(NY - 1) * NX + x] *= 0.9; }
    t += dt;
  }
  const st = stage(canvas, mode, { clear: 0x0c1824, sky: [[0, '#14324f'], [0.48, '#6f9cc4'], [0.52, '#c9dbe8'], [1, '#0c1824']], fog: [0x6f9cc4, 260, 700], cam: { radius: 230, posterRadius: 190, phi: 0.95, theta: -0.7, target: [30, 0, 0], auto: 0.012 }, hemi: [0xdfefff, 0x0a1a2a, 0.9], sun: [0xfff4e0, 1.6, -100, 150, 80] });
  const { scene } = st; const W = NX * 2, H = NY * 2, VZ = 0.004, VE = 14; // km grid, vertical exaggerations
  const floorG = new THREE.PlaneGeometry(W, H, NX - 1, NY - 1); floorG.rotateX(-Math.PI / 2); const fc = new Float32Array(NX * NY * 3); floorG.setAttribute('color', new THREE.BufferAttribute(fc, 3));
  const floor = new THREE.Mesh(floorG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); scene.add(floor);
  const seaG = new THREE.PlaneGeometry(W, H, NX - 1, NY - 1); seaG.rotateX(-Math.PI / 2); const sc = new Float32Array(NX * NY * 3); seaG.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const sea = new THREE.Mesh(seaG, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, transparent: true, opacity: 0.82, clearcoat: 0.6 })); sea.frustumCulled = false; scene.add(sea);
  const idx = (k) => { const gx = k % NX, gy = (k / NX) | 0; return (NY - 1 - gy) * NX + gx; }; // plane rows run top→bottom
  function shapeFloor() {
    const p = floorG.attributes.position.array, c = new THREE.Color();
    for (let k = 0; k < NX * NY; k++) { const d = h[idx(k)]; p[k * 3 + 1] = d > 0 ? -d * VZ : 3 + Math.min(10, (-d) * 0.2) + Math.sin(k) * 0.4; c.setHSL(d > 0 ? 0.58 : 0.28, d > 0 ? 0.35 : 0.35, d > 0 ? 0.12 + 0.25 * (1 - d / 4200) : 0.3); fc[k * 3] = c.r; fc[k * 3 + 1] = c.g; fc[k * 3 + 2] = c.b; }
    floorG.attributes.position.needsUpdate = true; floorG.attributes.color.needsUpdate = true; floorG.computeVertexNormals();
  }
  const cDeep = new THREE.Color(0x0c3d6b), cUp = new THREE.Color(0xe8fbff), cDown = new THREE.Color(0x051a33), tc = new THREE.Color();
  function draw() {
    const p = seaG.attributes.position.array;
    for (let k = 0; k < NX * NY; k++) { const i = idx(k), e = h[i] > 0 ? eta[i] : -50; p[k * 3 + 1] = e * VE; const a = Math.min(1, Math.abs(eta[i]) * 1.2); tc.copy(cDeep).lerp(eta[i] > 0 ? cUp : cDown, a); sc[k * 3] = tc.r; sc[k * 3 + 1] = tc.g; sc[k * 3 + 2] = tc.b; }
    seaG.attributes.position.needsUpdate = true; seaG.attributes.color.needsUpdate = true; seaG.computeVertexNormals();
  }
  function coastMax() { let m = 0; for (let y = 0; y < NY; y++) for (let x = NX - 2; x > 0; x--) { const i = y * NX + x; if (h[i] > 0) { if (maxEta[i] > m) m = maxEta[i]; break; } } return m; }
  bathy(); shapeFloor(); quake();
  const pre = mode === 'poster' ? 230 : 0; for (let k = 0; k < pre; k++) step(5);
  draw();
  return sim({
    st, P,
    set(k) { if (k === 'shelf') { bathy(); shapeFloor(); } },
    action(a) { if (a === 'quake') quake(); if (a === 'reset') { eta.fill(0); u.fill(0); v.fill(0); maxEta.fill(0); } },
    step() { if (mode === 'poster') return; const n = Math.round(6 * P.speed); for (let k = 0; k < n; k++) step(5); draw(); const cm = coastMax(); if (arrival < 0 && cm > 0.15) arrival = t; },
    readouts: () => { let off = 0; for (let y = 0; y < NY; y++) for (let x = 0; x < NX * 0.55; x++) off = Math.max(off, Math.abs(eta[y * NX + x])); return [
      ['Time since quake', `${fmt(t / 60, 0)} min`],
      ['Speed in 4 km deep water', `${fmt(Math.sqrt(G * 4000) * 3.6, 0)} km/h`],
      ['Speed in 50 m of water', `${fmt(Math.sqrt(G * 50) * 3.6, 0)} km/h`],
      ['Wave height offshore now', `${fmt(off, 2)} m`],
      ['Highest at the coast so far', `${fmt(coastMax(), 2)} m`],
      ['Reached the coast', arrival < 0 ? 'not yet' : `after ${fmt(arrival / 60, 0)} min`],
    ]; },
  });
}
