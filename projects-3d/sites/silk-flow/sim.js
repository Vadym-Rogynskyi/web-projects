// Silk in the wind: 2,000 particles drift through a divergence-free 'curl noise' flow field, each trailing a ribbon of
// its last 16 positions. Because the field has no sources or sinks, the threads never bunch up; they braid and fold.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { count: 2000, speed: 1, scale: 0.35, hue: 0.55, ...params };
  const st = stage(canvas, mode, { clear: 0x05040a, hemi: false, sun: false, cam: { radius: 22, posterRadius: 18, phi: 1.2, theta: 0.5, auto: 0.04 } });
  const N = 3000, H = 16, g = new THREE.BufferGeometry(), pos = new Float32Array(N * (H - 1) * 6), col = new Float32Array(N * (H - 1) * 6); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); lines.frustumCulled = false; st.scene.add(lines);
  const pot = (x, y, z, o) => Math.sin(x * 1.3 + o) * Math.cos(y * 1.1 - o * 0.7) + Math.sin(z * 0.9 + y * 0.5 + o * 1.3) * 0.8 + Math.cos(x * 0.7 - z * 1.2 + o * 0.5) * 0.6;
  const curl = (x, y, z, t) => { const e = 0.01, A = (a, b, c) => pot(a, b, c, t), B = (a, b, c) => pot(b + 3.1, c - 1.7, a + 2.3, t * 1.1), C = (a, b, c) => pot(c - 4.2, a + 0.6, b + 5.1, t * 0.9);
    return [(C(x, y + e, z) - C(x, y - e, z) - (B(x, y, z + e) - B(x, y, z - e))) / (2 * e), (A(x, y, z + e) - A(x, y, z - e) - (C(x + e, y, z) - C(x - e, y, z))) / (2 * e), (B(x + e, y, z) - B(x - e, y, z) - (A(x, y + e, z) - A(x, y - e, z))) / (2 * e)]; };
  const pts = []; const spawn = () => { const r = 9 * Math.cbrt(Math.random()), a = Math.random() * 6.28, z = Math.random() * 2 - 1; const p = [r * Math.sqrt(1 - z * z) * Math.cos(a), r * z, r * Math.sqrt(1 - z * z) * Math.sin(a)]; return { h: Array.from({ length: H }, () => p.slice()), life: Math.random() * 8 }; };
  for (let i = 0; i < N; i++) pts.push(spawn());
  let T = 0; const c = new THREE.Color();
  function step(dt) { T += dt * 0.15; const n = Math.round(P.count), s = P.scale;
    for (let i = 0; i < n; i++) { let q = pts[i]; q.life += dt; const p = q.h[0]; const v = curl(p[0] * s, p[1] * s, p[2] * s, T); const np = [p[0] + v[0] * dt * 2.2 * P.speed, p[1] + v[1] * dt * 2.2 * P.speed, p[2] + v[2] * dt * 2.2 * P.speed]; q.h.pop(); q.h.unshift(np); if (q.life > 10 || Math.hypot(...np) > 13) { pts[i] = q = spawn(); }
      for (let k = 0; k < H - 1; k++) { const o = (i * (H - 1) + k) * 6, f = 1 - k / (H - 1); pos.set(q.h[k], o); pos.set(q.h[k + 1], o + 3); c.setHSL((P.hue + i / n * 0.25 + Math.hypot(...q.h[0]) * 0.012) % 1, 0.8, 0.55 * f); col.set([c.r, c.g, c.b], o); col.set([c.r * 0.85, c.g * 0.85, c.b * 0.85], o + 3); } }
    g.setDrawRange(0, n * (H - 1) * 2); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; }
  for (let k = 0; k < (mode === 'poster' ? 60 : 16); k++) step(1 / 30);
  return sim({ st, P, step(dt) { if (mode !== 'poster') step(Math.min(dt, 0.05)); },
    action(a) { if (a === 'calm') P.speed = 0.4; if (a === 'gale') P.speed = 2.5; if (a === 'fine') P.scale = 0.6; if (a === 'broad') P.scale = 0.18; if (a === 'warm') P.hue = 0.02; if (a === 'cool') P.hue = 0.55; },
    readouts: () => [['Threads', Math.round(P.count).toLocaleString('en-US')], ['Trail length', H + ' positions'], ['Field', 'curl of a 3D noise potential'], ['Divergence', '0 (no sources or sinks)'], ['Feature size', fmt(1 / P.scale, 1) + ' units']] });
}
