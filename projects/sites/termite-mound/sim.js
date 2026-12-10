// Termite Mound — a cathedral termite mound has no fan, yet it breathes. In the day the sunlit outer wall is warmer
// than the core, so air rises in the thin outer channels and sinks in the central chimney; at night the walls are
// cooler and the flow reverses. These daily flips flush out CO₂ (King, Ocko & Mahadevan 2015).
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, swing: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x8ab8e0, sky: [[0, '#4a8ad0'], [1, '#e8d8b8']], cam: { radius: 30, posterRadius: 23, phi: 1.35, theta: -0.78, target: [0, 6, 0], auto: 0.02 }, hemi: [0xffffff, 0x6a4a2a, 1], sun: [0xfff2dc, 1.4, 20, 30, 10], fog: [0xe8d8b8, 50, 130] });
  const { scene } = st; const sky = scene.background;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 48), new THREE.MeshStandardMaterial({ color: 0xc8904a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const prof = []; for (let i = 0; i <= 30; i++) { const y = i / 30 * 14; prof.push(new THREE.Vector2(Math.max(0.3, 5.5 * Math.pow(1 - y / 14.5, 0.7) + 0.4 * Math.sin(y * 2)), y)); }
  const mound = new THREE.Mesh(new THREE.LatheGeometry(prof, 64, 0, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0xb0703a, roughness: 1, side: THREE.DoubleSide, flatShading: true })); scene.add(mound);
  const nest = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.MeshStandardMaterial({ color: 0x6a4024, roughness: 1 })); nest.position.y = 1.4; nest.scale.y = 0.6; scene.add(nest);
  const N = 900, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3), u = new Float32Array(N), ang = new Float32Array(N); for (let i = 0; i < N; i++) { u[i] = Math.random(); ang[i] = Math.PI * 1.5 + Math.random() * Math.PI * 0.5; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const air = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false })); air.frustumCulled = false; scene.add(air);
  const sunM = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe08a })); scene.add(sunM);
  let hour = mode === 'poster' ? 13 : 8; const c = new THREE.Color();
  const loop = (s) => { // closed loop: up the outer channel, across the top, down the chimney, across the bottom
    if (s < 0.4) { const y = 1 + s / 0.4 * 11; return [4.6 * Math.pow(1 - y / 14.5, 0.7) - 0.4, y]; } if (s < 0.5) { const f = (s - 0.4) / 0.1, y = 12; return [(4.6 * Math.pow(1 - 12 / 14.5, 0.7) - 0.4) * (1 - f), y]; } if (s < 0.9) { const y = 12 - (s - 0.5) / 0.4 * 11; return [0, y]; } const f = (s - 0.9) / 0.1; return [f * (4.6 * Math.pow(1 - 1 / 14.5, 0.7) - 0.4), 1]; };
  function update(dt) {
    hour = (hour + dt * 0.8 * P.speed) % 24; const day = Math.sin((hour - 6) / 12 * Math.PI), dT = day * 6 * P.swing; // wall − core temperature, °C
    const sa = (hour - 6) / 12 * Math.PI; sunM.position.set(Math.cos(sa) * 40, Math.sin(sa) * 30, -20); sunM.visible = day > -0.05;
    const dayness = Math.max(0, Math.min(1, day * 2 + 0.3)); scene.background = null; st.R.setClearColor(new THREE.Color(0x0a1020).lerp(new THREE.Color(0x8ab8e0), dayness));
    const v = dT * 0.012; for (let i = 0; i < N; i++) { u[i] = (u[i] + v * dt * 3 + 1) % 1; const [r, y] = loop(u[i]); pp[i * 3] = Math.sin(ang[i]) * (r + (i % 5) * 0.06); pp[i * 3 + 1] = y; pp[i * 3 + 2] = Math.cos(ang[i]) * (r + (i % 5) * 0.06); const co2 = u[i] > 0.85 || u[i] < 0.1 ? 1 : 0.3; c.setRGB(0.6 + 0.4 * co2, 0.8 - 0.3 * co2, 1 - 0.6 * co2); pc[i * 3] = c.r; pc[i * 3 + 1] = c.g; pc[i * 3 + 2] = c.b; } pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    update.dT = dT;
  }
  update(0.016);
  return sim({ st, P, action(a) { if (a === 'noon') hour = 13; if (a === 'night') hour = 1; if (a === 'dawn') hour = 6.5; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => { const dT = update.dT; return [['Time of day', String(Math.floor(hour)).padStart(2, '0') + ':' + String(Math.floor(hour % 1 * 60)).padStart(2, '0')], ['Outer wall vs core', (dT >= 0 ? '+' : '') + fmt(dT, 1) + ' °C'], ['Flow', Math.abs(dT) < 0.6 ? 'nearly still (switching)' : dT > 0 ? 'up the outer channels, down the chimney' : 'up the chimney, down the outer channels'], ['Mound height', 'about 2–3 m (shown cut away)'], ['Termites inside', 'up to ~1 million']]; } });
}
