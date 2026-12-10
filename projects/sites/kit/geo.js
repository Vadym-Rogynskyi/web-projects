// Geography helpers: an equirectangular land map drawn from Natural Earth outlines, and lon/lat ↔ 3D.
import * as THREE from 'three';
import { LAND } from './land.js';
export { LAND };
export function mapCanvas(w = 2048, h = 1024, { ocean = '#0b2a4a', land = '#3f7a4a', coast = null, grid = null, lineW = 1.5 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = ocean; g.fillRect(0, 0, w, h);
  if (grid) { g.strokeStyle = grid; g.lineWidth = 1; for (let lo = -180; lo <= 180; lo += 30) { g.beginPath(); g.moveTo((lo + 180) / 360 * w, 0); g.lineTo((lo + 180) / 360 * w, h); g.stroke(); } for (let la = -60; la <= 60; la += 30) { g.beginPath(); g.moveTo(0, (90 - la) / 180 * h); g.lineTo(w, (90 - la) / 180 * h); g.stroke(); } }
  g.fillStyle = land; if (coast) { g.strokeStyle = coast; g.lineWidth = lineW; }
  for (const ring of LAND) { g.beginPath(); ring.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * w, y = (90 - la) / 180 * h; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); if (coast) g.stroke(); }
  return c;
}
export function mapTexture(opts) { const t = new THREE.CanvasTexture(mapCanvas(opts?.w, opts?.h, opts || {})); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function ll(lon, lat, r = 1) { const p = (90 - lat) * Math.PI / 180, t = (lon + 180) * Math.PI / 180; return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); }
export function isLand(lon, lat) { for (const ring of LAND) { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside; } if (inside) return true; } return false; }
