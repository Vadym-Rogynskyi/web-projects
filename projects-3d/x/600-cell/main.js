// The 600-cell: 120 vertices, 720 edges and 600 tetrahedra wrapped around a 3-sphere — the 4D icosahedron.
// Rendered as a gold filigree of light, its vertices glowing like stars, turning slowly in a double rotation.
// Tap to reveal one of its golden "great circles" (decagons) at a time.
import { world, THREE, say, stat, rot4, proj4 } from '../kit/imm.js';
const W = world({ clear: 0x030614, fov: 40, orbit: { radius: 7.5, phi: 1.2, theta: 0.2, auto: 0.03, min: 3, max: 16 }, exposure: 1.3 });
const phi = (1 + Math.sqrt(5)) / 2, V = [];
for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const v = [0, 0, 0, 0]; v[i] = s; V.push(v); }
for (let m = 0; m < 16; m++) V.push([0, 1, 2, 3].map((k) => ((m >> k) & 1 ? 0.5 : -0.5)));
const base = [phi / 2, 0.5, 1 / (2 * phi), 0]; const EVEN = []; const perm = (a) => { if (a.length <= 1) return [a]; return a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])); };
const parity = (p) => { let c = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (p[i] > p[j]) c++; return c % 2; };
perm([0, 1, 2, 3]).filter((p) => !parity(p)).forEach((p) => { for (let m = 0; m < 8; m++) { const s = [m & 1 ? -1 : 1, m & 2 ? -1 : 1, m & 4 ? -1 : 1, 1]; const v = [0, 0, 0, 0]; p.forEach((src, dst) => (v[dst] = base[src] * s[src])); V.push(v); } });
const d = (a, b) => Math.hypot(...a.map((x, k) => x - b[k])); const E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(d(V[i], V[j]) - 1 / phi) < 1e-6) E.push([i, j]);
const eg = new THREE.BufferGeometry(); const ep = new Float32Array(E.length * 6), ec = new Float32Array(E.length * 6); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('color', new THREE.BufferAttribute(ec, 3));
W.scene.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })));
const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,220,140,.8)'); r.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const pg = new THREE.BufferGeometry(); const pp = new Float32Array(V.length * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); W.scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: tex, size: 0.35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
// decagons: great circles through vertex 0 direction pairs
const decs = []; { const used = new Set(); for (const [i, j] of E) { if (i !== 0 && j !== 0) continue; const nb = i === 0 ? j : i; const key = nb; if (used.has(key)) continue; const ring = [0, nb]; while (ring.length < 10) { const a = V[ring[ring.length - 2]], b = V[ring[ring.length - 1]]; const tg = b.map((x, k) => 2 * Math.cos(Math.PI / 5) * x - a[k]); const nxt = V.findIndex((v) => d(v, tg) < 1e-6); if (nxt < 0) break; ring.push(nxt); } if (ring.length === 10) { ring.forEach((r) => used.add(r)); decs.push(new Set(ring.map((r, k) => [r, ring[(k + 1) % 10]].sort((x, y) => x - y).join()))); } } }
let hl = -1, a = 0; W.on('tap', () => { hl = hl + 1 >= decs.length ? -1 : hl + 1; });
W.loop((dt) => { a += dt * 0.12; const P = V.map((v) => rot4(rot4(v.slice(), [0, 3], a), [1, 2], a * phi)); const Q = P.map((p) => proj4(p, 2.2));
  E.forEach(([i, j], n) => { ep.set(Q[i].slice(0, 3).map((x) => x * 2), n * 6); ep.set(Q[j].slice(0, 3).map((x) => x * 2), n * 6 + 3); const on = hl >= 0 && decs[hl].has(i + ',' + j); const w = (P[i][3] + P[j][3]) / 2, b = on ? 1 : 0.18 + 0.3 * (w + 1) / 2; const col = on ? [0.4, 1, 1] : [1 * b, 0.75 * b, 0.35 * b]; ec.set([...col, ...col], n * 6); });
  Q.forEach((q, i) => pp.set([q[0] * 2, q[1] * 2, q[2] * 2], i * 3)); eg.attributes.position.needsUpdate = eg.attributes.color.needsUpdate = pg.attributes.position.needsUpdate = true;
  say(hl < 0 ? 'tap to trace a great decagon' : `great circle ${hl + 1} of ${decs.length} found through this vertex`); stat(`${V.length} vertices · ${E.length} edges<br>600 tetrahedral cells`); }, 3);
