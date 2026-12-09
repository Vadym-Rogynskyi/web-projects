// Epicycles — any closed drawing can be rebuilt from circles spinning on circles. A discrete Fourier
// transform turns each shape into rotating arms; adding more arms sharpens the drawing.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

function shapes() {
  const S = {};
  S.heart = (t) => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];
  S.star = (t) => { const k = Math.floor(t / (2 * Math.PI) * 10), f = (t / (2 * Math.PI) * 10) % 1, r = (i) => (i % 2 ? 7 : 17), a = (i) => i / 10 * 2 * Math.PI - Math.PI / 2; const x0 = Math.cos(a(k)) * r(k), y0 = -Math.sin(a(k)) * r(k), x1 = Math.cos(a(k + 1)) * r(k + 1), y1 = -Math.sin(a(k + 1)) * r(k + 1); return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f]; };
  S.leaf = (t) => { const r = 4 + 9 * (1 + 0.9 * Math.cos(8 * t)) * (1 + 0.1 * Math.cos(24 * t)) * (0.9 + 0.1 * Math.cos(200 * t)) * (1 + Math.sin(t)) * 0.5; return [r * Math.cos(t), r * Math.sin(t) - 6]; };
  S.butterfly = (t) => { const r = Math.exp(Math.sin(t)) - 2 * Math.cos(4 * t) + Math.sin((2 * t - Math.PI) / 24) ** 5; return [r * Math.sin(t) * 4.5, r * Math.cos(t) * 4.5 - 2]; };
  S.square = (t) => { const s = 14, f = ((t / (2 * Math.PI)) * 4) % 4, k = Math.floor(f), g = f - k; return [[-s + 2 * s * g, s], [s, s - 2 * s * g], [s - 2 * s * g, -s], [-s, -s + 2 * s * g]][k]; };
  return S;
}
const NAMES = ['heart', 'star', 'leaf', 'butterfly', 'square'];
export async function create(canvas, { params, mode }) {
  const P = { terms: 40, speed: 1, shape: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x07060c, starsN: 600, starsR: 150, cam: { radius: 62, posterRadius: 50, phi: 1.15, theta: 0.25, target: [0, 0, 0], auto: 0.02 }, hemi: [0xffffff, 0x111122, 0.8] });
  const { scene } = st; const S = shapes(), M = 512;
  let coef = [];
  function dft() {
    const f = S[NAMES[Math.round(P.shape) % NAMES.length]], pts = Array.from({ length: M }, (_, i) => f(i / M * 2 * Math.PI));
    coef = [];
    for (let k = -M / 2; k < M / 2; k++) { let re = 0, im = 0; for (let n = 0; n < M; n++) { const a = -2 * Math.PI * k * n / M; re += pts[n][0] * Math.cos(a) - pts[n][1] * Math.sin(a); im += pts[n][0] * Math.sin(a) + pts[n][1] * Math.cos(a); } coef.push({ k, re: re / M, im: im / M, amp: Math.hypot(re, im) / M, ph: Math.atan2(im, re) }); }
    coef.sort((a, b) => b.amp - a.amp); target.geometry.setFromPoints(pts.map(([x, y]) => new THREE.Vector3(x, y, -0.5))); trail.length = 0;
  }
  const target = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x3a3550, transparent: true, opacity: 0.8 })); scene.add(target);
  const MAXC = 200, ringMat = new THREE.LineBasicMaterial({ color: 0x7c8cff, transparent: true, opacity: 0.55 }), armMat = new THREE.LineBasicMaterial({ color: 0xdfe4ff });
  const ringG = new THREE.BufferGeometry(); const ringPos = new Float32Array(MAXC * 64 * 2 * 3); ringG.setAttribute('position', new THREE.BufferAttribute(ringPos, 3)); const rings = new THREE.LineSegments(ringG, ringMat); rings.frustumCulled = false; scene.add(rings);
  const armG = new THREE.BufferGeometry(); const armPos = new Float32Array((MAXC + 1) * 3); armG.setAttribute('position', new THREE.BufferAttribute(armPos, 3)); const arms = new THREE.Line(armG, armMat); arms.frustumCulled = false; scene.add(arms);
  const pen = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff5c8a })); scene.add(pen);
  const TR = 900, trail = [], trG = new THREE.BufferGeometry(); trG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3)); trG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TR * 3), 3));
  const tr = new THREE.Line(trG, new THREE.LineBasicMaterial({ vertexColors: true })); tr.frustumCulled = false; scene.add(tr);
  let time = 0, err = 0;
  function frame() {
    const n = Math.min(Math.round(P.terms), coef.length, MAXC); let x = 0, y = 0, z = 0;
    armPos[0] = 0; armPos[1] = 0; armPos[2] = 0; let ri = 0;
    for (let j = 0; j < n; j++) {
      const c = coef[j], a = c.k * time + c.ph, depth = j * 0.08; // each arm a little in front: a 3D stack of circles
      for (let s = 0; s < 64; s++) { const a0 = s / 64 * 2 * Math.PI, a1 = (s + 1) / 64 * 2 * Math.PI; ringPos[ri++] = x + Math.cos(a0) * c.amp; ringPos[ri++] = y + Math.sin(a0) * c.amp; ringPos[ri++] = z; ringPos[ri++] = x + Math.cos(a1) * c.amp; ringPos[ri++] = y + Math.sin(a1) * c.amp; ringPos[ri++] = z; }
      x += Math.cos(a) * c.amp; y += Math.sin(a) * c.amp; z = depth; armPos[(j + 1) * 3] = x; armPos[(j + 1) * 3 + 1] = y; armPos[(j + 1) * 3 + 2] = z;
    }
    ringG.setDrawRange(0, n * 128); ringG.attributes.position.needsUpdate = true; armG.setDrawRange(0, n + 1); armG.attributes.position.needsUpdate = true;
    pen.position.set(x, y, z); trail.push([x, y, z]); if (trail.length > TR) trail.shift();
    const tp = trG.attributes.position.array, tc = trG.attributes.color.array;
    trail.forEach(([a, b, c2], i) => { tp[i * 3] = a; tp[i * 3 + 1] = b; tp[i * 3 + 2] = c2; const f = i / trail.length; tc[i * 3] = 1; tc[i * 3 + 1] = 0.35 + 0.5 * f; tc[i * 3 + 2] = 0.55 + 0.2 * f; });
    trG.setDrawRange(0, trail.length); trG.attributes.position.needsUpdate = true; trG.attributes.color.needsUpdate = true;
    let tot = 0, kept = 0; coef.forEach((c, j) => { tot += c.amp * c.amp; if (j < n) kept += c.amp * c.amp; }); err = Math.sqrt(Math.max(0, 1 - kept / tot));
  }
  dft();
  if (mode === 'poster') { P.terms = 60; for (let k = 0; k < 760; k++) { time += 2 * Math.PI / 760; frame(); } } else { for (let k = 0; k < 500; k++) { time += 2 * Math.PI / 500; frame(); } }
  return sim({
    st, P,
    set(k) { if (k === 'shape') dft(); if (k === 'terms') trail.length = 0; },
    action(a) { if (a === 'next') { P.shape = (Math.round(P.shape) + 1) % NAMES.length; dft(); } if (a === 'clear') trail.length = 0; },
    step(dt) { if (mode === 'poster') return; time += dt * 0.35 * P.speed; frame(); },
    readouts: () => [
      ['Shape', NAMES[Math.round(P.shape) % NAMES.length]],
      ['Circles used', String(Math.min(Math.round(P.terms), MAXC))],
      ['Biggest circle', fmt(coef[0]?.amp ?? 0, 1) + ' units'],
      ['Shape left out', fmt(err * 100, 1) + '% (RMS)'],
      ['Turns drawn', fmt(time / (2 * Math.PI), 1)],
    ],
  });
}
