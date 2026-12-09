// Echolocation — a bat hunts moths in a dark forest by shouting and listening. Each call spreads as a
// sphere of sound; echoes come back from the moth. As it closes in, calls speed up into a 'feeding buzz'.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { sound: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x03050c, fog: [0x03050c, 25, 75], cam: { radius: 22, posterRadius: 18, phi: 1.2, theta: 0.6, target: [0, 6, 0], auto: 0.015 }, hemi: [0x5a6aa0, 0x101010, 0.9], sun: [0xaab8ff, 1.0, -20, 40, 10] });
  const { scene } = st; const r = rand(8);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshStandardMaterial({ color: 0x0a0d12 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const trunk = new THREE.MeshStandardMaterial({ color: 0x1a1612 }), leaf = new THREE.MeshStandardMaterial({ color: 0x0f1a14 });
  for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 40 + r() * 25, h = 12 + r() * 12; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, h, 6), trunk); t.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); scene.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(3, h * 0.7, 7), leaf); c.position.set(t.position.x, h * 0.85, t.position.z); scene.add(c); }
  const bat = new THREE.Group(); scene.add(bat);
  const batMat = new THREE.MeshStandardMaterial({ color: 0x3a2a26, side: THREE.DoubleSide });
  bat.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8).scale(1.6, 0.8, 0.8), batMat));
  const wings = [1, -1].map((s) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.4, 2.2 * s); sh.lineTo(-0.3, 1.6 * s); sh.lineTo(-0.8, 2.0 * s); sh.lineTo(-0.9, 0.9 * s); sh.lineTo(-0.6, 0); const w = new THREE.Mesh(new THREE.ShapeGeometry(sh), batMat); w.rotation.x = Math.PI / 2; const piv = new THREE.Group(); piv.add(w); bat.add(piv); return piv; });
  const moth = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe8d8b0 })); scene.add(moth);
  const mothGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,240,200,0.7)', 'rgba(255,220,150,0)'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); mothGlow.scale.setScalar(1.5); moth.add(mothGlow);
  const C = 34.3; // speed of sound, scene units/s (1 unit = 10 m, slowed ×100 so you can watch)
  const MAXW = 60, rings = [];
  const ringGeo = (() => { const n = 420, a = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), t = i * 2.39996; a.push(Math.cos(t) * rr, y, Math.sin(t) * rr); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); })();
  for (let k = 0; k < MAXW; k++) { const m = new THREE.Points(ringGeo, new THREE.PointsMaterial({ color: 0x5fd0ff, size: 0.35, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; scene.add(m); rings.push({ m, r: 0, alive: false, echo: false }); }
  let wi = 0, sinceCall = 0, clock = 0, catches = 0, lastDelay = 0, rate = 10;
  const mothPos = () => new THREE.Vector3(Math.sin(clock * 0.7) * 12 + Math.sin(clock * 1.9) * 3, 6 + Math.sin(clock * 1.3) * 3, Math.cos(clock * 0.5) * 10);
  let mp = mothPos(), bv = new THREE.Vector3(1, 0, 0);
  bat.position.set(-15, 8, 0);
  function emit(pos, echo) { const w = rings[wi++ % MAXW]; w.alive = true; w.r = 0.2; w.echo = echo; w.m.position.copy(pos); w.m.visible = true; w.m.material.color.set(echo ? 0xffb454 : 0x5fd0ff); }
  function update(dt) {
    clock += dt * P.speed; mp = mothPos(); moth.position.copy(mp);
    const toMoth = mp.clone().sub(bat.position), dist = toMoth.length();
    rate = dist < 3 ? 200 : dist < 8 ? 60 : 10; // calls per second: search → approach → feeding buzz (real bats)
    sinceCall += dt * P.speed; if (sinceCall > 1 / rate * 8) { sinceCall = 0; emit(bat.position, false); lastDelay = 2 * dist * 10 / 343 * 1000; }
    bv.lerp(toMoth.normalize(), dt * 1.5 * P.speed).normalize(); bat.position.addScaledVector(bv, dt * 9 * P.speed);
    bat.lookAt(bat.position.clone().add(bv)); bat.rotateY(-Math.PI / 2);
    wings.forEach((w, i) => (w.rotation.x = Math.sin(clock * 18) * 0.7 * (i ? -1 : 1)));
    if (dist < 0.8) { catches++; clock += 3; }
    for (const w of rings) { if (!w.alive) continue; w.r += C * dt * P.speed * (w.echo ? 1 : 1); w.m.scale.setScalar(w.r); w.m.material.opacity = Math.max(0, 0.8 - w.r / 30) * P.sound; if (!w.echo && Math.abs(w.r - moth.position.distanceTo(w.m.position)) < C * dt * 1.2) emit(moth.position, true); if (w.r > 30) { w.alive = false; w.m.visible = false; } }
  }
  for (let k = 0; k < (mode === 'poster' ? 150 : 60); k++) update(1 / 30);
  return sim({
    st, P,
    action(a) { if (a === 'moth') clock += 5; },
    step(dt) { if (mode !== 'poster') update(dt); st.ctl.state.target = bat.position.toArray(); },
    readouts: () => [
      ['Distance to moth', fmt(bat.position.distanceTo(moth.position) * 10, 0) + ' m'],
      ['Echo delay', fmt(lastDelay, 1) + ' ms'],
      ['Call rate', `${rate} per second${rate >= 200 ? ' (feeding buzz)' : ''}`],
      ['Call frequency', '~20–100 kHz (too high for us to hear)'],
      ['Moths caught', String(catches)],
    ],
  });
}
