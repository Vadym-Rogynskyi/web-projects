// Sonic Boom — a jet sends out sound waves as it flies. Below the speed of sound they bunch up ahead
// (the Doppler effect); at Mach 1 they pile into a wall; beyond it they trail behind in a cone.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { mach: 0.7, rate: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x87b8de, sky: [[0, '#3d7fc0'], [0.5, '#bcdcf2'], [1, '#5f7a52']], cam: { radius: 120, posterRadius: 95, phi: 1.05, theta: 0.5, target: [0, 20, 0], auto: 0.01 }, hemi: [0xffffff, 0x406040, 1.0], sun: [0xffffff, 1.6, 30, 80, 40] });
  const { scene } = st;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ color: 0x6f8f4a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const jet = new THREE.Group(); scene.add(jet);
  const metal = new THREE.MeshStandardMaterial({ color: 0xc8ced6, metalness: 0.8, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 12, 16).rotateZ(Math.PI / 2), metal); jet.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.5, 16).rotateZ(-Math.PI / 2), metal); nose.position.x = 7.7; jet.add(nose);
  const wing = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(2, 0, 0), new THREE.Vector3(-3, 0, 7), new THREE.Vector3(-4, 0, 7), new THREE.Vector3(-3, 0, 0), new THREE.Vector3(-4, 0, -7), new THREE.Vector3(-3, 0, -7)]), metal);
  wing.geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); wing.geometry.computeVertexNormals(); wing.material.side = THREE.DoubleSide; jet.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3, 0.2), metal); tail.position.set(-5, 1.6, 0); jet.add(tail);
  // wavefronts as expanding spheres drawn as rings in three planes
  const MAXW = 90, waves = [], ringMat = new THREE.LineBasicMaterial({ color: 0x1d3f7a, transparent: true, opacity: 0.5 });
  const ringGeo = (() => { const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0)); } return new THREE.BufferGeometry().setFromPoints(pts); })();
  for (let k = 0; k < MAXW; k++) { const g = new THREE.Group(); const a = new THREE.Line(ringGeo, ringMat), b = new THREE.Line(ringGeo, ringMat); b.rotation.x = Math.PI / 2; g.add(a, b); g.visible = false; scene.add(g); waves.push({ g, r: 0, alive: false }); }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); scene.add(cone);
  const C = 34; // speed of sound in scene units per second (≈ 343 m/s, 1 unit ≈ 10 m)
  let x = -150, acc = 0, wi = 0, clock = 0, booms = 0, lastInside = false;
  const listener = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 3.4, 10), new THREE.MeshStandardMaterial({ color: 0xff5a3c })); listener.position.set(40, 1.7, 30); scene.add(listener);
  function update(dt) {
    clock += dt; const v = P.mach * C; x += v * dt; if (x > 170) x = -170; jet.position.set(x, 30, 0);
    acc += dt * 14 * P.rate; while (acc >= 1) { acc--; const w = waves[wi++ % MAXW]; w.alive = true; w.r = 0.1; w.g.position.copy(jet.position).x += 7; w.g.visible = true; }
    for (const w of waves) { if (!w.alive) continue; w.r += C * dt; w.g.scale.setScalar(w.r); if (w.r > 160) { w.alive = false; w.g.visible = false; } }
    if (P.mach > 1) { const half = Math.asin(1 / P.mach), L = 140; cone.visible = true; cone.scale.set(Math.tan(half) * L, L, Math.tan(half) * L); cone.rotation.z = -Math.PI / 2; cone.position.set(x + 7 - L / 2, 30, 0); }
    else cone.visible = false;
    // has the cone swept past the listener?
    const inside = P.mach > 1 && (x + 7 - listener.position.x) > Math.hypot(listener.position.y - 30, listener.position.z) / Math.tan(Math.asin(1 / P.mach));
    if (inside && !lastInside) { booms++; listener.scale.setScalar(1.6); } lastInside = inside; listener.scale.multiplyScalar(0.97).max(new THREE.Vector3(1, 1, 1));
  }
  for (let k = 0; k < 160; k++) update(1 / 30);
  if (mode === 'poster') { P.mach = 1.6; for (let k = 0; k < 140; k++) update(1 / 30); }
  return sim({
    st, P,
    action(a) { if (a === 'sub') P.mach = 0.6; if (a === 'mach1') P.mach = 1.0; if (a === 'super') P.mach = 2.0; },
    step(dt) { if (mode !== 'poster') update(dt); st.ctl.state.target[0] += (x - st.ctl.state.target[0]) * 0.05; },
    readouts: () => { const M = P.mach; return [
      ['Speed', `Mach ${fmt(M, 2)} · ${fmt(M * 1235, 0)} km/h`],
      ['Pitch heard ahead', M < 1 ? `×${fmt(1 / (1 - M), 2)} higher` : 'Nothing until the shock arrives'],
      ['Pitch heard behind', `×${fmt(1 / (1 + M), 2)} (lower)`],
      ['Mach cone half-angle', M > 1 ? fmt(Math.asin(1 / M) * 180 / Math.PI, 1) + '°' : '—'],
      ['Booms heard by the red listener', String(booms)],
    ]; },
  });
}
