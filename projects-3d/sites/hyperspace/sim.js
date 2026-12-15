// Jump to hyperspace: thousands of stars stretch into streaks as speed rises. Each star is a line whose length grows
// with velocity, coloured blue ahead and red behind like a relativistic Doppler shift.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 0.3, auto: 1, count: 6000, ...params };
  const st = stage(canvas, mode, { clear: 0x000003, hemi: false, sun: false, cam: { radius: 0.01, posterRadius: 0.01, phi: Math.PI / 2, theta: 0, auto: 0, min: 0.01, max: 0.02, fov: 75 } });
  const N = 9000, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), col = new Float32Array(N * 6); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending })); lines.frustumCulled = false; st.scene.add(lines);
  const S = []; for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 1.5 + Math.random() * 40; S.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -Math.random() * 400 }); }
  const tun = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 800, 48, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2244aa, transparent: true, opacity: 0, side: THREE.BackSide })); st.scene.add(tun);
  let T = 0, v = 0;
  function step(dt) { T += dt; if (P.auto && mode !== 'poster') P.speed = Math.max(0.05, 0.5 - 0.5 * Math.cos(T * 0.35)) ; v += (P.speed - v) * Math.min(1, dt * 2); const n = Math.round(P.count), speed = 4 + v * 400;
    for (let i = 0; i < n; i++) { const s = S[i]; s.z += speed * dt; if (s.z > 2) { s.z -= 400; const a = Math.random() * 6.283, r = 1.5 + Math.random() * 40; s.x = Math.cos(a) * r; s.y = Math.sin(a) * r; } const L = 0.2 + v * v * 60; pos.set([s.x, s.y, s.z, s.x, s.y, s.z - L], i * 6); const b = Math.min(1, (s.z + 400) / 300); col.set([0.6 * b, 0.7 * b, b, 0.9 * b * v, 0.3 * b * v, 0.4 * b * v], i * 6); }
    g.setDrawRange(0, n * 2); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; tun.material.opacity = 0.15 * v * v; st.cam.position.set(Math.sin(T * 0.3) * v * 0.3, Math.cos(T * 0.4) * v * 0.3, 0); st.cam.lookAt(0, 0, -100); }
  if (mode === 'poster') { P.speed = 0.8; for (let k = 0; k < 120; k++) step(1 / 30); } else step(0.01);
  st.ctl.update = () => {};
  return sim({ st, P, set(k) { if (k === 'speed') P.auto = 0; }, step(dt) { if (mode !== 'poster') step(dt); else { st.cam.position.set(0, 0, 0); st.cam.lookAt(0, 0, -100); } },
    action(a) { if (a === 'jump') { P.auto = 0; P.speed = 1; } if (a === 'cruise') { P.auto = 0; P.speed = 0.15; } if (a === 'stop') { P.auto = 0; P.speed = 0; } if (a === 'cycle') P.auto = 1; },
    readouts: () => [['Throttle', fmt(v * 100, 0) + '%'], ['Stars', Math.round(P.count).toLocaleString('en-US')], ['Streak length', fmt(0.2 + v * v * 60, 1) + ' units'], ['Effect', 'motion streaks + Doppler tint'], ['Physics', 'artistic, not relativistic']] });
}
