// Incremental 3D convex hull (O(n²)), returns faces as index triples with outward orientation.
export function hull3(pts) {
  const n = pts.length; if (n < 4) return [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // initial tetrahedron
  let i0 = 0, i1 = -1, i2 = -1, i3 = -1, best = 0;
  for (let i = 1; i < n; i++) { const d = dot(sub(pts[i], pts[i0]), sub(pts[i], pts[i0])); if (d > best) { best = d; i1 = i; } }
  best = 0; for (let i = 0; i < n; i++) { const c = cross(sub(pts[i1], pts[i0]), sub(pts[i], pts[i0])), d = dot(c, c); if (d > best) { best = d; i2 = i; } }
  const nrm0 = cross(sub(pts[i1], pts[i0]), sub(pts[i2], pts[i0])); best = 0; for (let i = 0; i < n; i++) { const d = Math.abs(dot(nrm0, sub(pts[i], pts[i0]))); if (d > best) { best = d; i3 = i; } }
  if (i1 < 0 || i2 < 0 || i3 < 0 || best < 1e-12) return [];
  const eps = 1e-9; let faces = [];
  const mk = (a, b, c, inside) => { let f = [a, b, c]; const nn = cross(sub(pts[b], pts[a]), sub(pts[c], pts[a])); if (dot(nn, sub(pts[inside], pts[a])) > 0) f = [a, c, b]; return f; };
  faces.push(mk(i0, i1, i2, i3), mk(i0, i1, i3, i2), mk(i0, i2, i3, i1), mk(i1, i2, i3, i0));
  const nOf = (f) => cross(sub(pts[f[1]], pts[f[0]]), sub(pts[f[2]], pts[f[0]]));
  const used = new Set([i0, i1, i2, i3]);
  for (let p = 0; p < n; p++) { if (used.has(p)) continue; const vis = faces.map((f) => dot(nOf(f), sub(pts[p], pts[f[0]])) > eps); if (!vis.some(Boolean)) continue;
    const edges = new Map(); faces.forEach((f, k) => { if (!vis[k]) return; for (let e = 0; e < 3; e++) { const a = f[e], b = f[(e + 1) % 3], key = b + ',' + a; if (edges.has(key)) edges.delete(key); else edges.set(a + ',' + b, [a, b]); } });
    faces = faces.filter((_, k) => !vis[k]); edges.forEach(([a, b]) => faces.push([a, b, p])); }
  return faces;
}
