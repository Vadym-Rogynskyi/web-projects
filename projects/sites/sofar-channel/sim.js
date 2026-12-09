// SOFAR Channel — sound in the deep ocean is slowest near ~1 km depth, so rays launched there bend back toward
// that depth and are trapped, carrying whale calls across whole ocean basins. Rays are traced through the
// canonical Munk sound-speed profile with the ray equations.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { depth: 1300, spread: 12, rays: 21, ...params };
  const st = stage(canvas, mode, { clear: 0x02101c, cam: { radius: 34, posterRadius: 27, phi: 1.42, theta: 0, target: [0, -6, 0], auto: 0 }, hemi: [0x9fdcff, 0x01060c, 0.9], sun: [0xffffff, 0.6, 5, 20, 10], fog: [0x02101c, 50, 120] });
  const { scene } = st;
  const ZMAX = 5000, XMAX = 200000, SX = 40 / XMAX, SZ = 12 / ZMAX; // 200 km × 5 km shown as 40 × 12
  const c = (z) => { const eta = 2 * (z - 1300) / 1300; return 1500 * (1 + 0.00737 * (eta - 1 + Math.exp(-eta))); };
  const cz = (z) => { const eta = 2 * (z - 1300) / 1300; return 1500 * 0.00737 * (1 - Math.exp(-eta)) * 2 / 1300; };
  // Water slab: colour by sound speed
  const W = 160, H = 60, tex = document.createElement('canvas'); tex.width = 4; tex.height = H; const g2 = tex.getContext('2d');
  for (let j = 0; j < H; j++) { const z = j / (H - 1) * ZMAX, v = (c(z) - 1490) / 60; g2.fillStyle = `hsl(${200 - v * 160},70%,${18 + v * 22}%)`; g2.fillRect(0, j, 4, 1); }
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tex), transparent: true, opacity: 0.75, side: THREE.DoubleSide })); slab.position.set(0, -6, -0.3); scene.add(slab);
  const axis = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); axis.position.set(0, -1300 * SZ, -0.2); scene.add(axis);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), new THREE.MeshStandardMaterial({ color: 0x4aa8d8, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); surf.rotation.x = -Math.PI / 2; surf.position.set(0, 0, 2.7); scene.add(surf);
  const whale = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 10), new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.6 })); body.scale.set(2.4, 0.8, 0.9); whale.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), body.material); tail.rotation.z = Math.PI / 2; tail.position.x = -1.3; whale.add(tail); scene.add(whale);
  let lines = [], trapped = 0, pulses = [], t = 0;
  function trace(theta0, z0) {
    const pts = []; let x = 0, z = z0, xi = Math.cos(theta0) / c(z0), ze = Math.sin(theta0) / c(z0), esc = false; const ds = 200;
    for (let s = 0; s < 1600 && x < XMAX; s++) {
      const cc = c(z); x += ds * cc * xi; z += ds * cc * ze; ze += -ds * cz(z) / (cc * cc);
      if (z < 0) { z = -z; ze = -ze; esc = true; } if (z > ZMAX) { z = 2 * ZMAX - z; ze = -ze; esc = true; }
      if (s % 2 === 0) pts.push(new THREE.Vector3(x * SX - 20, -z * SZ, 0));
    }
    return { pts, esc };
  }
  function build() {
    lines.forEach((l) => { scene.remove(l); l.geometry.dispose(); }); lines = []; trapped = 0;
    const n = Math.round(P.rays), z0 = P.depth;
    whale.position.set(-20, -z0 * SZ, 0.3);
    for (let k = 0; k < n; k++) {
      const th = (n === 1 ? 0 : (k / (n - 1) * 2 - 1)) * P.spread * Math.PI / 180, r = trace(th, z0);
      if (!r.esc) trapped++;
      const g = new THREE.BufferGeometry().setFromPoints(r.pts);
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: r.esc ? 0xff7a5c : 0xfff2a8, transparent: true, opacity: r.esc ? 0.4 : 0.9 })); l.frustumCulled = false; scene.add(l); lines.push(l);
      l.userData.n = r.pts.length;
    }
  }
  build();
  return sim({
    st, P,
    set() { build(); },
    action(a) { if (a === 'axis') { P.depth = 1300; build(); } if (a === 'shallow') { P.depth = 150; build(); } if (a === 'call') t = 0; },
    step(dt) { if (mode === 'poster') return; t += dt * 0.25; const f = (t % 1.2) / 1.0; lines.forEach((l) => l.geometry.setDrawRange(0, Math.max(2, Math.floor(Math.min(1, f) * l.userData.n)))); },
    readouts: () => [
      ['Source depth', fmt(P.depth, 0) + ' m'],
      ['Sound speed there', fmt(c(P.depth), 1) + ' m/s'],
      ['Slowest (channel axis)', fmt(c(1300), 1) + ' m/s at 1,300 m'],
      ['Rays trapped (no surface or floor bounce)', `${trapped} of ${Math.round(P.rays)}`],
      ['Range shown', '200 km'],
    ],
  });
}
