// Erosion — a mountain range carved by rain. Thousands of simulated raindrops roll downhill, pick up
// sediment where they speed up and drop it where they slow down, cutting valleys and building fans.
import { stage, sim, THREE, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { rain: 1, hardness: 1, speed: 1, ...params };
  const N = mode === 'embed' ? 128 : 160, S = 120; const h = new Float32Array(N * N), h0 = new Float32Array(N * N);
  const r = rand(17);
  function terrain() { // a few octaves of value noise, ridged in the middle
    const grid = (f) => { const g = new Float32Array((f + 1) * (f + 1)); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, s = (t) => t * t * (3 - 2 * t), a = g[j * (f + 1) + i], b = g[j * (f + 1) + i + 1], c = g[(j + 1) * (f + 1) + i], d = g[(j + 1) * (f + 1) + i + 1]; return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v); }; };
    const o = [grid(3), grid(6), grid(12), grid(24)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / (N - 1) * 0.999, fy = y / (N - 1) * 0.999; let v = o[0](fx, fy) * 1 + o[1](fx, fy) * 0.5 + o[2](fx, fy) * 0.25 + o[3](fx, fy) * 0.12; const ridge = 1 - Math.abs(fx - 0.5) * 2; v = v * 0.6 + ridge * 0.8; h[y * N + x] = Math.max(0, v - 0.35) * 26; }
    h0.set(h);
  }
  let moved = 0, drops = 0;
  function drop() { // a single droplet (after the classic particle-based method)
    let x = 1 + r() * (N - 3), y = 1 + r() * (N - 3), dx = 0, dy = 0, sp = 1, water = 1, sed = 0;
    for (let life = 0; life < 60; life++) {
      const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = iy * N + ix;
      const gx = (h[i + 1] - h[i]) * (1 - fy) + (h[i + N + 1] - h[i + N]) * fy, gy = (h[i + N] - h[i]) * (1 - fx) + (h[i + N + 1] - h[i + 1]) * fx;
      dx = dx * 0.1 - gx * 0.9; dy = dy * 0.1 - gy * 0.9; const l = Math.hypot(dx, dy); if (l < 1e-6) break; dx /= l; dy /= l;
      const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx > N - 2 || ny > N - 2) break;
      const hOld = h[i] * (1 - fx) * (1 - fy) + h[i + 1] * fx * (1 - fy) + h[i + N] * (1 - fx) * fy + h[i + N + 1] * fx * fy;
      const j = (ny | 0) * N + (nx | 0), hNew = h[j], dh = hNew - hOld;
      const cap = Math.min(1.2, Math.max(-dh, 0.01) * sp * water * 4);
      if (sed > cap || dh > 0) { const dep = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3; sed -= dep; h[i] += dep * (1 - fx) * (1 - fy); h[i + 1] += dep * fx * (1 - fy); h[i + N] += dep * (1 - fx) * fy; h[i + N + 1] += dep * fx * fy; }
      else { const er = Math.min((cap - sed) * 0.3 / P.hardness, -dh * 0.5, 0.15); for (let ky = -1; ky <= 1; ky++) for (let kx = -1; kx <= 1; kx++) { const k = i + ky * N + kx, w = (kx === 0 && ky === 0) ? 0.36 : 0.08; h[k] -= er * w; } sed += er; moved += er; }
      sp = Math.min(3, Math.sqrt(Math.max(0, sp * sp + dh * -4))); water *= 0.98; x = nx; y = ny;
    }
    drops++;
  }
  const st = stage(canvas, mode, { clear: 0xb8d4e8, sky: [[0, '#6aa6d6'], [0.5, '#e2eef6'], [1, '#3a3428']], fog: [0xe2eef6, 150, 360], cam: { radius: 140, posterRadius: 112, phi: 0.92, theta: 0.6, auto: 0.015 }, hemi: [0xffffff, 0x3a3020, 0.9], sun: [0xfff2dc, 2.0, -60, 80, 30] });
  const { scene } = st;
  const geo = new THREE.PlaneGeometry(S, S, N - 1, N - 1); geo.rotateX(-Math.PI / 2); const col = new Float32Array(N * N * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false })); scene.add(land);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(S * 3, S * 3), new THREE.MeshStandardMaterial({ color: 0x3a7aa8, roughness: 0.2, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.4; scene.add(water);
  const c = new THREE.Color(), rock = new THREE.Color(0x8a7a68), grass = new THREE.Color(0x5f8a3a), sand = new THREE.Color(0xc8b07a), snowC = new THREE.Color(0xf4f6f8), cut = new THREE.Color(0x6a4a34);
  function draw() {
    const p = geo.attributes.position.array;
    for (let i = 0; i < N * N; i++) {
      const y = i / N | 0, x = i % N, k = (N - 1 - y) * N + x; p[i * 3 + 1] = h[k];
      const ht = h[k], d = h0[k] - h[k], sl = Math.abs(h[Math.min(N * N - 1, k + 1)] - ht) + Math.abs(h[Math.min(N * N - 1, k + N)] - ht);
      c.copy(ht < 1.2 ? sand : ht > 17 ? snowC : grass).lerp(rock, Math.min(1, sl * 0.5)); if (d > 0.2) c.lerp(cut, Math.min(0.7, d * 0.3)); if (d < -0.2) c.lerp(sand, Math.min(0.8, -d * 0.4));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  terrain(); for (let k = 0; k < (mode === 'poster' ? 140000 : 40000); k++) drop(); draw();
  return sim({
    st, P,
    action(a) { if (a === 'reset') { terrain(); moved = 0; drops = 0; draw(); } if (a === 'storm') { for (let k = 0; k < 20000; k++) drop(); draw(); } },
    step() { if (mode === 'poster') return; const n = Math.round(1500 * P.rain * P.speed); for (let k = 0; k < n; k++) drop(); draw(); },
    readouts: () => [
      ['Raindrops simulated', drops.toLocaleString('en-US')],
      ['Rock moved', fmt(moved, 0) + ' units'],
      ['Rain intensity', fmt(P.rain, 2) + '×'],
      ['Rock hardness', fmt(P.hardness, 2) + '×'],
    ],
  });
}
