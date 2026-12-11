// Hyperbolic tilings {p, q}: regular p-gons, q meeting at each corner — possible only when (p−2)(q−2) > 4. Each pixel
// of the Poincaré disk is folded into one fundamental triangle by reflections (across lines through the centre and
// inversion in a geodesic circle); the number of folds colours it. The disk is wrapped onto a hemisphere, and a
// hyperbolic translation z → (z + t)/(1 + t̄z) slides the whole tiling without changing any tile.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { p: 7, q: 3, speed: 0.4, dome: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08070c, starsN: 500, starsR: 200, cam: { radius: 14, posterRadius: 10.5, phi: 0.75, theta: 0.3, auto: 0.03 }, hemi: [0xffffff, 0x222, 1.2], sun: [0xffffff, 1.0, 6, 14, 8] });
  const W = 300, cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d'); const img = g.createImageData(W, W); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const R0 = 4; const geo = new THREE.SphereGeometry(R0, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2); const uv = geo.attributes.uv, ps = geo.attributes.position;
  for (let i = 0; i < ps.count; i++) { const x = ps.getX(i) / R0, y = ps.getY(i) / R0, z = ps.getZ(i) / R0; uv.setXY(i, 0.5 + 0.5 * x / (1 + y), 0.5 - 0.5 * z / (1 + y)); }
  const dome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); st.scene.add(dome);
  const disk = new THREE.Mesh(new THREE.CircleGeometry(R0, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex })); disk.position.y = -0.02; st.scene.add(disk);
  const pal = [[244, 211, 107], [74, 106, 220], [232, 115, 90], [60, 190, 170], [200, 140, 242], [250, 250, 250]];
  let T = 0, ok = true, D = 0, r = 0, key = '';
  function render() {
    const p = Math.round(P.p), q = Math.round(P.q), a = Math.PI / p, b = Math.PI / q; ok = Math.cos(b) > Math.sin(a) + 1e-9 && (p - 2) * (q - 2) > 4;
    const d = img.data; if (!ok) { g.fillStyle = '#222'; g.fillRect(0, 0, W, W); g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText('(p−2)(q−2) must exceed 4', 20, W / 2); tex.needsUpdate = true; return; }
    D = 1 / Math.sqrt(1 - Math.sin(a) ** 2 / Math.cos(b) ** 2); r = D * Math.sin(a) / Math.cos(b); const ca = Math.cos(2 * a), sa = Math.sin(2 * a), tx = 0.6 * Math.sin(T), ty = 0.35 * Math.sin(T * 0.7), rot = T * 0.15;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; let x = (i + 0.5) / W * 2 - 1, y = 1 - (j + 0.5) / W * 2; if (x * x + y * y >= 1) { d[k] = d[k + 1] = d[k + 2] = 10; d[k + 3] = 255; continue; }
      // hyperbolic translation (z + t)/(1 + conj(t) z), then rotation
      { const nr = x + tx, ni = y + ty, dr = 1 + tx * x + ty * y, di = tx * y - ty * x, dd = dr * dr + di * di; x = (nr * dr + ni * di) / dd; y = (ni * dr - nr * di) / dd; const c = Math.cos(rot), s = Math.sin(rot); [x, y] = [x * c - y * s, x * s + y * c]; }
      let par = 0, inv = 0, edge = 9;
      for (let it = 0; it < 60; it++) { let th = Math.atan2(y, x); const kk = Math.floor(th / (2 * a)); if (kk) { const c = Math.cos(-2 * a * kk), s = Math.sin(-2 * a * kk); [x, y] = [x * c - y * s, x * s + y * c]; th = Math.atan2(y, x); }
        if (th > a) { const c = Math.cos(2 * a), s = Math.sin(2 * a); [x, y] = [x * c + y * s, x * s - y * c]; par++; }
        const dx = x - D, dist2 = dx * dx + y * y; if (dist2 < r * r) { const f = r * r / dist2; x = D + dx * f; y = y * f; par++; inv++; continue; } edge = Math.sqrt(dist2) - r; break; }
      const th2 = Math.atan2(y, x); const lineA = Math.min(Math.abs(Math.sin(th2)) , Math.abs(Math.sin(th2 - a))) * Math.hypot(x, y); const shade = edge < 0.012 ? 0.15 : 1; const c = pal[(inv % 5)]; const f = (par % 2 ? 0.78 : 1) * shade; d[k] = c[0] * f; d[k + 1] = c[1] * f; d[k + 2] = c[2] * f; d[k + 3] = 255; }
    g.putImageData(img, 0, 0); tex.needsUpdate = true;
  }
  if (mode === 'poster') T = 1.1; render();
  return sim({ st, P, step(dt) { const k = Math.round(P.p) * 10 + Math.round(P.q); if (mode !== 'poster' && P.speed) { T += dt * P.speed; render(); } else if (k !== key) { key = k; render(); } dome.visible = P.dome > 0.5; },
    action(a) { if (a === '73') { P.p = 7; P.q = 3; } if (a === '45') { P.p = 4; P.q = 5; } if (a === '54') { P.p = 5; P.q = 4; } if (a === '66') { P.p = 6; P.q = 4; } if (a === 'flat') P.dome = P.dome > 0.5 ? 0 : 1; if (a === 'still') P.speed = P.speed ? 0 : 0.4; },
    readouts: () => { const p = Math.round(P.p), q = Math.round(P.q), A = Math.PI * (p - 2) - 2 * Math.PI * p / q; return [['Tiling {p, q}', `{${p}, ${q}}`], ['Corner angle', fmt(360 / q, 1) + '°'], ['Valid?', ok ? 'hyperbolic ✓' : (p - 2) * (q - 2) === 4 ? 'flat (Euclidean)' : 'spherical, not hyperbolic'], ['Tile area (curvature −1)', ok ? fmt(A, 3) : '—'], ['All tiles', 'identical in hyperbolic distance']]; } });
}
