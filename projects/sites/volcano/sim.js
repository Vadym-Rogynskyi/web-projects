// Volcano — a stratovolcano cut open: a magma chamber feeds a conduit; when pressure builds past
// the rock's strength it erupts. The Volcanic Explosivity Index sets the height of the ash column.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const VEI = [ // index = VEI: [typical plume km, minimum erupted volume m³, example]
  [0.1, 1e4, 'Kīlauea lava flows'], [0.5, 1e4, 'Stromboli'], [3, 1e6, 'Etna paroxysms'], [10, 1e7, 'Nevado del Ruiz 1985'],
  [18, 1e8, 'Eyjafjallajökull 2010'], [25, 1e9, 'Mount St. Helens 1980'], [35, 1e10, 'Pinatubo 1991'], [43, 1e11, 'Tambora 1815'],
];
export async function create(canvas, { params, mode }) {
  const P = { vei: 4, rate: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x2a3038, sky: [[0, '#3a4352'], [0.45, '#8a8f98'], [0.52, '#c9b9a0'], [1, '#2a2622']], fog: [0x6a6e74, 60, 220], cam: { radius: 100, posterRadius: 82, phi: 1.22, theta: 0.45, target: [0, 18, 0], auto: 0.02 }, hemi: [0xdfe4ea, 0x3a2e24, 0.9], sun: [0xffe9cc, 1.7, -40, 60, 30] });
  const { scene } = st;
  // terrain: a cone with noise, cut away on the +z side to show the plumbing
  const geo = new THREE.PlaneGeometry(160, 160, 160, 160); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position.array, col = new Float32Array(p.length); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const n2 = (x, z) => Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin(x * 0.53 + z * 0.41) * 0.5;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], z = p[i + 2], r = Math.hypot(x, z);
    let h = Math.max(0, 26 * Math.exp(-Math.pow(r / 26, 1.6)) + n2(x, z) * 1.2); if (r < 4) h -= (4 - r) * 1.2; // crater
    p[i + 1] = h; const t = Math.min(1, h / 24); const c = new THREE.Color().setHSL(0.07 - t * 0.04, 0.25 - t * 0.15, 0.22 + t * 0.12); if (h < 1.5) c.setHSL(0.25, 0.3, 0.22);
    col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b;
  }
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.5)] }));
  st.R.localClippingEnabled = true; scene.add(land);
  // cutaway face: layered strata on the z = 0 plane
  const cut = new THREE.Shape(); cut.moveTo(-60, -22); for (let x = -60; x <= 60; x += 1) { const r = Math.abs(x); cut.lineTo(x, Math.max(0, 26 * Math.exp(-Math.pow(r / 26, 1.6)) - (r < 4 ? (4 - r) * 1.2 : 0))); } cut.lineTo(60, -22); cut.lineTo(-60, -22);
  const ct = document.createElement('canvas'); ct.width = 64; ct.height = 512; const cx = ct.getContext('2d'); for (let y = 0; y < 512; y += 16) { cx.fillStyle = `hsl(${20 + (y % 48)},${20 + (y % 32)}%,${18 + (y % 64) / 6}%)`; cx.fillRect(0, y, 64, 16); }
  const stTex = new THREE.CanvasTexture(ct); stTex.wrapS = stTex.wrapT = THREE.RepeatWrapping; stTex.repeat.set(1, 0.08);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(cut), new THREE.MeshStandardMaterial({ map: stTex, roughness: 1, side: THREE.DoubleSide })); face.position.z = 0.5; scene.add(face);
  const magmaMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3a0a, emissiveIntensity: 1.4, roughness: 0.6 });
  const chamber = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 16), magmaMat); chamber.scale.set(1.4, 0.55, 1); chamber.position.set(0, -14, 0.7); scene.add(chamber);
  const conduit = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 38, 16, 1, true), magmaMat); conduit.position.set(0, 5, 0.7); scene.add(conduit);
  const glow = new THREE.PointLight(0xff6a2a, 3, 80, 1.6); glow.position.set(0, 26, 4); scene.add(glow);
  // ash column + bombs as particles
  const N = 5000, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), kind = new Uint8Array(N);
  const ash = new THREE.BufferGeometry(); ash.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const ashPts = new THREE.Points(ash, new THREE.PointsMaterial({ size: 4.5, map: glowTexture(THREE, 'rgba(120,115,110,0.9)', 'rgba(80,76,72,0)'), transparent: true, depthWrite: false, color: 0x9a948c })); ashPts.frustumCulled = false; scene.add(ashPts);
  const NB = 600, bpos = new Float32Array(NB * 3), bvel = new Float32Array(NB * 3); const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const bombs = new THREE.Points(bg, new THREE.PointsMaterial({ size: 1.2, map: glowTexture(THREE, 'rgba(255,200,90,1)', 'rgba(255,80,20,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); bombs.frustumCulled = false; scene.add(bombs);
  for (let i = 0; i < N; i++) { life[i] = -1; pos[i * 3 + 1] = -999; } for (let i = 0; i < NB; i++) bpos[i * 3 + 1] = -999;
  let pressure = 0.4, erupting = 0, clock = 0, eruptions = 0, ai = 0, bi = 0;
  const SCALE = 1.4; // scene units per km of plume height
  function emit(dt) {
    const v = VEI[Math.round(P.vei)], H = v[0] * SCALE, n = Math.ceil(dt * (40 + 140 * P.vei));
    for (let k = 0; k < n; k++) { const i = ai++ % N; pos[i * 3] = (Math.random() - 0.5) * 3; pos[i * 3 + 1] = 24; pos[i * 3 + 2] = (Math.random() - 0.5) * 3; const s = Math.sqrt(2 * 9.8 * 0.08 * (H + 2)); vel[i * 3] = (Math.random() - 0.5) * 2; vel[i * 3 + 1] = s * (0.6 + Math.random() * 0.5); vel[i * 3 + 2] = (Math.random() - 0.5) * 2; life[i] = 0; kind[i] = Math.random() < 0.5; }
    for (let k = 0; k < n / 4 && P.vei >= 1; k++) { const i = bi++ % NB; bpos[i * 3] = 0; bpos[i * 3 + 1] = 24; bpos[i * 3 + 2] = 0; const a = Math.random() * 6.28, sp = 6 + Math.random() * 10 * Math.sqrt(P.vei); bvel[i * 3] = Math.cos(a) * sp * 0.4; bvel[i * 3 + 1] = sp; bvel[i * 3 + 2] = Math.sin(a) * sp * 0.4; }
  }
  function update(dt) {
    const v = VEI[Math.round(P.vei)], H = v[0] * SCALE + 24, wind = 2.5;
    for (let i = 0; i < N; i++) {
      if (life[i] < 0) continue; life[i] += dt;
      const y = pos[i * 3 + 1];
      if (y < H) { vel[i * 3 + 1] -= 0.8 * dt; } else { vel[i * 3 + 1] *= 0.9; vel[i * 3] += (Math.random() - 0.5) * 6 * dt + wind * dt; vel[i * 3 + 2] += (Math.random() - 0.5) * 6 * dt; } // umbrella cloud spreads at the top
      vel[i * 3] *= 0.995; vel[i * 3 + 2] *= 0.995;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (life[i] > 18 || pos[i * 3 + 1] < 0) { life[i] = -1; pos[i * 3 + 1] = -999; }
    }
    for (let i = 0; i < NB; i++) { if (bpos[i * 3 + 1] < -100) continue; bvel[i * 3 + 1] -= 9.8 * dt; bpos[i * 3] += bvel[i * 3] * dt; bpos[i * 3 + 1] += bvel[i * 3 + 1] * dt; bpos[i * 3 + 2] += bvel[i * 3 + 2] * dt; if (bpos[i * 3 + 1] < 0) bpos[i * 3 + 1] = -999; }
    ash.attributes.position.needsUpdate = true; bg.attributes.position.needsUpdate = true;
  }
  function tick(dt) {
    clock += dt;
    if (erupting > 0) { erupting -= dt; pressure = Math.max(0, pressure - dt * 0.12); emit(dt); if (erupting <= 0) pressure = 0.1; }
    else { pressure += dt * 0.05 * P.rate; if (pressure >= 1) { erupting = 6 + P.vei * 2; eruptions++; } }
    magmaMat.emissiveIntensity = 1 + pressure * 1.2 + (erupting > 0 ? 1 : 0); glow.intensity = erupting > 0 ? 6 : 1 + pressure * 2;
    chamber.scale.set(1.4 + pressure * 0.15, 0.55 + pressure * 0.06, 1 + pressure * 0.1);
    update(dt);
  }
  if (mode === 'poster') { P.vei = 5; pressure = 1; for (let k = 0; k < 300; k++) tick(1 / 30); }
  else for (let k = 0; k < 120; k++) tick(1 / 30);
  return sim({
    st, P,
    set(k) { if (k === 'vei') P.vei = Math.round(P.vei); },
    action(a) { if (a === 'erupt') { pressure = 1; erupting = 6 + P.vei * 2; eruptions++; } },
    step(dt) { if (mode !== 'poster') tick(dt); },
    readouts: () => { const v = VEI[Math.round(P.vei)]; return [
      ['Explosivity (VEI)', String(Math.round(P.vei))],
      ['Ash column height', v[0] < 1 ? 'Lava fountains, no tall column' : `about ${v[0]} km`],
      ['Erupted volume', `~${v[1].toExponential(0).replace('e+', ' × 10^')} m³`],
      ['Example', v[2]],
      ['Chamber pressure', erupting > 0 ? 'Erupting!' : fmt(pressure * 100, 0) + '% of rock strength'],
      ['Eruptions', String(eruptions)],
    ]; },
  });
}
