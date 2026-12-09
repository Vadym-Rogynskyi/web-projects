// Rainbow — sunlight traced through a single raindrop with Snell's law. Each colour bends a
// little differently, and the rays pile up at a minimum deviation: that pile-up is the bow.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const COLORS = [['Red', 0xff3b30, 1.3310], ['Orange', 0xff9500, 1.3322], ['Yellow', 0xffe14a, 1.3330], ['Green', 0x34c759, 1.3345], ['Blue', 0x2d8cff, 1.3380], ['Violet', 0x9b5cff, 1.3430]];
function trace(b, n, k) { // 2D unit drop; returns polyline points and final direction
  const pts = []; let p = [-3, b], d = [1, 0];
  const hit = (p, d) => { const bb = p[0] * d[0] + p[1] * d[1], c = p[0] * p[0] + p[1] * p[1] - 1, disc = bb * bb - c; if (disc < 0) return null; const s = Math.sqrt(disc); const t1 = -bb - s, t2 = -bb + s; const t = t1 > 1e-6 ? t1 : t2; return [p[0] + d[0] * t, p[1] + d[1] * t]; };
  const refract = (d, nrm, eta) => { const ci = -(d[0] * nrm[0] + d[1] * nrm[1]), k2 = 1 - eta * eta * (1 - ci * ci); if (k2 < 0) return null; const ct = Math.sqrt(k2); return [eta * d[0] + (eta * ci - ct) * nrm[0], eta * d[1] + (eta * ci - ct) * nrm[1]]; };
  pts.push(p); let q = hit(p, d); if (!q) return null; pts.push(q);
  d = refract(d, q, 1 / n); p = q;
  for (let i = 0; i < k; i++) { q = hit(p, d); pts.push(q); const dn = d[0] * q[0] + d[1] * q[1]; d = [d[0] - 2 * dn * q[0], d[1] - 2 * dn * q[1]]; p = q; }
  q = hit(p, d); pts.push(q); d = refract(d, [-q[0], -q[1]], n) ?? d; pts.push([q[0] + d[0] * 9, q[1] + d[1] * 9]);
  return { pts, d };
}
function bowAngle(n, k) { let best = k === 1 ? 0 : 1e9; for (let i = 1; i < 2000; i++) { const r = trace(i / 2000, n, k); if (!r) continue; const a = Math.abs(180 - Math.abs(Math.atan2(r.d[1], r.d[0]) * 180 / Math.PI)); best = k === 1 ? Math.max(best, a) : Math.min(best, a); } return best; }

export async function create(canvas, { params, mode }) {
  const P = { b: 0.86, order: 1, bundle: 1, sweep: 1, ...params };
  if (mode === 'poster') { P.bundle = 0; P.b = 0.86; }
  const st = stage(canvas, mode, { clear: 0x070912, starsN: 800, cam: { radius: 7.4, posterRadius: 6.4, phi: 1.45, theta: 0.15, target: [-1.2, -1.0, 0], auto: 0.03 }, hemi: [0xbfd6ff, 0x101018, 0.6] });
  const { scene } = st;
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transmission: 0.9, roughness: 0.05, thickness: 1, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false }));
  { const arc = new THREE.Group(); COLORS.forEach(([, c], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(9 - i * 0.22, 0.12, 6, 96, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false })); arc.add(m); }); arc.position.set(-1, -3, -14); scene.add(arc); }
  scene.add(drop);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 128), new THREE.MeshBasicMaterial({ color: 0x9fd8ff })); scene.add(ring);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,250,230,1)', 'rgba(255,220,150,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sunGlow.scale.setScalar(2.5); sunGlow.position.set(-4.2, 0, 0); scene.add(sunGlow);
  const rays = new THREE.Group(); scene.add(rays);
  const mats = COLORS.map(([, c]) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.9 }));
  const white = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const angles = COLORS.map(([, , n]) => [bowAngle(n, 1), bowAngle(n, 2)]);
  let clock = 0, lastDev = 0;
  function rebuild() {
    rays.children.forEach((l) => l.geometry.dispose()); rays.clear();
    const k = P.order >= 1.5 ? 2 : 1;
    const bs = P.bundle >= 0.5 ? Array.from({ length: 22 }, (_, i) => 0.05 + i * 0.043) : [P.b];
    for (const b of bs) for (let ci = 0; ci < COLORS.length; ci++) {
      if (P.bundle >= 0.5 && ci % 2 === 1) continue;
      const r = trace(b, COLORS[ci][2], k); if (!r) continue;
      const pts = r.pts.map(([x, y]) => new THREE.Vector3(x, y, 0));
      if (ci === 0) { const w = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.slice(0, 2)), white); rays.add(w); }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.slice(1)), mats[ci]); l.material.opacity = P.bundle >= 0.5 ? 0.8 : 1; rays.add(l);
      if (b === P.b || P.bundle < 0.5) lastDev = Math.abs(180 - Math.abs(Math.atan2(r.d[1], r.d[0]) * 180 / Math.PI));
    }
  }
  rebuild();
  return sim({
    st, P,
    set: () => rebuild(),
    action(a) { if (a === 'primary') { P.order = 1; rebuild(); } if (a === 'secondary') { P.order = 2; rebuild(); } if (a === 'bundle') { P.bundle = P.bundle >= 0.5 ? 0 : 1; rebuild(); } },
    step(dt) {
      clock += dt;
      if (P.sweep >= 0.5 && P.bundle < 0.5 && mode !== 'poster') { P.b = 0.5 + 0.48 * Math.sin(clock * 0.35); rebuild(); }
      drop.rotation.y += dt * 0.1;
    },
    readouts() {
      const k = P.order >= 1.5 ? 2 : 1, r = trace(P.b, COLORS[0][2], k);
      const ang = r ? Math.abs(180 - Math.abs(Math.atan2(r.d[1], r.d[0]) * 180 / Math.PI)) : NaN;
      return [
        ['Bow', k === 1 ? 'Primary (1 reflection)' : 'Secondary (2 reflections)'],
        ['Ray height in drop', P.bundle >= 0.5 ? 'Bundle of 22 rays' : fmt(P.b, 2) + ' × radius'],
        ['Red ray leaves at', isNaN(ang) ? '—' : fmt(ang, 1) + '° from the antisolar point'],
        ['Red bow angle', fmt(angles[0][k - 1], 1) + '°'],
        ['Violet bow angle', fmt(angles[5][k - 1], 1) + '°'],
        ['Bow width', fmt(Math.abs(angles[0][k - 1] - angles[5][k - 1]), 1) + '°'],
      ];
    },
  });
}
