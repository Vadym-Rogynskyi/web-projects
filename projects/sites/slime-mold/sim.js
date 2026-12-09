// Slime Mould — Physarum polycephalum modelled as tens of thousands of agents that follow and
// lay a chemical trail. Fed with oat flakes placed like cities, they grow a network between them.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

const CITIES = [[0.5, 0.52], [0.36, 0.42], [0.62, 0.34], [0.72, 0.58], [0.55, 0.75], [0.3, 0.66], [0.2, 0.32], [0.46, 0.2], [0.84, 0.4], [0.78, 0.8], [0.16, 0.5], [0.4, 0.88]];
export async function create(canvas, { params, mode }) {
  const P = { angle: 0.6, turn: 0.45, decay: 0.92, speed: 1, ...params };
  const S = mode === 'embed' ? 200 : 256, NA = mode === 'embed' ? 22000 : 36000;
  let trail = new Float32Array(S * S), tmp = new Float32Array(S * S);
  const ax = new Float32Array(NA), ay = new Float32Array(NA), ah = new Float32Array(NA);
  let foods = CITIES.map(([x, y]) => [x * S, y * S]);
  function reset() { trail.fill(0); for (let i = 0; i < NA; i++) { const a = Math.random() * 6.283, r = Math.random() * 6; ax[i] = S * 0.5 + Math.cos(a) * r; ay[i] = S * 0.52 + Math.sin(a) * r; ah[i] = a; } }
  const at = (x, y) => trail[((((y | 0) % S) + S) % S) * S + ((((x | 0) % S) + S) % S)];
  function step() {
    const SA = P.angle, RA = P.turn, SO = 9;
    for (let i = 0; i < NA; i++) {
      const h = ah[i], x = ax[i], y = ay[i];
      const f = at(x + Math.cos(h) * SO, y + Math.sin(h) * SO), l = at(x + Math.cos(h - SA) * SO, y + Math.sin(h - SA) * SO), r = at(x + Math.cos(h + SA) * SO, y + Math.sin(h + SA) * SO);
      if (f > l && f > r) { } else if (f < l && f < r) ah[i] += (Math.random() < 0.5 ? -1 : 1) * RA; else if (l > r) ah[i] -= RA; else if (r > l) ah[i] += RA;
      let nx = x + Math.cos(ah[i]) * P.speed, ny = y + Math.sin(ah[i]) * P.speed;
      if (nx < 1 || nx > S - 2 || ny < 1 || ny > S - 2) { ah[i] = Math.random() * 6.283; nx = x; ny = y; }
      ax[i] = nx; ay[i] = ny; trail[(ny | 0) * S + (nx | 0)] += 1;
    }
    for (const [fx, fy] of foods) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) trail[((fy | 0) + dy) * S + (fx | 0) + dx] += 6;
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; tmp[i] = (trail[i] * 4 + trail[i - 1] + trail[i + 1] + trail[i - S] + trail[i + S]) / 8 * P.decay; }
    [trail, tmp] = [tmp, trail];
  }
  const st = stage(canvas, mode, { clear: 0x0b0a06, cam: { radius: 9.5, posterRadius: 7.6, phi: 0.72, theta: 0.3, auto: 0.02 }, hemi: [0xfff3d6, 0x2a2210, 0.9], sun: [0xfff6e0, 1.6, 4, 8, 3] });
  const { scene } = st;
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.25, 96, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xe8f2ff, transmission: 0.8, transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide })); dish.position.y = 0.06; scene.add(dish);
  const agar = new THREE.Mesh(new THREE.CircleGeometry(5.4, 96), new THREE.MeshStandardMaterial({ color: 0x2a2416, roughness: 0.6 })); agar.rotation.x = -Math.PI / 2; agar.position.y = -0.01; scene.add(agar);
  const tex = new Uint8Array(S * S * 4), dt = new THREE.DataTexture(tex, S, S, THREE.RGBAFormat); dt.magFilter = dt.minFilter = THREE.LinearFilter; dt.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(7.4, 7.4, 128, 128); geo.rotateX(-Math.PI / 2);
  const slime = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: dt, transparent: true, roughness: 0.4, depthWrite: false })); slime.position.y = 0.01; scene.add(slime);
  const oatMat = new THREE.MeshStandardMaterial({ color: 0xd9c08a, roughness: 0.9 }); const oats = new THREE.Group(); scene.add(oats);
  function placeOats() { oats.clear(); for (const [fx, fy] of foods) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 7), oatMat); o.position.set((fx / S - 0.5) * 7.4, 0.04, (fy / S - 0.5) * 7.4); o.rotation.y = Math.random() * 3; oats.add(o); } }
  let mx = 1;
  function paint() {
    let m = 0; for (let i = 0; i < S * S; i++) if (trail[i] > m) m = trail[i]; mx = mx * 0.95 + m * 0.05;
    const p = geo.attributes.position.array;
    for (let i = 0; i < S * S; i++) {
      const v = Math.min(1, Math.pow(trail[i] / (mx * 0.35 + 1e-6), 0.6)), o = i * 4;
      tex[o] = 255 * Math.min(1, 0.4 + v); tex[o + 1] = 210 * v + 30 * v * v; tex[o + 2] = 20 * v; tex[o + 3] = 255 * Math.min(1, v * 1.3);
    }
    for (let k = 0; k < p.length; k += 3) { const gx = Math.min(S - 1, Math.max(0, ((p[k] / 7.4 + 0.5) * S) | 0)), gy = Math.min(S - 1, Math.max(0, ((p[k + 2] / 7.4 + 0.5) * S) | 0)); p[k + 1] = Math.min(1, trail[gy * S + gx] / (mx + 1e-6)) * 0.12; }
    // texture row 0 is the bottom of the plane; flip v so the trail lines up with the oats
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); dt.needsUpdate = true;
  }
  dt.flipY = false; { const uv = geo.attributes.uv.array; for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i]; }
  reset(); placeOats();
  for (let k = 0; k < (mode === 'poster' ? 700 : 260); k++) step();
  paint();
  let iter = 0;
  return sim({
    st, P,
    action(a) {
      if (a === 'reset') reset();
      if (a === 'shuffle') { foods = Array.from({ length: 10 }, () => { const r = Math.sqrt(Math.random()) * S * 0.38, t = Math.random() * 6.283; return [S / 2 + Math.cos(t) * r, S / 2 + Math.sin(t) * r]; }); placeOats(); reset(); }
      if (a === 'cities') { foods = CITIES.map(([x, y]) => [x * S, y * S]); placeOats(); reset(); }
    },
    step() { if (mode === 'poster') return; step(); if (++iter % 2 === 0) paint(); },
    readouts: () => [
      ['Agents', NA.toLocaleString('en-US')],
      ['Food sources', String(foods.length)],
      ['Sensor angle', fmt(P.angle * 57.3, 0) + '°'],
      ['Trail kept per tick', fmt(P.decay * 100, 0) + '%'],
      ['Steps run', iter.toLocaleString('en-US')],
    ],
  });
}
