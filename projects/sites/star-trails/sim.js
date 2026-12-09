// Star Trails — a long-exposure photograph built in 3D. Earth turns 15° an hour, so every star draws
// an arc around the celestial pole, which sits at an altitude equal to your latitude.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { lat: 35.7, hours: 3, look: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x02040c, sun: false, hemi: [0x223355, 0x000000, 0.3], cam: { radius: 0.1, phi: 2.0, theta: 0, target: [0, 1.6, 0], auto: 0, min: 0.05, max: 0.2, fov: 70 } });
  const { scene, cam } = st;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.MeshBasicMaterial({ color: 0x050a1c, side: THREE.BackSide })));
  // foreground silhouettes: a ridge, pines and a cabin
  const sil = new THREE.MeshBasicMaterial({ color: 0x020203 });
  const ridge = new THREE.Shape(); ridge.moveTo(-300, -20); for (let x = -300; x <= 300; x += 6) ridge.lineTo(x, 10 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.11) * 3); ridge.lineTo(300, -20);
  for (const z of [-120, 120]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(ridge), sil); m.position.z = z; if (z > 0) m.rotation.y = Math.PI; scene.add(m); }
  const r0 = rand(9); for (let i = 0; i < 70; i++) { const a = r0() * 6.283, d = 30 + r0() * 40, h = 6 + r0() * 14; const t = new THREE.Mesh(new THREE.ConeGeometry(h * 0.22, h, 6), sil); t.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); scene.add(t); }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 32), sil); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  // the sky: stars on a sphere, rotated about the celestial pole; trails are arcs
  const NS = mode === 'embed' ? 900 : 1400, r = rand(4), dec = new Float32Array(NS), ra = new Float32Array(NS), mag = new Float32Array(NS), hue = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { dec[i] = Math.asin(r() * 2 - 1); ra[i] = r() * 6.283; mag[i] = Math.pow(r(), 3); hue[i] = r(); }
  dec[0] = 89.26 * Math.PI / 180; ra[0] = 0; mag[0] = 1; // Polaris, 0.74° from the pole
  const sky = new THREE.Group(); scene.add(sky);
  const SEG = 48, trailPos = new Float32Array(NS * SEG * 2 * 3), trailCol = new Float32Array(NS * SEG * 2 * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  const trails = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); trails.frustumCulled = false; sky.add(trails);
  const R = 300, c = new THREE.Color();
  function build() {
    const span = P.hours * 15 * Math.PI / 180; let k = 0;
    for (let i = 0; i < NS; i++) {
      c.setHSL(hue[i] < 0.3 ? 0.08 : hue[i] < 0.6 ? 0.6 : 0.12, hue[i] < 0.6 ? 0.6 : 0.1, 0.4 + 0.35 * mag[i]); const b = 0.25 + mag[i] * 0.9;
      for (let s = 0; s < SEG; s++) for (const t of [s, s + 1]) {
        const h = ra[i] + span * t / SEG, cd = Math.cos(dec[i]);
        trailPos[k] = R * cd * Math.cos(h); trailPos[k + 1] = R * Math.sin(dec[i]); trailPos[k + 2] = R * cd * Math.sin(h);
        const fade = 0.55 + 0.45 * (t / SEG); trailCol[k] = c.r * b * fade; trailCol[k + 1] = c.g * b * fade; trailCol[k + 2] = c.b * b * fade; k += 3;
      }
    }
    tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true;
    sky.rotation.set(0, 0, 0); sky.rotateX(-(90 - P.lat) * Math.PI / 180); // pole tilted down to altitude = latitude, toward north (−z)
  }
  build();
  const pole = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(180,200,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); pole.scale.setScalar(6); sky.add(pole); pole.position.set(0, R, 0);
  let look = 0;
  return sim({
    st, P,
    set() { build(); },
    action(a) { if (a === 'north') P.look = 0; if (a === 'south') P.look = 1; if (a === 'east') P.look = 2; },
    step(dt) { const L = Math.round(P.look) % 3, want = [0, Math.PI, -Math.PI / 2][L]; look += (want - look) * Math.min(1, dt * 2); st.ctl.state.theta = look; st.ctl.state.phi = Math.PI / 2 + (L === 0 ? Math.max(0.3, P.lat * 0.75 * Math.PI / 180) : 0.45); },
    readouts: () => [
      ['Latitude', fmt(P.lat, 1) + '°'],
      ['Exposure', fmt(P.hours, 1) + ' hours'],
      ['Arc each star draws', fmt(P.hours * 15.04, 0) + '°'],
      ['Celestial pole altitude', fmt(Math.abs(P.lat), 1) + '° above the ' + (P.lat >= 0 ? 'north' : 'south') + ' horizon'],
      ['Facing', ['North', 'South', 'East'][Math.round(P.look) % 3]],
    ],
  });
}
