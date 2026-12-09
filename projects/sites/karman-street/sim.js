// Kármán Street — wind flowing past a mountainous island, computed live with a D2Q9 lattice
// Boltzmann fluid solver, and drawn as a satellite view of a stratocumulus cloud deck in 3D.
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

const EX = [0, 1, 0, -1, 0, 1, -1, -1, 1], EY = [0, 0, 1, 0, -1, 1, 1, -1, -1];
const W9 = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6];

export async function create(canvas, { params, mode }) {
  const P = { re: 110, speed: 4, view: 0, ...params };
  const NX = mode === 'embed' ? 260 : 320, NY = mode === 'embed' ? 104 : 128;
  const N = NX * NY, U0 = 0.1, RAD = Math.round(NY * 0.08), CX = Math.round(NX * 0.18), CY = Math.round(NY / 2);
  let f = new Float32Array(9 * N), g = new Float32Array(9 * N);
  const rho = new Float32Array(N), ux = new Float32Array(N), uy = new Float32Array(N), solid = new Uint8Array(N);
  let dye = new Float32Array(N), dye2 = new Float32Array(N);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    // island: an irregular blob (Guadalupe-like, a little longer north–south)
    const dx = x - CX, dy = (y - CY) / 1.15, a = Math.atan2(dy, dx);
    const rr = RAD * (1 + 0.12 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a));
    if (dx * dx + dy * dy < rr * rr) solid[y * NX + x] = 1;
  }
  function equil(i, r, u, v) {
    const k = i * 9, uu = u * u + v * v;
    for (let q = 0; q < 9; q++) { const eu = EX[q] * u + EY[q] * v; f[k + q] = W9[q] * r * (1 + 3 * eu + 4.5 * eu * eu - 1.5 * uu); }
  }
  let steps = 0;
  function reset() {
    for (let i = 0; i < N; i++) { const y = (i / NX) | 0; equil(i, 1, U0, 0.01 * U0 * Math.sin(2 * Math.PI * y / NY)); dye[i] = 0; }
    steps = 0; probe.length = 0;
  }
  // cloud deck streaming in from the left: cellular stratocumulus texture
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cells = Array.from({ length: 70 }, () => [rnd(), rnd(), 0.5 + rnd() * 0.5]);
  function inflowDye(y, t) {
    let v = 0.55;
    for (const [py, ph, a] of cells) { const d = Math.abs(y / NY - py); v += a * 0.25 * Math.max(0, 1 - d * 18) * (0.5 + 0.5 * Math.sin(t * 0.07 + ph * 40)); }
    return Math.min(1, v);
  }
  const probe = []; const PX = CX + RAD * 5, PY = CY;
  function step() {
    const nu = U0 * 2 * RAD / P.re, omega = 1 / (3 * nu + 0.5);
    // collide
    for (let i = 0; i < N; i++) {
      if (solid[i]) continue;
      const k = i * 9; let r = 0, u = 0, v = 0;
      for (let q = 0; q < 9; q++) { const fq = f[k + q]; r += fq; u += fq * EX[q]; v += fq * EY[q]; }
      u /= r; v /= r; rho[i] = r; ux[i] = u; uy[i] = v;
      const uu = 1.5 * (u * u + v * v);
      for (let q = 0; q < 9; q++) { const eu = EX[q] * u + EY[q] * v; f[k + q] += omega * (W9[q] * r * (1 + 3 * eu + 4.5 * eu * eu - uu) - f[k + q]); }
    }
    // stream (periodic top/bottom) with bounce-back on the island
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x, k = i * 9;
      if (solid[i]) continue;
      for (let q = 0; q < 9; q++) {
        let xn = x + EX[q], yn = y + EY[q];
        if (xn < 0 || xn >= NX) continue;
        yn = (yn + NY) % NY;
        const j = yn * NX + xn;
        if (solid[j]) g[k + OPP[q]] = f[k + q]; else g[j * 9 + q] = f[k + q];
      }
    }
    [f, g] = [g, f];
    // inflow (left): equilibrium wind; outflow (right): copy the neighbour column
    for (let y = 0; y < NY; y++) {
      const i0 = y * NX; equil(i0, 1, U0, 0);
      const iL = y * NX + NX - 1, iP = iL - 1; for (let q = 0; q < 9; q++) f[iL * 9 + q] = f[iP * 9 + q];
    }
    steps++;
    if (steps % 2 === 0) { probe.push(uy[PY * NX + PX]); if (probe.length > 4000) probe.shift(); }
  }
  function advectDye(t) {
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x;
      if (solid[i]) { dye2[i] = 0; continue; }
      if (x < 2) { dye2[i] = inflowDye(y, t); continue; }
      const k = P.speed; // semi-Lagrangian back-trace over the steps taken this frame
      let sx = x - ux[i] * k, sy = y - uy[i] * k;
      sx = Math.max(0, Math.min(NX - 1.001, sx)); sy = ((sy % NY) + NY) % NY;
      const x0 = sx | 0, y0 = sy | 0, x1 = x0 + 1, y1 = (y0 + 1) % NY, fx = sx - x0, fy = sy - y0;
      const d = (dye[y0 * NX + x0] * (1 - fx) + dye[y0 * NX + x1] * fx) * (1 - fy) + (dye[y1 * NX + x0] * (1 - fx) + dye[y1 * NX + x1] * fx) * fy;
      dye2[i] = d * 0.9994;
    }
    [dye, dye2] = [dye2, dye];
  }
  // shedding frequency from zero crossings of the cross-stream velocity behind the island
  function strouhal() {
    if (probe.length < 600) return NaN;
    const m = probe.reduce((a, b) => a + b, 0) / probe.length; let first = -1, last = -1, n = 0;
    for (let i = 1; i < probe.length; i++) if (probe[i - 1] - m < 0 && probe[i] - m >= 0) { if (first < 0) first = i; last = i; n++; }
    if (n < 3) return NaN;
    const period = (last - first) / (n - 1) * 2; // lattice steps
    return (2 * RAD) / (period * U0);
  }

  // --- 3D scene ---
  const R = renderer(THREE, canvas, { clear: 0x020812 });
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x020812, 30, 90);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 30 : mode === 'embed' ? 38 : 34, phi: mode === 'poster' ? 0.5 : 0.6, theta: 0.12, target: [0, 0, 1], auto: 0.015, min: 8, max: 60 });
  scene.add(new THREE.HemisphereLight(0xdbe9ff, 0x0a1a2a, 1.1));
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.6); sun.position.set(-20, 25, 10); scene.add(sun);
  const SW = 32, SH = SW * NY / NX;
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(SW * 1.8, SH * 3), new THREE.MeshStandardMaterial({ color: 0x0a2a4c, roughness: 0.45, metalness: 0.2 }));
  ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.6; scene.add(ocean);
  const tex = new Uint8Array(N * 4);
  const dataTex = new THREE.DataTexture(tex, NX, NY, THREE.RGBAFormat); dataTex.magFilter = THREE.LinearFilter; dataTex.minFilter = THREE.LinearFilter; dataTex.colorSpace = THREE.SRGBColorSpace;
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({ map: dataTex, transparent: true, roughness: 0.95, depthWrite: false }));
  deck.rotation.x = -Math.PI / 2; deck.position.y = 0.35; scene.add(deck);
  // island mesh: a rugged cone poking through the cloud deck
  const ix = (CX / NX - 0.5) * SW, iz = (CY / NY - 0.5) * SH, ir = RAD / NX * SW;
  const islG = new THREE.ConeGeometry(ir * 1.05, 2.6, 48, 10, true); const ip = islG.attributes.position;
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i), a = Math.atan2(z, x);
    const s = 1 + 0.12 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a) + 0.05 * Math.sin(13 * a + y * 3);
    ip.setXYZ(i, x * s, y + 0.15 * Math.sin(7 * a) * (y + 1.3) / 2.6, z * s * 1.15);
  }
  islG.computeVertexNormals();
  const island = new THREE.Mesh(islG, new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 1, flatShading: true }));
  island.position.set(ix, 0.7, iz); scene.add(island);
  const wakeArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-SW / 2 - 2.5, 0.6, -SH / 2 + 1), 3.2, 0x7fd3ff, 0.7, 0.4); scene.add(wakeArrow);

  function paint() {
    const vort = P.view >= 0.5;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x, o = ((NY - 1 - y) * NX + x) * 4;
      if (solid[i]) { tex[o + 3] = 0; continue; }
      if (vort) {
        const xr = Math.min(NX - 1, x + 1), xl = Math.max(0, x - 1), yu = (y + 1) % NY, yd = (y - 1 + NY) % NY;
        const w = (uy[y * NX + xr] - uy[y * NX + xl]) - (ux[yu * NX + x] - ux[yd * NX + x]);
        const s = Math.max(-1, Math.min(1, w * 25));
        tex[o] = s > 0 ? 255 : 255 * (1 + s); tex[o + 1] = 255 * (1 - Math.abs(s) * 0.6); tex[o + 2] = s < 0 ? 255 : 255 * (1 - s);
        tex[o + 3] = 40 + Math.abs(s) * 215;
      } else {
        const d = dye[i], c = Math.pow(Math.min(1, d), 1.4);
        // cloud: bright tops, slightly blue-grey in thin areas
        tex[o] = 150 + 105 * c; tex[o + 1] = 160 + 95 * c; tex[o + 2] = 178 + 77 * c; tex[o + 3] = Math.min(255, 255 * Math.pow(c, 0.8) * 1.05);
      }
    }
    dataTex.needsUpdate = true;
  }
  reset();
  // pre-spin so a street is already shedding when the page opens
  const pre = mode === 'poster' ? 9000 : mode === 'embed' ? 2600 : 3600;
  for (let s = 0; s < pre; s++) { step(); if (s % P.speed === 0) advectDye(s / 20); }
  let simClock = pre / 20;
  paint();
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'speed') P.speed = Math.max(1, Math.round(v)); },
    action(a) {
      if (a === 'reset') { reset(); }
      if (a === 'kick') { for (let y = CY - RAD * 2; y < CY + RAD * 2; y++) for (let x = CX + RAD; x < CX + RAD * 3; x++) { const i = ((y + NY) % NY) * NX + x; equil(i, 1, U0, 0.06); } }
      if (a === 'view') P.view = P.view >= 0.5 ? 0 : 1;
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      if (mode !== 'poster') {
        const n = Math.max(1, Math.round(P.speed));
        for (let s = 0; s < n; s++) step();
        simClock += n / 20; advectDye(simClock); paint();
      }
      ctl.update(dt); R.render(scene, cam);
    },
    readouts() {
      const st = strouhal();
      const hours = isNaN(st) ? NaN : 35000 / (st * 10) / 3600; // Guadalupe ~35 km wide, 10 m/s wind
      return [
        ['Reynolds number (model)', Math.round(P.re).toString()],
        ['Strouhal number', isNaN(st) ? 'measuring…' : st.toFixed(3)],
        ['Lattice steps', steps.toLocaleString('en-US')],
        ['At Guadalupe scale', isNaN(hours) ? '—' : `one vortex pair every ~${hours.toFixed(1)} h`],
        ['View', P.view >= 0.5 ? 'Spin (red and blue = opposite)' : 'Cloud deck'],
      ];
    },
  };
}
