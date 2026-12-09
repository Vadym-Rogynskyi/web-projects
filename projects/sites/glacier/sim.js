// Glacier — a valley glacier fed by snow above the equilibrium line and melting below it. Change the
// climate and the glacier slowly advances or retreats; ice flows downhill all the while.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { warming: 0, snow: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x9cc4e4, sky: [[0, '#4f8fc9'], [0.48, '#cfe4f4'], [0.52, '#e8f0f6'], [1, '#4a5560']], fog: [0xcfe4f4, 120, 380], cam: { radius: 230, posterRadius: 190, phi: 0.82, theta: 1.25, target: [0, 25, 0], auto: 0.015 }, hemi: [0xffffff, 0x50606a, 1.0], sun: [0xfff6e4, 2.0, -60, 90, 40] });
  const { scene } = st;
  // valley: falls from 3,000 m at the head (x = −100) to 1,200 m at the mouth (x = 100); 1 unit = 20 m horizontally, 1 unit = 20 m vertically ×3
  const NX = 140, NZ = 70, W = 220, D = 110;
  const bed = (x, z) => { const along = (100 - x) / 200; return 1200 / 60 + along * 1800 / 60 + Math.pow(Math.abs(z) / 22, 2) * 6 + Math.sin(x * 0.07 + z * 0.15) * 1.2 + Math.max(0, Math.abs(z) - 30) * 0.35; };
  const alt = (x) => 1200 + (100 - x) / 200 * 1800; // valley-floor altitude in metres
  const tg = new THREE.PlaneGeometry(W, D, NX, NZ); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position.array, c = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const h = bed(p[i], p[i + 2]); p[i + 1] = h; const col = new THREE.Color().setHSL(0.08, 0.1, 0.22 + Math.min(0.3, (h - 20) / 200)); if (h > 46) col.setHSL(0.58, 0.1, 0.92); else if (h < 30) col.setHSL(0.25, 0.25, 0.3); c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; } tg.setAttribute('color', new THREE.BufferAttribute(c, 3)); tg.computeVertexNormals(); }
  scene.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })));
  // ice: thickness along the flowline H(x); surface mesh follows bed + H with a parabolic cross-section
  const NF = 100, H = new Float32Array(NF), xs = Array.from({ length: NF }, (_, i) => -100 + i * 2);
  for (let i = 0; i < NF; i++) H[i] = i < 60 ? 6 * Math.sin(Math.PI * Math.min(1, (i + 6) / 66)) : 0;
  const ig = new THREE.PlaneGeometry(200, 44, NF - 1, 22); ig.rotateX(-Math.PI / 2); const ibase = ig.attributes.position.array.slice(); const icol = new Float32Array(ibase.length); ig.setAttribute('color', new THREE.BufferAttribute(icol, 3));
  const ice = new THREE.Mesh(ig, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.5, transparent: true, opacity: 0.96 })); scene.add(ice);
  const elaPlane = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: 0x5fb4ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); elaPlane.rotation.x = -Math.PI / 2; scene.add(elaPlane);
  // flow markers: stones carried on the ice
  const NS = 300, sp = new Float32Array(NS * 3), sx = new Float32Array(NS), sz = new Float32Array(NS); for (let i = 0; i < NS; i++) { sx[i] = -100 + Math.random() * 120; sz[i] = (Math.random() - 0.5) * 30; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stones = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x4a4038, size: 1.4 })); stones.frustumCulled = false; scene.add(stones);
  let years = 0, ela = 0, length = 0, balance = 0, uMax = 0;
  let L = 72; // glacier length in flowline steps (×2 units ×20 m)
  function physics(dt) { // length relaxes toward the steady state set by the equilibrium line; profile is the classic parabola H ∝ √(1 − x/L)
    ela = 2350 + P.warming * 150 - (P.snow - 1) * 200;
    const Leq = Math.max(4, Math.min(98, (3000 - ela) / 1800 * 200 * 1.05 / 2 * 1.9)), tau = 60; // response time ~60 years
    const prev = L; L += (Leq - L) * dt / tau; balance = (L - prev) / dt;
    const Hmax = 0.95 * Math.sqrt(L);
    for (let i = 0; i < NF; i++) H[i] = i < L ? Hmax * Math.sqrt(Math.max(0, 1 - i / L)) * Math.min(1, (i + 3) / 8) : 0;
    length = L * 2 * 20; uMax = 20 + 12 * Hmax; years += dt;
  }
  const cIce = new THREE.Color(0xdff4ff), cBlue = new THREE.Color(0x7fc4ec), cDirt = new THREE.Color(0x8a8278), c = new THREE.Color();
  function draw() {
    const p = ig.attributes.position.array;
    for (let i = 0; i < p.length / 3; i++) {
      const x = ibase[i * 3], z = ibase[i * 3 + 2], k = Math.min(NF - 1, Math.max(0, Math.round((x + 100) / 2))), h = H[k], w = 22 * Math.min(1, h / 3 + 0.2), cross = Math.max(0, 1 - (z / w) ** 2);
      const th = h * cross; p[i * 3 + 1] = bed(x, z) + (th > 0.05 ? th : -2); // hide where there's no ice
      c.copy(alt(x) > ela ? cIce : cBlue).lerp(cDirt, Math.max(0, 1 - h / 2) * 0.6); if (Math.sin(x * 1.3) > 0.94 && h > 2) c.lerp(new THREE.Color(0x3a6a90), 0.5); // crevasse bands
      icol[i * 3] = c.r; icol[i * 3 + 1] = c.g; icol[i * 3 + 2] = c.b;
    }
    ig.attributes.position.needsUpdate = true; ig.attributes.color.needsUpdate = true; ig.computeVertexNormals();
    elaPlane.position.y = (ela - 1200) / 60 + 20 - 0.0; elaPlane.position.x = 0;
    for (let i = 0; i < NS; i++) { const k = Math.min(NF - 1, Math.max(0, Math.round((sx[i] + 100) / 2))); const u = H[k] > 0.3 ? 0.08 * Math.min(1, H[k] / 8) : 0; sx[i] += u * 0.6; if (H[k] <= 0.3 || sx[i] > 100) { sx[i] = -100 + Math.random() * 40; } sp[i * 3] = sx[i]; sp[i * 3 + 1] = bed(sx[i], sz[i]) + H[k] * Math.max(0, 1 - (sz[i] / (22 * Math.min(1, H[k] / 3 + 0.2))) ** 2) + 0.3; sp[i * 3 + 2] = sz[i]; }
    sg.attributes.position.needsUpdate = true;
  }
  for (let k = 0; k < 600; k++) physics(0.5);
  draw();
  return sim({
    st, P,
    action(a) { if (a === 'warm') P.warming = 2; if (a === 'cold') P.warming = -1.5; if (a === 'today') { P.warming = 0; P.snow = 1; } },
    step(dt) { if (mode === 'poster') return; physics(dt * 8 * P.speed); draw(); },
    readouts: () => [
      ['Equilibrium line', fmt(ela, 0) + ' m'],
      ['Glacier length', fmt(length / 1000, 2) + ' km'],
      ['Net mass balance', balance > 0.01 ? 'Positive: advancing' : balance < -0.01 ? 'Negative: retreating' : 'In balance'],
      ['Typical ice speed', fmt(uMax, 0) + ' m per year'],
      ['Climate', P.warming > 0.2 ? `+${fmt(P.warming, 1)} °C warmer` : P.warming < -0.2 ? `${fmt(P.warming, 1)} °C colder` : 'Baseline'],
      ['Model years', fmt(years, 0)],
    ],
  });
}
