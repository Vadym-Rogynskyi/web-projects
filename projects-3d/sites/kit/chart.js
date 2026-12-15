// Shared helpers for 3D chart scenes: text sprites, axes with ticks, lines, bars and panels.
import { THREE } from './stage.js';

export function text(str, { size = 1, color = '#ffffff', bg = null, weight = 600, align = 'center', font = 'Inter, system-ui, sans-serif' } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 64;
  g.font = `${weight} ${px}px ${font}`; const w = Math.ceil(g.measureText(str).width) + 24; c.width = w; c.height = px + 24;
  const g2 = c.getContext('2d'); if (bg) { g2.fillStyle = bg; g2.fillRect(0, 0, c.width, c.height); }
  g2.font = `${weight} ${px}px ${font}`; g2.fillStyle = color; g2.textBaseline = 'middle'; g2.textAlign = 'left'; g2.fillText(str, 12, c.height / 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  const h = size; s.scale.set(h * c.width / c.height, h, 1); s.center.set(align === 'left' ? 0 : align === 'right' ? 1 : 0.5, 0.5); s.userData.setText = null; return s;
}

// Mutable label: call lbl.set('new text').
export function label(str, opts = {}) {
  const grp = new THREE.Group(); let cur = null;
  grp.set = (t) => { if (t === grp._t) return; grp._t = t; if (cur) { grp.remove(cur); cur.material.map.dispose(); cur.material.dispose(); } cur = text(t, opts); grp.add(cur); };
  grp.set(str); return grp;
}

const nice = (span, n) => { const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
export const fmtTick = (v) => { const a = Math.abs(v); if (a >= 1e9) return (v / 1e9).toFixed(a >= 1e10 ? 0 : 1) + 'B'; if (a >= 1e6) return (v / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M'; if (a >= 1e4) return (v / 1e3).toFixed(0) + 'k'; if (a >= 100 || v === Math.round(v)) return String(Math.round(v)); return String(+v.toFixed(2)); };

// Axes box. spec: { x:[min,max,'label'], y:[...], z?:[...], size:[W,H,D], color, ticks, fmtX, fmtY, fmtZ }
// Returns { group, map:(x,y,z)=>Vector3, sx, sy, sz }.
export function axes(spec) {
  const [W, H, D] = spec.size || [20, 10, 0], col = spec.color || 0x5a6488, group = new THREE.Group(), tc = spec.textColor || '#aab4d0';
  const [x0, x1] = spec.x, [y0, y1] = spec.y, z = spec.z || [0, 1];
  const sx = (v) => (v - x0) / (x1 - x0) * W - W / 2, sy = (v) => (v - y0) / (y1 - y0) * H, sz = (v) => D ? -((v - z[0]) / (z[1] - z[0]) * D - D / 2) : 0;
  const lines = [], grid = [];
  const seg = (arr, a, b) => arr.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  const zb = D ? D / 2 : 0, zf = D ? -D / 2 : 0;
  seg(lines, V(-W / 2, 0, zb), V(W / 2, 0, zb)); seg(lines, V(-W / 2, 0, zb), V(-W / 2, H, zb)); if (D) seg(lines, V(-W / 2, 0, zb), V(-W / 2, 0, zf));
  const tick = (lo, hi, n, fn) => { const st = nice(hi - lo, n); const out = []; for (let v = Math.ceil(lo / st) * st; v <= hi + st * 1e-6; v += st) out.push(+v.toFixed(10)); return out; };
  const fx = spec.fmtX || fmtTick, fy = spec.fmtY || fmtTick, fz = spec.fmtZ || fmtTick, ts = spec.tickSize || Math.max(W, H) / 32;
  tick(x0, x1, spec.ticksX || 6).forEach((v) => { seg(grid, V(sx(v), 0, zb), V(sx(v), 0, zf)); seg(grid, V(sx(v), 0, zf), V(sx(v), H, zf)); const t = text(fx(v), { size: ts, color: tc, weight: 500 }); t.position.set(sx(v), -ts * 1.1, zb); group.add(t); });
  tick(y0, y1, spec.ticksY || 5).forEach((v) => { seg(grid, V(-W / 2, sy(v), zf), V(W / 2, sy(v), zf)); if (D) seg(grid, V(-W / 2, sy(v), zb), V(-W / 2, sy(v), zf)); const t = text(fy(v), { size: ts, color: tc, weight: 500, align: 'right' }); t.position.set(-W / 2 - ts * 0.4, sy(v), zb); group.add(t); });
  if (D) tick(z[0], z[1], spec.ticksZ || 5).forEach((v) => { seg(grid, V(-W / 2, 0, sz(v)), V(W / 2, 0, sz(v))); const t = text(fz(v), { size: ts, color: tc, weight: 500, align: 'left' }); t.position.set(W / 2 + ts * 0.4, 0, sz(v)); group.add(t); });
  const mk = (arr, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op })); };
  group.add(mk(grid, 0.22), mk(lines, 0.9));
  const L = (s, p, al) => { if (!s) return; const t = text(s, { size: ts * 1.15, color: '#dfe6ff', align: al || 'center' }); t.position.copy(p); group.add(t); };
  L(spec.x[2], V(0, -ts * 2.6, zb)); L(spec.y[2], V(-W / 2, H + ts * 1.6, zb), 'left'); if (D) L(z[2], V(W / 2 + ts * 2, 0, 0), 'left');
  return { group, sx, sy, sz, map: (a, b, c = 0) => V(sx(a), sy(b), sz(c)), W, H, D };
}

// Dynamic polyline with a fixed capacity.
export function polyline(cap, color, opts = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3)); g.setDrawRange(0, 0);
  const m = opts.vertexColors ? new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: opts.opacity ?? 1 }) : new THREE.LineBasicMaterial({ color, transparent: true, opacity: opts.opacity ?? 1 });
  if (opts.vertexColors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cap * 3), 3));
  const l = new THREE.Line(g, m); l.frustumCulled = false;
  l.setPoints = (pts) => { const a = g.attributes.position; const n = Math.min(cap, pts.length); for (let i = 0; i < n; i++) a.setXYZ(i, pts[i].x, pts[i].y, pts[i].z); a.needsUpdate = true; g.setDrawRange(0, n); };
  return l;
}

// Thick ribbon line (flat tube) from points — nicer than 1px lines for key series.
export function tube(pts, color, r = 0.08, opts = {}) {
  if (pts.length < 2) pts = [pts[0] || new THREE.Vector3(), (pts[0] || new THREE.Vector3()).clone().add(new THREE.Vector3(1e-3, 0, 0))];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(800, pts.length * 2), r, 6, false), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: opts.glow ?? 0.35, roughness: 0.4 }));
  m.frustumCulled = false; return m;
}

// Canvas-backed panel plane for 2D overlays (legends, mini charts).
export function panel(w, h, pxW = 512) {
  const c = document.createElement('canvas'); c.width = pxW; c.height = Math.round(pxW * h / w); const g = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.ctx = g; m.cw = c.width; m.ch = c.height; m.refresh = () => (tex.needsUpdate = true); return m;
}
