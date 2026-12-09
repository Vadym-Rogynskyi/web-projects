// Exoplanet Transit — a planet crosses its star and blocks a tiny fraction of its light. The dip in
// brightness, drawn live as a light curve, reveals the planet's size and its orbital period.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const SYSTEMS = [ // name, Rp/Rs, period (days), star colour, planet colour, star radius (suns), a/Rs
  ['Earth seen from afar', 0.00917, 365.25, 0xfff1d0, 0x3f7fd8, 1, 215],
  ['HD 209458 b (hot Jupiter)', 0.121, 3.525, 0xfff3d8, 0xd8a26a, 1.16, 8.8],
  ['TRAPPIST-1 e', 0.071, 6.10, 0xff6a3a, 0x9a8c7a, 0.119, 29],
  ['Kepler-16 b-like giant', 0.085, 228.8, 0xffd2a0, 0xc9b38a, 0.65, 90],
];
export async function create(canvas, { params, mode }) {
  const P = { system: 1, speed: 1, inc: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x020309, starsN: 2600, starsR: 300, sun: false, hemi: [0x445577, 0x000000, 0.35], cam: { radius: 24, posterRadius: 19, phi: 1.5, theta: 0, target: [0, -1.6, 0], auto: 0 } });
  const { scene } = st;
  const starMat = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(0xfff1d0) } }, vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 col; varying vec3 vN; void main(){ float mu = max(0.0, vN.z); float ld = 1.0 - 0.6*(1.0-mu) - 0.15*(1.0-mu)*(1.0-mu); gl_FragColor = vec4(col*ld*1.15, 1.0); }' });
  const star = new THREE.Mesh(new THREE.SphereGeometry(4, 64, 32), starMat); scene.add(star);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,240,210,0.8)', 'rgba(255,200,120,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); glow.scale.setScalar(16); scene.add(glow);
  const light = new THREE.PointLight(0xffffff, 2, 0, 0); scene.add(light);
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshStandardMaterial({ roughness: 0.8 })); scene.add(planet);
  // light curve panel
  const panel = new THREE.Group(); panel.position.set(0, -6.4, 0); scene.add(panel);
  panel.add(new THREE.Mesh(new THREE.PlaneGeometry(22, 4.4), new THREE.MeshBasicMaterial({ color: 0x0b1020, transparent: true, opacity: 0.85 })));
  const NC = 400, curve = new Float32Array(NC * 3), cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(curve, 3));
  const line = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: 0x7ef0c0 })); line.position.z = 0.05; panel.add(line);
  const base = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-10.5, 1.6, 0.03), new THREE.Vector3(10.5, 1.6, 0.03)]), new THREE.LineDashedMaterial({ color: 0x40506a, dashSize: 0.3, gapSize: 0.2 })); base.computeLineDistances(); panel.add(base);
  const hist = [];
  let phase = -1, flux = 1, depthMax = 0, transits = 0, inT = false;
  const sys = () => SYSTEMS[Math.round(P.system) % SYSTEMS.length];
  function setup() { const s = sys(); starMat.uniforms.col.value.set(s[3]); planet.material.color.set(s[4]); planet.scale.setScalar(Math.max(0.06, s[1] * 4)); hist.length = 0; depthMax = 0; }
  // overlap of two discs (planet radius p, star radius 1, separation d), with simple limb darkening weight
  function blocked(d, p) { if (d >= 1 + p) return 0; let area; if (d <= 1 - p) area = p * p; else { const a1 = p * p * Math.acos((d * d + p * p - 1) / (2 * d * p)), a2 = Math.acos((d * d + 1 - p * p) / (2 * d)), a3 = 0.5 * Math.sqrt((-d + p + 1) * (d + p - 1) * (d - p + 1) * (d + p + 1)); area = (a1 + a2 - a3) / Math.PI; } const mu = Math.sqrt(Math.max(0, 1 - Math.min(1, d) ** 2)); return area * (1 - 0.6 * (1 - mu) - 0.15 * (1 - mu) ** 2) / (1 - 0.6 / 3 - 0.15 / 6); }
  function update(dt) {
    const s = sys(); phase += dt * 0.12 * P.speed; if (phase > 1) phase = -1; // the stretch of orbit around the transit
    const ar = s[6], ang = phase * 3 / ar, x = Math.sin(ang) * ar, y = P.inc;
    planet.position.set(x * 4, y * 4, 6); light.position.set(0, 0, 0);
    const d = Math.hypot(x, y), f = 1 - blocked(d, s[1]); flux = f; depthMax = Math.max(depthMax, 1 - f);
    if (f < 1 && !inT) { inT = true; transits++; } if (f >= 1) inT = false;
    hist.push(f); if (hist.length > NC) hist.shift();
    const scale = 3.0 / Math.max(0.0002, (s[1] * s[1]) * 1.3);
    hist.forEach((v, i) => { curve[i * 3] = -10.5 + i / NC * 21; curve[i * 3 + 1] = Math.max(-2, 1.6 - (1 - v) * scale); curve[i * 3 + 2] = 0; });
    cg.setDrawRange(0, hist.length); cg.attributes.position.needsUpdate = true;
    panel.lookAt(st.cam.position);
  }
  setup(); for (let k = 0; k < (mode === 'poster' ? 260 : 60); k++) update(1 / 30);
  return sim({
    st, P,
    set(k) { if (k === 'system') setup(); },
    action(a) { if (a === 'next') { P.system = (Math.round(P.system) + 1) % SYSTEMS.length; setup(); } },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => { const s = sys(); return [
      ['System', s[0]],
      ['Brightness now', fmt(flux * 100, 4) + '%'],
      ['Transit depth (Rp/Rs)²', s[1] ** 2 < 0.001 ? fmt(s[1] ** 2 * 1e6, 0) + ' ppm' : fmt(s[1] ** 2 * 100, 2) + '%'],
      ['Planet radius', `${fmt(s[1] * s[5] * 109.1, 2)} Earth radii`],
      ['Orbital period', `${fmt(s[2], 2)} days`],
      ['Transits watched', String(transits)],
    ]; },
  });
}
