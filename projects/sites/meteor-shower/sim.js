// Meteor Shower — Earth crosses a stream of comet dust; grains burn up ~100 km up. Because they travel in
// parallel, their trails seem to radiate from one point in the sky, the radiant. Hourly rate seen ≈ ZHR × sin(radiant altitude).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { zhr: 100, alt: 50, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x02030a, cam: { radius: 0.01, phi: 2.25, theta: 0, target: [0, 2, 0], auto: 0, min: 0.01, max: 0.02 }, hemi: [0x3a4a7a, 0x05060a, 0.5], sun: false });
  const { scene, cam } = st; cam.fov = 80; cam.updateProjectionMatrix();
  const sky = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 4000 * 3 }, (_, i) => { const k = (i / 3) | 0, u = Math.random(), a = Math.random() * 6.283, r = 200, y = u, s = Math.sqrt(1 - y * y); return [Math.cos(a) * s * r, y * r, Math.sin(a) * s * r][i % 3]; }), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, sizeAttenuation: false })); scene.add(sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(200, 64), new THREE.MeshStandardMaterial({ color: 0x0a0c10 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, d = 40 + Math.random() * 80, h = 4 + Math.random() * 10; const tr = new THREE.Mesh(new THREE.ConeGeometry(h * 0.3, h, 5), new THREE.MeshBasicMaterial({ color: 0x030405 })); tr.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); scene.add(tr); }
  const rad = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 32), new THREE.MeshBasicMaterial({ color: 0xffb454, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); scene.add(rad);
  const MAX = 60, mets = []; for (let i = 0; i < MAX; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 1, 1, 0, 0, 0]), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending })); l.frustumCulled = false; scene.add(l); mets.push({ l, life: 0, dur: 1 }); }
  let rdir = new THREE.Vector3(), seen = 0, simMin = 0, acc = 0;
  const place = () => { const a = P.alt * Math.PI / 180; rdir.set(0, Math.sin(a), -Math.cos(a)); rad.position.copy(rdir).multiplyScalar(150); rad.lookAt(0, 0, 0); };
  place();
  function spawn() { const m = mets.find((x) => x.life <= 0); if (!m) return; const off = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); off.sub(rdir.clone().multiplyScalar(off.dot(rdir))).normalize(); const start = 0.15 + Math.random() * 0.9; m.s = rdir.clone().add(off.clone().multiplyScalar(start)).normalize(); m.e = rdir.clone().add(off.clone().multiplyScalar(start + 0.15 + Math.random() * 0.35)).normalize(); if (m.e.y < 0.02) { m.s = null; return; } m.life = m.dur = 0.4 + Math.random() * 0.7; m.c = new THREE.Color().setHSL(0.1 + Math.random() * 0.4, 0.6, 0.75); seen++; }
  function update(dt) {
    simMin += dt * P.speed * 2; acc += dt * P.speed * 2 / 60 * P.zhr * Math.max(0, Math.sin(P.alt * Math.PI / 180)) * 3; while (acc >= 1) { spawn(); acc--; }
    for (const m of mets) { if (m.life <= 0) { m.l.visible = false; continue; } m.life -= dt; const f = 1 - m.life / m.dur, head = m.s.clone().lerp(m.e, Math.min(1, f * 1.2)).normalize().multiplyScalar(140), tail = m.s.clone().lerp(m.e, Math.max(0, f * 1.2 - 0.35)).normalize().multiplyScalar(140); const a = m.l.geometry.attributes.position; a.setXYZ(0, head.x, head.y, head.z); a.setXYZ(1, tail.x, tail.y, tail.z); a.needsUpdate = true; const c = m.l.geometry.attributes.color, b = Math.sin(Math.PI * f); c.setXYZ(0, m.c.r * b, m.c.g * b, m.c.b * b); c.needsUpdate = true; m.l.visible = true; }
  }
  if (mode === 'poster') { for (let i = 0; i < 40; i++) { spawn(); } mets.forEach((m) => { if (m.s && m.life > 0) m.life = m.dur * 0.5; }); update(0.001); } 
  return sim({ st, P, set(k) { if (k === 'alt') place(); },
    action(a) { if (a === 'perseids') { P.zhr = 100; P.alt = 55; } if (a === 'geminids') { P.zhr = 150; P.alt = 70; } if (a === 'storm') { P.zhr = 1000; } if (a === 'low') { P.alt = 10; } place(); },
    step(dt) { if (mode !== 'poster') update(dt); st.ctl.state.theta = Math.sin(simMin * 0.01) * 0.25; },
    readouts: () => [['Zenithal hourly rate (ZHR)', fmt(P.zhr, 0)], ['Radiant altitude', fmt(P.alt, 0) + '°'], ['Expected per hour (dark sky)', fmt(P.zhr * Math.max(0, Math.sin(P.alt * Math.PI / 180)), 0)], ['Meteors shown', String(seen)], ['Grain size', 'mostly sand-grain or smaller']] });
}
