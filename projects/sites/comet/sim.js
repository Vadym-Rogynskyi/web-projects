// Comet — Halley's Comet on its real 76-year ellipse (a = 17.8 AU, e = 0.967). Near the Sun its ice
// boils off into two tails: a straight blue ion tail blown directly away from the Sun, and a curved dust tail.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const A = 17.83, E = 0.967, PERIOD = 75.32, PERI = Date.UTC(1986, 1, 9);
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, tails: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x02030a, starsN: 3000, starsR: 500, sun: false, hemi: [0x445577, 0x000000, 0.3], cam: { radius: 46, posterRadius: 14, phi: 1.0, theta: 0.6, auto: 0.01, far: 4000 } });
  const { scene } = st; const S = 5; // scene units per AU, with a square-root squeeze beyond 2 AU
  const sq = (r) => (r < 2 ? r : 2 + Math.sqrt(r - 2) * 2.2) * S;
  scene.add(new THREE.PointLight(0xfff2dc, 3, 0, 0));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })));
  const sg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,220,140,1)', 'rgba(255,150,40,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sg.scale.setScalar(10); scene.add(sg);
  for (const [r, c] of [[1, 0x3f7fd8], [1.52, 0xd4643a], [5.2, 0xd8b48a], [9.5, 0xe6cf94]]) { const pts = []; for (let k = 0; k <= 128; k++) { const t = k / 128 * 6.283; pts.push(new THREE.Vector3(Math.cos(t) * sq(r), 0, Math.sin(t) * sq(r))); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.35 }))); }
  const tiltM = new THREE.Matrix4().makeRotationX(0.3); // orbit tilted out of the planets' plane (Halley's actually runs backwards at 162°)
  const posAt = (M) => { let Ea = M; for (let k = 0; k < 30; k++) Ea -= (Ea - E * Math.sin(Ea) - M) / (1 - E * Math.cos(Ea)); const x = A * (Math.cos(Ea) - E), y = A * Math.sqrt(1 - E * E) * Math.sin(Ea), r = Math.hypot(x, y), k = sq(r) / r; return { v: new THREE.Vector3(x * k, 0, -y * k).applyMatrix4(tiltM), r }; };
  const orbitPts = []; for (let k = 0; k <= 400; k++) orbitPts.push(posAt(k / 400 * 2 * Math.PI - Math.PI).v);
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbitPts), new THREE.LineDashedMaterial({ color: 0x9fd8ff, dashSize: 1, gapSize: 0.8, transparent: true, opacity: 0.45 }))).children;
  scene.children[scene.children.length - 1].computeLineDistances();
  const nucleus = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), new THREE.MeshStandardMaterial({ color: 0x5a524a, roughness: 1 })); scene.add(nucleus);
  const coma = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(200,255,240,1)', 'rgba(120,220,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); scene.add(coma);
  const NT = 6000, tp = new Float32Array(NT * 3), tv = new Float32Array(NT * 3), tl = new Float32Array(NT).fill(99), tk = new Uint8Array(NT), tc = new Float32Array(NT * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  const tail = new THREE.Points(tg, new THREE.PointsMaterial({ size: 0.4, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); tail.frustumCulled = false; scene.add(tail);
  let simT = mode === 'poster' ? PERI - 20 * 86400000 : Date.now(), ti = 0, cur = posAt(0), prev = null, vel = new THREE.Vector3();
  const meanAnom = (t) => { const f = ((((t - PERI) / (PERIOD * 365.25 * 86400000)) % 1) + 1) % 1; const M = f * 2 * Math.PI; return M > Math.PI ? M - 2 * Math.PI : M; };
  function update(dt) {
    const M = meanAnom(simT); cur = posAt(M); if (prev) vel.copy(cur.v).sub(prev).divideScalar(Math.max(dt, 1e-3)); prev = cur.v.clone();
    nucleus.position.copy(cur.v); coma.position.copy(cur.v);
    const activity = P.tails * Math.max(0, Math.min(1, (4 - cur.r) / 3.5)); coma.scale.setScalar(0.4 + activity * 3.5);
    const away = cur.v.clone().normalize(), n = Math.floor(activity * 70 * Math.min(dt * 60, 3));
    for (let k = 0; k < n; k++) { const i = ti++ % NT, ion = k % 2 === 0; tk[i] = ion ? 1 : 0; tl[i] = 0; tp[i * 3] = cur.v.x; tp[i * 3 + 1] = cur.v.y; tp[i * 3 + 2] = cur.v.z;
      const sp = ion ? 9 + Math.random() * 6 : 1.2 + Math.random() * 1.5, j = ion ? 0.25 : 0.6;
      tv[i * 3] = away.x * sp + (Math.random() - 0.5) * j - (ion ? 0 : vel.x * 0.5); tv[i * 3 + 1] = away.y * sp + (Math.random() - 0.5) * j - (ion ? 0 : vel.y * 0.5); tv[i * 3 + 2] = away.z * sp + (Math.random() - 0.5) * j - (ion ? 0 : vel.z * 0.5); }
    for (let i = 0; i < NT; i++) { if (tl[i] > 3) { tp[i * 3 + 1] = -999; continue; } tl[i] += dt; for (let c = 0; c < 3; c++) tp[i * 3 + c] += tv[i * 3 + c] * dt; const f = Math.max(0, 1 - tl[i] / 3) * 0.14; if (tk[i]) { tc[i * 3] = 0.35 * f; tc[i * 3 + 1] = 0.6 * f; tc[i * 3 + 2] = 1 * f; } else { tc[i * 3] = 1 * f; tc[i * 3 + 1] = 0.85 * f; tc[i * 3 + 2] = 0.55 * f; } }
    tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true;
  }
  if (mode === 'poster') { for (let k = 0; k < 200; k++) { simT += 0.1 * 86400000; update(1 / 30); } st.ctl.state.target = cur.v.toArray(); }
  else update(0.016);
  return sim({
    st, P,
    action(a) { if (a === 'now') simT = Date.now(); if (a === 'perihelion') simT = PERI + Math.round((Date.now() - PERI) / (PERIOD * 365.25 * 86400000)) * PERIOD * 365.25 * 86400000 - 60 * 86400000; if (a === 'follow') st.ctl.state.target = cur.v.toArray(); if (a === 'sun') st.ctl.state.target = [0, 0, 0]; },
    step(dt) {
      if (mode === 'poster') return; const fast = cur.r < 3 ? 0.06 : 1; // slow down near the Sun so the tails can be seen
      simT += dt * P.speed * 365.25 * 86400000 * fast * 0.5; update(dt);
    },
    readouts: () => { const vk = 29.78 * Math.sqrt(2 / cur.r - 1 / A); return [
      ['Date', new Date(simT).toISOString().slice(0, 10)],
      ['Distance from the Sun', fmt(cur.r, 2) + ' AU'],
      ['Speed', fmt(vk, 1) + ' km/s'],
      ['Tails', cur.r < 4 ? 'Active' : 'Frozen, no tail'],
      ['Next perihelion', '28 July 2061'],
    ]; },
  });
}
