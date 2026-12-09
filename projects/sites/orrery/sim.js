// Orrery — the eight planets where they really are today, from NASA JPL's Keplerian elements
// (Standish, valid 1800–2050). Distances are square-root compressed so the whole system fits.
import * as THREE from 'three';
import { orbit, renderer, stars, glowTexture } from '../kit/orbit.js';

const rad = Math.PI / 180;
// a(AU), e, I, L, long.peri, long.node — values at J2000 and rates per century
const EL = {
  Mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  Earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  Mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  Jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  Saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  Uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  Neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};
const LOOK = {
  Mercury: [0x9a9590, 0.7], Venus: [0xe8cf9a, 1.1], Earth: [0x3f7fd8, 1.15], Mars: [0xd4643a, 0.9],
  Jupiter: [0xd8b48a, 3.0], Saturn: [0xe6cf94, 2.5], Uranus: [0x9fe0e8, 1.8], Neptune: [0x4a6fe8, 1.75],
};
export function helio(name, jd, Mover) { // ecliptic J2000 heliocentric x,y,z in AU
  const T = (jd - 2451545) / 36525, [b, r] = EL[name];
  const a = b[0] + r[0] * T, e = b[1] + r[1] * T, I = (b[2] + r[2] * T) * rad, L = b[3] + r[3] * T, wb = b[4] + r[4] * T, O = (b[5] + r[5] * T) * rad;
  let M = Mover !== undefined ? Mover : (((L - wb) % 360 + 540) % 360 - 180) * rad;
  let E = M + e * Math.sin(M); for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E), w = wb * rad - O;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
  return [(cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp, (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp, sw * sI * xp + cw * sI * yp];
}
const SCALE = 14;
const toScene = ([x, y, z], v = new THREE.Vector3()) => { const r = Math.hypot(x, y, z) || 1e-9, k = SCALE * Math.sqrt(r) / r; return v.set(x * k, z * k, -y * k); };
const jdOf = (ms) => ms / 86400000 + 2440587.5;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
function label(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '600 30px system-ui, sans-serif'; x.fillStyle = color; x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillText(text, 128, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(8, 2, 1); return s;
}

export async function create(canvas, { params, mode }) {
  const P = { speed: 4, labels: 1, ...params };
  const R = renderer(THREE, canvas, { clear: 0x02030a }); R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.add(stars(THREE, 3000, 400, 0xffffff, 0.5));
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 3000);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 95 : 120, phi: 0.95, theta: 0.6, auto: 0.03, min: 15, max: 400 });
  scene.add(new THREE.PointLight(0xfff3dd, 3, 0, 0)); scene.add(new THREE.AmbientLight(0x404660, 0.6));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.2, 48, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); scene.add(sun);
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,220,140,1)', 'rgba(255,140,40,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  corona.scale.setScalar(26); scene.add(corona);
  const bodies = {};
  for (const name of Object.keys(EL)) {
    const [col, size] = LOOK[name];
    const g = new THREE.Group(); scene.add(g);
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 32, 16), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8, emissive: col, emissiveIntensity: 0.08 })); g.add(m);
    if (name === 'Saturn') { const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.3, size * 2.3, 64), new THREE.MeshStandardMaterial({ color: 0xd9c38c, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); ring.rotation.x = Math.PI / 2 - 0.47; g.add(ring); }
    if (name === 'Earth') { const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(120,180,255,0.9)', 'rgba(60,120,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.setScalar(5); g.add(halo); }
    const lab = label(name, '#' + new THREE.Color(col).offsetHSL(0, 0, 0.15).getHexString()); lab.position.y = size + 2; g.add(lab);
    // orbit path for the current epoch
    const pts = []; for (let k = 0; k <= 256; k++) pts.push(toScene(helio(name, 2451545 + 9000, (k / 256) * Math.PI * 2 - Math.PI)));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: name === 'Earth' ? 0x5f9cff : 0x3a4a6a, transparent: true, opacity: name === 'Earth' ? 0.8 : 0.5 }));
    scene.add(line);
    bodies[name] = { g, m, lab };
  }
  // the Earth–Mars line, glowing brighter near opposition
  const emG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const em = new THREE.Line(emG, new THREE.LineDashedMaterial({ color: 0xff8a5c, dashSize: 0.8, gapSize: 0.6, transparent: true, opacity: 0.7 })); scene.add(em);
  let simT = Date.now(), now = {};
  function update() {
    const jd = jdOf(simT);
    for (const name of Object.keys(EL)) { now[name] = helio(name, jd); toScene(now[name], bodies[name].g.position); bodies[name].lab.visible = P.labels > 0.5; bodies[name].m.rotation.y += 0.01; }
    emG.attributes.position.setXYZ(0, ...bodies.Earth.g.position.toArray()); emG.attributes.position.setXYZ(1, ...bodies.Mars.g.position.toArray());
    emG.attributes.position.needsUpdate = true; em.computeLineDistances();
  }
  function nextMarsClosest(from) {
    let best = Infinity, bt = from, prev = Infinity, rising = 0;
    for (let d = 1; d < 900; d++) {
      const t = from + d * 86400000, jd = jdOf(t), dd = dist(helio('Earth', jd), helio('Mars', jd));
      if (dd < best) { best = dd; bt = t; }
      if (dd > prev && best < prev) rising++; prev = dd; if (rising > 30 && best < 0.8) break;
    }
    return [bt, best];
  }
  let nextOpp = nextMarsClosest(simT), lastCheck = simT;
  update();
  const fmt = (ms) => new Date(ms).toISOString().slice(0, 10);
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; },
    action(a) {
      if (a === 'now') simT = Date.now();
      if (a === 'year') simT += 365.25 * 86400000;
      if (a === 'mars') simT = nextMarsClosest(simT + 86400000)[0];
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      if (mode !== 'poster') simT += dt * P.speed * 86400000;
      simT = Math.max(Date.UTC(1800, 0, 1), Math.min(Date.UTC(2050, 0, 1), simT));
      update(); ctl.update(dt); R.render(scene, cam);
    },
    readouts() {
      if (Math.abs(simT - lastCheck) > 20 * 86400000 || nextOpp[0] < simT) { nextOpp = nextMarsClosest(simT); lastCheck = simT; }
      const jd = jdOf(simT), em = dist(now.Earth, now.Mars), ej = dist(now.Earth, now.Jupiter);
      return [
        ['Date (UTC)', fmt(simT)],
        ['Earth–Mars', `${em.toFixed(2)} AU · ${(em * 8.317).toFixed(1)} light-min`],
        ['Next Mars close approach', `${fmt(nextOpp[0])} (${(nextOpp[1] * 149.6).toFixed(0)} M km)`],
        ['Earth–Jupiter', `${ej.toFixed(2)} AU`],
        ['Earth from Sun', `${Math.hypot(...now.Earth).toFixed(4)} AU`],
        ['Clock', P.speed === 0 ? 'Paused' : `${P.speed} days per second`],
      ];
    },
  };
}
