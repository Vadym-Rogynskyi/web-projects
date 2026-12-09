// Double Slit — a wave equation solved live on a grid. Waves pour through two slits, overlap and
// make bands of loud and quiet; single "photons" land on the screen one by one and slowly draw the same bands.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { lambda: 14, sep: 34, slits: 2, speed: 2, ...params };
  const NX = mode === 'embed' ? 200 : 240, NY = mode === 'embed' ? 134 : 160, WX = Math.round(NX * 0.33), SX = NX - 8;
  let u = new Float32Array(NX * NY), up = new Float32Array(NX * NY), un = new Float32Array(NX * NY);
  const I = new Float32Array(NY), damp = new Float32Array(NX * NY), wall = new Uint8Array(NX * NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const m = Math.min(x, NX - 1 - x, y, NY - 1 - y); damp[y * NX + x] = m < 14 ? 1 - Math.pow((14 - m) / 14, 2) * 0.12 : 1; }
  function buildWall() {
    wall.fill(0); const c = NY / 2, half = 3;
    for (let y = 0; y < NY; y++) {
      const open = P.slits >= 1.5 ? (Math.abs(y - (c - P.sep / 2)) <= half || Math.abs(y - (c + P.sep / 2)) <= half) : Math.abs(y - c) <= half;
      if (!open) for (let x = WX; x < WX + 3; x++) wall[y * NX + x] = 1;
    }
    I.fill(0); hits = 0;
  }
  let t = 0, hits = 0;
  function step() {
    const c2 = 0.24, w = 2 * Math.PI * 0.5 / P.lambda;
    for (let y = 1; y < NY - 1; y++) for (let x = 1; x < NX - 1; x++) {
      const i = y * NX + x; if (wall[i]) { un[i] = 0; continue; }
      un[i] = (2 * u[i] - up[i] + c2 * (u[i - 1] + u[i + 1] + u[i - NX] + u[i + NX] - 4 * u[i])) * damp[i];
    }
    for (let y = 1; y < NY - 1; y++) un[y * NX + 16] += Math.sin(w * t) * 0.15; // a plane-wave source line
    [up, u, un] = [u, un, up]; t++;
    if (t > NX * 3) for (let y = 0; y < NY; y++) { const v = u[y * NX + SX]; I[y] = I[y] * 0.995 + v * v * 0.005; }
  }
  const st = stage(canvas, mode, { clear: 0x05060d, cam: { radius: 130, posterRadius: 105, phi: 0.85, theta: -0.35, target: [35, 0, 0], auto: 0.015 }, hemi: [0xbfd0ff, 0x101020, 0.8], sun: [0xffffff, 1.4, -60, 120, 80] });
  const { scene } = st;
  const geo = new THREE.PlaneGeometry(NX, NY, NX - 1, NY - 1); geo.rotateX(-Math.PI / 2);
  const col = new Float32Array(NX * NY * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const surf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 })); surf.frustumCulled = false; scene.add(surf);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8a93a6, roughness: 0.5, metalness: 0.4 });
  const wallG = new THREE.Group(); scene.add(wallG);
  function drawWall() {
    wallG.clear(); let start = -1;
    for (let y = 0; y <= NY; y++) {
      const solid = y < NY && wall[y * NX + WX];
      if (solid && start < 0) start = y;
      if (!solid && start >= 0) { const h = y - start, m = new THREE.Mesh(new THREE.BoxGeometry(3, 10, h), wallMat); m.position.set(WX - NX / 2 + 1.5, 4, start + h / 2 - NY / 2); wallG.add(m); start = -1; }
    }
  }
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1, 16, NY), new THREE.MeshStandardMaterial({ color: 0x15182a, roughness: 0.8 })); screen.position.set(SX - NX / 2 + 3, 7, 0); scene.add(screen);
  const MAXH = 5000, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshBasicMaterial({ color: 0x9ff7ff }), MAXH); dots.count = 0; dots.frustumCulled = false; scene.add(dots);
  const m4 = new THREE.Matrix4(); const cA = new THREE.Color(0x0b1f5a), cB = new THREE.Color(0x1aa7ff), cC = new THREE.Color(0xfff1a8), tc = new THREE.Color();
  function draw() {
    const p = geo.attributes.position.array;
    for (let i = 0; i < NX * NY; i++) {
      const v = u[i]; p[i * 3 + 1] = wall[i] ? 0 : v * 3.2;
      const a = Math.min(1, Math.abs(v) * 3); (v >= 0 ? tc.copy(cA).lerp(cC, a) : tc.copy(cA).lerp(cB, a));
      col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  function photons(n) {
    let tot = 0; for (let y = 0; y < NY; y++) tot += I[y]; if (tot <= 0) return;
    for (let k = 0; k < n; k++) {
      let r = Math.random() * tot, y = 0; while (y < NY - 1 && (r -= I[y]) > 0) y++;
      const idx = hits % MAXH; m4.makeTranslation(SX - NX / 2 + 2.3, 1 + Math.random() * 13, y - NY / 2 + Math.random() - 0.5); dots.setMatrixAt(idx, m4); hits++;
    }
    dots.count = Math.min(hits, MAXH); dots.instanceMatrix.needsUpdate = true;
  }
  buildWall(); drawWall();
  const pre = mode === 'poster' ? NX * 5 : NX * 3.5; for (let k = 0; k < pre; k++) step();
  if (mode === 'poster') photons(2500);
  draw();
  const fringe = () => P.lambda * (SX - WX) / P.sep;
  return sim({
    st, P,
    set(k) { if (k === 'sep' || k === 'slits' || k === 'lambda') { buildWall(); drawWall(); dots.count = 0; } },
    action(a) { if (a === 'one') { P.slits = 1; buildWall(); drawWall(); dots.count = 0; } if (a === 'two') { P.slits = 2; buildWall(); drawWall(); dots.count = 0; } if (a === 'clear') { hits = 0; dots.count = 0; } },
    step() { if (mode === 'poster') return; for (let k = 0; k < Math.round(P.speed); k++) step(); draw(); photons(4); },
    readouts: () => [
      ['Slits', P.slits >= 1.5 ? 'Two' : 'One'],
      ['Wavelength', fmt(P.lambda, 0) + ' cells'],
      ['Slit separation', P.slits >= 1.5 ? fmt(P.sep, 0) + ' cells' : '—'],
      ['Predicted fringe spacing', P.slits >= 1.5 ? fmt(fringe(), 1) + ' cells' : 'No fringes (one slit)'],
      ['Photons detected', hits.toLocaleString('en-US')],
    ],
  });
}
