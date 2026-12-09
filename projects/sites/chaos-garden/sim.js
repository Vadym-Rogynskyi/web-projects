// Chaos Garden — thousands of particles flowing on strange attractors, plus two "twin" particles
// that start a billionth apart to show sensitive dependence on initial conditions.
import * as THREE from 'three';
import { orbit, renderer, glowTexture } from '../kit/orbit.js';

const SYSTEMS = [
  { name: 'Lorenz', scale: 0.12, center: [0, 0, 25], dt: 0.006, f: (p, k) => { const [x, y, z] = p; return [10 * (y - x), x * (k - z) - y, x * y - (8 / 3) * z]; }, kname: 'ρ', k: 28, krange: [10, 60] },
  { name: 'Aizawa', scale: 1.6, center: [0, 0, 0.6], dt: 0.01, f: (p, k) => { const [x, y, z] = p, a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, f = 0.1; return [(z - b) * x - d * y, d * x + (z - b) * y, c + a * z - z ** 3 / 3 - (x * x + y * y) * (1 + e * z) + f * z * x ** 3]; }, kname: '—', k: 0, krange: [0, 1] },
  { name: 'Thomas', scale: 0.55, center: [0, 0, 0], dt: 0.05, f: (p, k) => { const [x, y, z] = p; return [Math.sin(y) - k * x, Math.sin(z) - k * y, Math.sin(x) - k * z]; }, kname: 'b', k: 0.19, krange: [0.1, 0.32] },
  { name: 'Halvorsen', scale: 0.22, center: [-1.5, -1.5, -1.5], dt: 0.006, f: (p, k) => { const [x, y, z] = p, a = k; return [-a * x - 4 * y - 4 * z - y * y, -a * y - 4 * z - 4 * x - z * z, -a * z - 4 * x - 4 * y - x * x]; }, kname: 'a', k: 1.89, krange: [1.4, 2.2] },
  { name: 'Rössler', scale: 0.16, center: [0, 0, 4], dt: 0.02, f: (p, k) => { const [x, y, z] = p; return [-y - z, x + 0.2 * y, 0.2 + z * (x - k)]; }, kname: 'c', k: 5.7, krange: [3, 12] },
];

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x050308 });
  R.autoClear = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const ctl = orbit(cam, { radius: 7, phi: 1.3, theta: 0, auto: 0.1 });
  const fade = new THREE.Scene(), fcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fadeMat = new THREE.MeshBasicMaterial({ color: 0x050308, transparent: true, opacity: 0.08, depthWrite: false });
  fade.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMat));
  const P = { ...params };
  let sys = SYSTEMS[Math.round(P.system) % SYSTEMS.length], k = sys.k;
  const N = mode === 'embed' ? 2500 : 6000;
  const state = new Float64Array(N * 3), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tex = glowTexture(THREE);
  const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.05, map: tex, vertexColors: true, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(cloud);
  // twins
  const twinGeo = new THREE.BufferGeometry(); const twinPos = new Float32Array(6); twinGeo.setAttribute('position', new THREE.BufferAttribute(twinPos, 3));
  twinGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 0.35, 0.3, 0.3, 0.8, 1]), 3));
  const twins = new THREE.Points(twinGeo, new THREE.PointsMaterial({ size: 0.5, map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(twins);
  let A = [0, 0, 0], B = [0, 0, 0], twinT = 0, sep = 1e-9, doubling = null;
  const trailN = 900; const trailA = [], trailB = [];
  const tg = (c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(trailN * 3), 3)); g.setDrawRange(0, 0); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })); scene.add(l); return l; };
  const lineA = tg(0xff5a4a), lineB = tg(0x4ad0ff);
  const cA = new THREE.Color(0xff3d9a), cB = new THREE.Color(0x46e0ff), cT = new THREE.Color();
  function seed() {
    const [cx, cy, cz] = sys.center;
    // spread particles along one long trajectory so the cloud fills the attractor at once
    let q = [cx + 0.1, cy + 0.1, cz + 0.1]; for (let w = 0; w < 2000; w++) q = rk(q, sys.dt);
    for (let i = 0; i < N; i++) { for (let s = 0; s < 3; s++) q = rk(q, sys.dt); state[i * 3] = q[0] + (Math.random() - 0.5) * 1e-3; state[i * 3 + 1] = q[1]; state[i * 3 + 2] = q[2]; }
    A = [state[0], state[1], state[2]]; B = [A[0] + 1e-9, A[1], A[2]]; twinT = 0; doubling = null; trailA.length = trailB.length = 0;
  }
  function rk(p, h) {
    const f = sys.f, k1 = f(p, k), p2 = p.map((v, i) => v + k1[i] * h / 2), k2 = f(p2, k), p3 = p.map((v, i) => v + k2[i] * h / 2), k3 = f(p3, k), p4 = p.map((v, i) => v + k3[i] * h), k4 = f(p4, k);
    return p.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  function integrateAll(h) {
    const f = sys.f, p = [0, 0, 0];
    for (let i = 0; i < N; i++) {
      p[0] = state[i * 3]; p[1] = state[i * 3 + 1]; p[2] = state[i * 3 + 2];
      const d = f(p, k); // Euler is fine for the cloud
      state[i * 3] += d[0] * h; state[i * 3 + 1] += d[1] * h; state[i * 3 + 2] += d[2] * h;
      if (!isFinite(state[i * 3]) || Math.abs(state[i * 3]) > 1e3) { state[i * 3] = sys.center[0] + Math.random(); state[i * 3 + 1] = sys.center[1] + Math.random(); state[i * 3 + 2] = sys.center[2] + Math.random(); }
    }
  }
  const toView = (sx, sy, sz, out, o) => { const s = sys.scale, [cx, cy, cz] = sys.center; out[o] = (sx - cx) * s; out[o + 1] = (sz - cz) * s; out[o + 2] = (sy - cy) * s; };
  seed();
  function setSystem(i) { sys = SYSTEMS[i % SYSTEMS.length]; k = sys.k; P.k = 0.5; seed(); R.clear(); }
  let first = true;
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); first = true; },
    set(key, v) { P[key] = v; if (key === 'system') setSystem(Math.round(v)); if (key === 'k') k = sys.krange[0] + v * (sys.krange[1] - sys.krange[0]); if (key === 'trail') fadeMat.opacity = 0.25 - v * 0.23; },
    action(a) { if (a === 'twins') { A = [state[0], state[1], state[2]]; B = [A[0] + 1e-9, A[1], A[2]]; twinT = 0; doubling = null; trailA.length = trailB.length = 0; } if (a === 'next') { P.system = (Math.round(P.system) + 1) % SYSTEMS.length; setSystem(P.system); } },
    pointer: (x, y, d, kk) => ctl.pointer(x, y, d, kk), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      const sub = Math.max(1, Math.round(P.speed * 3));
      for (let s = 0; s < sub; s++) { integrateAll(sys.dt); A = rk(A, sys.dt); B = rk(B, sys.dt); twinT += sys.dt; }
      sep = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
      if (doubling === null && sep > 1e-3) doubling = twinT;
      let zmin = Infinity, zmax = -Infinity;
      for (let i = 0; i < N; i++) { toView(state[i * 3], state[i * 3 + 1], state[i * 3 + 2], pos, i * 3); zmin = Math.min(zmin, pos[i * 3 + 1]); zmax = Math.max(zmax, pos[i * 3 + 1]); }
      for (let i = 0; i < N; i++) { const q = (pos[i * 3 + 1] - zmin) / (zmax - zmin + 1e-6); cT.copy(cA).lerp(cB, q); col[i * 3] = cT.r; col[i * 3 + 1] = cT.g; col[i * 3 + 2] = cT.b; }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      toView(A[0], A[1], A[2], twinPos, 0); toView(B[0], B[1], B[2], twinPos, 3); twinGeo.attributes.position.needsUpdate = true;
      trailA.push([twinPos[0], twinPos[1], twinPos[2]]); trailB.push([twinPos[3], twinPos[4], twinPos[5]]);
      if (trailA.length > trailN) { trailA.shift(); trailB.shift(); }
      for (const [tr, ln] of [[trailA, lineA], [trailB, lineB]]) { const arr = ln.geometry.attributes.position.array; tr.forEach((p, i) => { arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2]; }); ln.geometry.setDrawRange(0, tr.length); ln.geometry.attributes.position.needsUpdate = true; ln.geometry.computeBoundingSphere(); }
      ctl.update(dt);
      if (first) { R.clear(); first = false; } else R.render(fade, fcam);
      R.clearDepth(); R.render(scene, cam);
    },
    readouts: () => [
      ['Attractor', sys.name], ['Parameter', sys.kname === '—' ? 'fixed' : `${sys.kname} = ${k.toFixed(2)}`],
      ['Particles', N], ['Twin gap', sep < 1e-3 ? sep.toExponential(1) : sep.toFixed(2)],
      ['Gap ×10⁶ after', doubling === null ? 'waiting…' : doubling.toFixed(1) + ' time units'], ['Twin clock', twinT.toFixed(1)],
    ],
  };
}
