// Fiber Optics — light stays inside a glass core by total internal reflection. With core index 1.48 and cladding
// 1.46, rays hitting the wall beyond the critical angle (≈80.6° from the normal) are trapped; the acceptance
// half-angle in air is asin(√(n₁²−n₂²)) ≈ 14°. Steeper rays leak out.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { angle: 10, n1: 1.48, n2: 1.46, ...params };
  const st = stage(canvas, mode, { clear: 0x04040a, cam: { radius: 44, posterRadius: 34, phi: 1.2, theta: 0.35, auto: 0.02 }, hemi: [0xffffff, 0x101020, 0.6], sun: [0xffffff, 0.8, 5, 10, 10] });
  const { scene } = st; const L = 50, R = 2;
  const clad = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.6, R * 1.6, L, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x5fa0d0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); clad.rotation.z = Math.PI / 2; scene.add(clad);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); core.rotation.z = Math.PI / 2; scene.add(core);
  const laser = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 2), new THREE.MeshStandardMaterial({ color: 0x30343c, metalness: 0.6 })); laser.position.x = -L / 2 - 4; scene.add(laser);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,90,120,1)', 'rgba(255,90,120,0)'), blending: THREE.AdditiveBlending })); glow.scale.setScalar(5); glow.position.x = L / 2 + 0.5; scene.add(glow);
  let lines = [], out = 0, NR = 9;
  function build() {
    lines.forEach((l) => { scene.remove(l); l.geometry.dispose(); }); lines = []; out = 0;
    const thc = Math.asin(Math.min(1, P.n2 / P.n1)) * 180 / Math.PI;
    for (let k = 0; k < NR; k++) {
      const a0 = (k / (NR - 1) * 2 - 1) * P.angle * Math.PI / 180, a1 = Math.asin(Math.sin(a0) / P.n1); // refraction into the core
      const incid = 90 - Math.abs(a1) * 180 / Math.PI, trapped = incid > thc; const phi = k / NR * Math.PI * 2;
      const pts = [new THREE.Vector3(-L / 2 - 2.5, 0, 0), new THREE.Vector3(-L / 2, 0, 0)]; let x = -L / 2, y = 0, dir = Math.sign(a1) || 1, s = Math.abs(Math.tan(a1));
      if (s < 1e-4) pts.push(new THREE.Vector3(L / 2, 0, 0));
      else { let bounces = 0; while (x < L / 2 && bounces < 400) { const tgt = dir > 0 ? R : -R, dx = Math.abs(tgt - y) / s; if (x + dx > L / 2) { y += dir * s * (L / 2 - x); x = L / 2; pts.push(new THREE.Vector3(x, y * Math.cos(phi), y * Math.sin(phi))); break; } x += dx; y = tgt; pts.push(new THREE.Vector3(x, y * Math.cos(phi), y * Math.sin(phi))); if (!trapped) { pts.push(new THREE.Vector3(x + 6, (y + dir * 6) * Math.cos(phi), (y + dir * 6) * Math.sin(phi))); break; } dir *= -1; bounces++; } }
      if (trapped || s < 1e-4) out++;
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: trapped || s < 1e-4 ? 0xff5a7a : 0xffb454, transparent: true, opacity: trapped ? 0.95 : 0.6 })); l.frustumCulled = false; scene.add(l); lines.push(l);
    }
    glow.material.opacity = out / NR;
  }
  build(); let t = 0;
  const na = () => Math.sqrt(Math.max(0, P.n1 * P.n1 - P.n2 * P.n2));
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'inside') { P.angle = 10; build(); } if (a === 'outside') { P.angle = 25; build(); } if (a === 'air') { P.n2 = 1.0; build(); } },
    step(dt) { t += dt; glow.scale.setScalar(4.5 + Math.sin(t * 6) * 0.3); },
    readouts: () => [['Launch spread', '±' + fmt(P.angle, 1) + '°'], ['Critical angle at the wall', fmt(Math.asin(Math.min(1, P.n2 / P.n1)) * 180 / Math.PI, 1) + '°'], ['Acceptance half-angle', fmt(Math.asin(Math.min(1, na())) * 180 / Math.PI, 1) + '°'], ['Numerical aperture', fmt(na(), 3)], ['Rays delivered', `${out} of ${NR}`]] });
}
