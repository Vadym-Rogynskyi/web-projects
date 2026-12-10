// Coastline Paradox — measure a rugged coast with a ruler and the answer depends on the ruler: shorter rulers
// follow more nooks, so the length keeps growing. Lewis Fry Richardson found the length scales as L ∝ s^(1−D),
// and Mandelbrot called D the fractal dimension (about 1.25 for Britain's west coast). This coast is generated
// fractally with a roughness you choose; the log–log plot estimates D from your own measurements.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { rough: 0.42, ruler: 3, seed: 3, ...params };
  const st = stage(canvas, mode, { clear: 0x081420, cam: { radius: 72, posterRadius: 64, phi: 0.55, theta: 0.0, target: [6, 0, -8], auto: 0.0 }, hemi: [0xdfefff, 0x203040, 1.2], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; let coast = [], land = null, walk = null, marks = null, results = [];
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ color: 0x1a5a8a, roughness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.05; scene.add(sea);
  const pn = panel(1.2, 0.9, 640); scene.add(st.cam); st.cam.add(pn); pn.position.set(0.72, 0.62, -3.2);
  function gen() { let sd = (Math.round(P.seed) * 2654435761) >>> 0; const r = () => { sd = (sd + 0x6D2B79F5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) / 4294967296) - 0.5; }; let pts = [[-24, 0], [24, 0]];
    for (let lv = 0; lv < 10; lv++) { const nx = []; for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); const off = r() * 2 * P.rough * L * (lv === 0 ? 0.5 : 1); nx.push(pts[i], [(x1 + x2) / 2 - dy / L * off, (y1 + y2) / 2 + dx / L * off]); } nx.push(pts[pts.length - 1]); pts = nx; }
    coast = pts; if (land) scene.remove(land); const sh = new THREE.Shape(); sh.moveTo(-24, -30); coast.forEach(([x, y]) => sh.lineTo(x, y)); sh.lineTo(24, -30); sh.lineTo(-24, -30);
    land = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 1.2, 0), new THREE.MeshStandardMaterial({ color: 0x5a8a4a, roughness: 0.9 })); land.scale.z = -1; scene.add(land); results = []; measure(); }
  function divider(s) { const out = [coast[0]]; let cur = coast[0], i = 0; while (i < coast.length - 1) { let j = i + 1, found = false; for (; j < coast.length; j++) { if (Math.hypot(coast[j][0] - cur[0], coast[j][1] - cur[1]) >= s) { found = true; break; } } if (!found) break;
      const a = coast[j - 1], b = coast[j]; let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; const p = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (Math.hypot(p[0] - cur[0], p[1] - cur[1]) < s) lo = m; else hi = m; } cur = [a[0] + (b[0] - a[0]) * hi, a[1] + (b[1] - a[1]) * hi]; out.push(cur); i = j - 1; } const last = coast[coast.length - 1]; return { pts: out, len: (out.length - 1) * s + Math.hypot(last[0] - cur[0], last[1] - cur[1]) }; }
  function measure() { const s = P.ruler; const r = divider(s); if (walk) scene.remove(walk, marks); walk = new THREE.Line(new THREE.BufferGeometry().setFromPoints(r.pts.map(([x, y]) => new THREE.Vector3(x, 1.4, -y))), new THREE.LineBasicMaterial({ color: 0xffd23a })); scene.add(walk);
    marks = new THREE.InstancedMesh(new THREE.SphereGeometry(Math.min(0.35, 0.12 + s * 0.03), 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3b5a }), r.pts.length); r.pts.forEach(([x, y], i) => marks.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 1.4, -y))); scene.add(marks);
    if (!results.some((q) => Math.abs(q[0] - s) < 1e-6)) results.push([s, r.len]); results.sort((a, b) => a[0] - b[0]); last = r; plot(); }
  let last = null;
  function fitD() { if (results.length < 2) return null; const X = results.map((q) => Math.log(q[0])), Y = results.map((q) => Math.log(q[1])); const n = X.length, mx = X.reduce((a, b) => a + b) / n, my = Y.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0; X.forEach((x, i) => { sxy += (x - mx) * (Y[i] - my); sxx += (x - mx) ** 2; }); return 1 - sxy / sxx; }
  function plot() { const g = pn.ctx, W = pn.cw, H = pn.ch; g.fillStyle = 'rgba(8,20,32,0.92)'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8f0ff'; g.font = '600 26px Inter, sans-serif'; g.fillText('Measured length vs ruler (log–log)', 20, 38);
    const x0 = 70, y0 = H - 60, w = W - 100, h = H - 120; g.strokeStyle = '#4a6a8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - h); g.lineTo(x0, y0); g.lineTo(x0 + w, y0); g.stroke(); g.font = '20px Inter, sans-serif'; g.fillText('ruler length →', x0 + w - 140, y0 + 36); g.save(); g.translate(26, y0 - h / 2 + 60); g.rotate(-Math.PI / 2); g.fillText('coast length →', 0, 0); g.restore();
    const lx = (s) => x0 + (Math.log(s) - Math.log(0.2)) / (Math.log(12) - Math.log(0.2)) * w, ly = (L) => y0 - (Math.log(L) - Math.log(40)) / (Math.log(600) - Math.log(40)) * h;
    g.fillStyle = '#ffd23a'; results.forEach(([s, L]) => { g.beginPath(); g.arc(lx(s), ly(L), 8, 0, 7); g.fill(); g.fillStyle = '#c8d8e8'; g.fillText(fmt(L, 0), lx(s) + 10, ly(L) - 10); g.fillStyle = '#ffd23a'; }); pn.refresh(); }
  gen(); if (mode === 'poster') { [8, 4, 2, 1, 0.5].forEach((s) => { P.ruler = s; measure(); }); }
  return sim({ st, P, set(k) { if (k === 'rough' || k === 'seed') gen(); if (k === 'ruler') measure(); },
    action(a) { if (a === 'sweep') { [8, 4, 2, 1, 0.5, 0.3].forEach((s) => { P.ruler = s; measure(); }); } if (a === 'new') { P.seed = Math.round(P.seed) + 1; gen(); } if (a === 'smooth') { P.rough = 0.15; gen(); } if (a === 'rugged') { P.rough = 0.5; gen(); } if (a === 'clear') { results = []; measure(); } },
    readouts: () => { const D = fitD(); return [['Ruler length', fmt(P.ruler, 2) + ' units'], ['Steps of the ruler', String(last.pts.length - 1)], ['Measured coastline', fmt(last.len, 1) + ' units'], ['Straight-line distance', '48 units'], ['Fractal dimension D (fit)', D === null ? 'measure with 2+ rulers' : fmt(D, 2)]]; } });
}
