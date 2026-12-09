// Coriolis Effect — a ball rolled straight across a spinning disc. Seen from above it goes straight; seen by someone
// riding the disc it curves. The curve is the Coriolis "force", which steers winds and ocean currents on Earth.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { spin: 0.5, frame: 0, speed: 4, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0c14, cam: { radius: 26, posterRadius: 21, phi: 0.65, theta: 0.3, auto: 0 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.4, 8, 20, 6] });
  const { scene } = st; const root = new THREE.Group(); scene.add(root); const RD = 10;
  const disc = new THREE.Group(); root.add(disc);
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#2a3a5a'; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? '#344a72' : '#2a3a5a'; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 256, k * Math.PI / 6, (k + 1) * Math.PI / 6); g.fill(); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(RD, RD, 0.5, 96), [new THREE.MeshStandardMaterial({ color: 0x8a5a2a }), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv) }), new THREE.MeshStandardMaterial({ color: 0x8a5a2a })]); top.position.y = -0.25; disc.add(top);
  const kid = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1, 4, 8), new THREE.MeshStandardMaterial({ color: 0xff5c8a })); kid.position.set(RD - 0.8, 0.9, 0); disc.add(kid);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0x403010 })); root.add(ball);
  const TR = 400, mkTrail = (col, parent) => { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3)); gg.setDrawRange(0, 0); const l = new THREE.Line(gg, new THREE.LineBasicMaterial({ color: col })); l.frustumCulled = false; parent.add(l); return l; };
  const onDisc = mkTrail(0xff5c8a, disc), inSpace = mkTrail(0x7fffb0, root);
  let t = 0, phi = 0, n = 0, launchPhi = 0;
  function launch() { t = 0; n = 0; launchPhi = phi; onDisc.geometry.setDrawRange(0, 0); inSpace.geometry.setDrawRange(0, 0); }
  function update(dt) {
    phi += P.spin * dt; disc.rotation.y = phi; t += dt;
    const r = P.speed * t; // inertial: straight line from centre toward the launch direction
    const dirA = -launchPhi; const x = Math.cos(dirA) * r, z = Math.sin(dirA) * r;
    if (r > RD) { if (t > RD / P.speed + 1) launch(); } else {
      ball.position.set(x, 0.35, z);
      if (n < TR) { inSpace.geometry.attributes.position.setXYZ(n, x, 0.06, z); const c = Math.cos(phi), s = Math.sin(phi); onDisc.geometry.attributes.position.setXYZ(n, x * c - z * s, 0.08, x * s + z * c); n++; inSpace.geometry.setDrawRange(0, n); onDisc.geometry.setDrawRange(0, n); inSpace.geometry.attributes.position.needsUpdate = onDisc.geometry.attributes.position.needsUpdate = true; }
    }
    root.rotation.y = P.frame >= 0.5 ? -phi : 0;
  }
  launch(); for (let i = 0; i < (mode === 'poster' ? 70 : 1); i++) update(1 / 30);
  return sim({ st, P,
    action(a) { if (a === 'roll') launch(); if (a === 'ride') P.frame = 1; if (a === 'above') P.frame = 0; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['View', P.frame >= 0.5 ? 'Riding the disc' : 'From above (not rotating)'], ['Disc spin', fmt(P.spin * 60 / (2 * Math.PI), 1) + ' turns per minute'], ['Coriolis acceleration', fmt(2 * P.spin * P.speed, 2) + ' units/s² (2ωv)'], ['Green', 'true path: straight'], ['Pink', 'path drawn on the disc: curved']] });
}
