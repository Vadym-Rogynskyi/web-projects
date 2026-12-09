// Ocean Conveyor — the thermohaline circulation. Warm surface water flows north in the Atlantic, cools and gets
// saltier, sinks near Greenland and creeps south along the bottom, around Antarctica and into the Indian and
// Pacific Oceans, where it rises and returns at the surface. One loop takes roughly 1,000 years.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { strength: 1, fresh: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x030611, cam: { radius: 15, posterRadius: 11.5, phi: 1.2, theta: -0.6, auto: 0.04 }, hemi: [0xffffff, 0x102030, 0.7], sun: [0xffffff, 1.5, 10, 6, 8], starsN: 1500, starsR: 80 });
  const { scene } = st; const RE = 4;
  // Globe: procedural continents from a few lat/lon blobs (rough shapes only)
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
  g.fillStyle = '#0b3558'; g.fillRect(0, 0, 1024, 512);
  const blob = (lon, lat, w, h, rot = 0) => { g.save(); g.translate((lon + 180) / 360 * 1024, (90 - lat) / 180 * 512); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, w / 360 * 1024, h / 180 * 512, 0, 0, 6.29); g.fill(); g.restore(); };
  g.fillStyle = '#35553a';
  [[-100, 45, 32, 22], [-75, 60, 30, 14], [-60, -15, 14, 28, 0.25], [-45, 72, 14, 8], [20, 50, 30, 12], [20, 5, 18, 30], [90, 50, 55, 20], [80, 22, 12, 10], [105, 15, 10, 12], [135, -25, 18, 12], [0, -82, 180, 8]].forEach((b) => blob(...b));
  const globe = new THREE.Mesh(new THREE.SphereGeometry(RE, 96, 64), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: 0.8 })); scene.add(globe);
  const v = (lon, lat, r) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180; return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)); };
  // Path waypoints [lon, lat, deep(0/1)]
  const W = [[-80, 25, 0], [-60, 38, 0], [-35, 50, 0], [-20, 62, 0], [-30, 64, 1], [-40, 45, 1], [-35, 10, 1], [-25, -25, 1], [-10, -50, 1], [30, -55, 1], [80, -50, 1], [90, -20, 1], [70, -5, 0], [120, -45, 1], [170, -50, 1], [-170, -30, 1], [-160, 0, 1], [-170, 30, 1], [170, 40, 0], [150, 20, 0], [125, 5, 0], [100, -8, 0], [70, -15, 0], [40, -30, 0], [18, -38, 0], [-5, -20, 0], [-30, -5, 0], [-50, 8, 0], [-70, 15, 0]];
  const pts = W.map(([lo, la, d]) => v(lo, la, RE + (d ? 0.05 : 0.18)));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const deepAt = (u) => { const f = u * W.length, i = Math.floor(f) % W.length, j = (i + 1) % W.length, k = f - Math.floor(f); return W[i][2] * (1 - k) + W[j][2] * k; };
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 600, 0.025, 6, true), new THREE.MeshBasicMaterial({ color: 0x88aacc, transparent: true, opacity: 0.25 })); scene.add(tube);
  const N = 900, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3), u0 = new Float32Array(N); for (let i = 0; i < N; i++) u0[i] = i / N + Math.random() * 0.002;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const parts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); parts.frustumCulled = false; scene.add(parts);
  const warm = new THREE.Color(0xff6a3a), cold = new THREE.Color(0x3a8aff), c = new THREE.Color(); const tmp = new THREE.Vector3();
  let phase = 0, years = 0;
  const amoc = () => Math.max(0, P.strength * (1 - P.fresh)); // relative strength, 1 ≈ 17 Sv
  function place() {
    for (let i = 0; i < N; i++) { const u = (u0[i] + phase) % 1; curve.getPointAt(u, tmp); const d = deepAt(u); pp[i * 3] = tmp.x; pp[i * 3 + 1] = tmp.y; pp[i * 3 + 2] = tmp.z; c.copy(warm).lerp(cold, d); pc[i * 3] = c.r; pc[i * 3 + 1] = c.g; pc[i * 3 + 2] = c.b; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
  }
  place();
  return sim({
    st, P,
    action(a) { if (a === 'melt') P.fresh = 0.7; if (a === 'normal') { P.fresh = 0; P.strength = 1; } },
    step(dt) { if (mode === 'poster') return; const s = amoc(); phase += dt * 0.012 * s * P.speed; years += dt * 0.012 * s * P.speed * 1000; place(); parts.material.opacity = 0.35 + 0.65 * Math.min(1, s); },
    readouts: () => { const s = amoc(); return [
      ['Overturning strength', fmt(s * 17, 1) + ' Sv (1 Sv = 1 million m³/s)'],
      ['Meltwater added', fmt(P.fresh * 100, 0) + '%'],
      ['One full loop', s > 0.02 ? '≈ ' + fmt(1000 / s, 0) + ' years' : 'stalled'],
      ['Model years elapsed', fmt(years, 0)],
      ['Colour', 'orange = warm surface, blue = cold deep'],
    ]; },
  });
}
