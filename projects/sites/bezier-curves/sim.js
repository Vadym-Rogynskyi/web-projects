// Bézier curves and de Casteljau's algorithm. Control points P₀…Pₙ float in 3D. For a parameter t, connect them and
// split every segment at fraction t; repeat on the new points until one remains — that point is on the curve.
// The coloured scaffolding shows each level; the curve is B(t) = Σ C(n,i) tⁱ(1−t)ⁿ⁻ⁱ Pᵢ.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet, nodeSet } from '../kit/four.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { degree: 4, speed: 0.25, wobble: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0a0f, cam: { radius: 20, posterRadius: 16, phi: 1.1, theta: 0.5, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.4, 10, 14, 8] });
  const { scene } = st; const MAXD = 7, S = 160;
  const curve = edgeSet(S, 0.09, new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x443300 })), scaf = edgeSet(60, 0.03, new THREE.MeshBasicMaterial()), ctrl = nodeSet(8, 0.22, new THREE.MeshStandardMaterial({ color: 0xffffff })), mids = nodeSet(40, 0.11, new THREE.MeshBasicMaterial()), tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff5a7a }));
  scene.add(curve.mesh, scaf.mesh, ctrl.mesh, mids.mesh, tip); scene.add(new THREE.GridHelper(20, 20, 0x2a3040, 0x151a24)).position.y = -4;
  const pn = panel(2.2, 1.2, 512); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.7, -1.55, -7.5);
  const seeds = Array.from({ length: 8 }, (_, i) => [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28]);
  let T = 0, t = 0; const c = new THREE.Color(); const binom = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  function ctrlPts(n) { return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, s = seeds[i], w = P.wobble; return [-7 + 14 * u + w * Math.sin(T * 0.7 + s[0]) * 0.8, 3.5 * Math.sin(u * Math.PI * 1.7 + 0.4) + w * 1.6 * Math.sin(T * 0.5 + s[1]), 3 * Math.cos(u * Math.PI * 2.2) + w * 1.2 * Math.sin(T * 0.6 + s[2])]; }); }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function deCast(pts, t) { let L = pts; const levels = [pts]; while (L.length > 1) { const nx = []; for (let i = 0; i < L.length - 1; i++) nx.push(lerp(L[i], L[i + 1], t)); levels.push(nx); L = nx; } return levels; }
  function chart(n) { const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,10,20,0.8)'; g.fillRect(0, 0, W, H); for (let i = 0; i <= n; i++) { g.strokeStyle = `hsl(${i / (n + 1) * 300},80%,62%)`; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 60; k++) { const u = k / 60, b = binom(n, i) * Math.pow(u, i) * Math.pow(1 - u, n - i); const X = 12 + u * (W - 24), Y = H - 14 - b * (H - 50); k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(12 + t * (W - 24), 30); g.lineTo(12 + t * (W - 24), H - 10); g.stroke(); g.fillStyle = '#dfe6ff'; g.font = '600 22px Inter, sans-serif'; g.fillText('Bernstein weights', 12, 24); pn.refresh(); }
  function draw() {
    const n = Math.round(P.degree), C = ctrlPts(n); C.forEach((p, i) => ctrl.set(i, p)); ctrl.done(n + 1);
    const pts = []; for (let s = 0; s < S; s++) pts.push(deCast(C, s / (S - 1)).pop()[0]); for (let s = 0; s < S - 1; s++) curve.set(s, pts[s], pts[s + 1]); curve.done(Math.max(0, Math.floor((S - 1) * 1)));
    const lv = deCast(C, t); let e = 0, m = 0; lv.forEach((L, k) => { c.setHSL(0.55 - k / (n + 1) * 0.5, 0.8, 0.6); for (let i = 0; i < L.length - 1; i++) scaf.set(e++, L[i], L[i + 1], c.getHex()); if (k > 0) L.forEach((p) => mids.set(m++, p, 1, c.getHex())); }); scaf.done(e); mids.done(m); tip.position.set(...lv[lv.length - 1][0]); chart(n);
  }
  if (mode === 'poster') t = 0.42; draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster') { T += dt; t = 0.5 - 0.5 * Math.cos(T * P.speed * Math.PI); } draw(); },
    action(a) { if (a === 'quad') P.degree = 2; if (a === 'cubic') P.degree = 3; if (a === 'high') P.degree = 7; if (a === 'still') P.wobble = P.wobble ? 0 : 1; },
    readouts: () => { const n = Math.round(P.degree); return [['Degree n', String(n) + (n === 3 ? ' (cubic, as in fonts & SVG)' : n === 2 ? ' (quadratic, TrueType)' : '')], ['Control points', String(n + 1)], ['Parameter t', fmt(t, 3)], ['de Casteljau levels', String(n)], ['Endpoints', 'curve passes through P₀ and Pₙ only']]; } });
}
