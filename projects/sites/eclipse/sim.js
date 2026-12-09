// Eclipse — the Moon is 400 times smaller than the Sun and, by coincidence, about 400 times
// closer. Its shadow cone just reaches Earth: total when the Moon is near, annular when it's far.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const RS = 696000, RM = 1737.4, RE = 6371, DSUN = 149.6e6;
export async function create(canvas, { params, mode }) {
  const P = { dist: 363000, offset: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x02030a, starsN: 2200, starsR: 300, sun: false, hemi: [0x334466, 0x000000, 0.25], cam: { radius: 26, posterRadius: 21, phi: 1.25, theta: -1.15, target: [8, 0, 0], auto: 0.02 } });
  const { scene, R, cam } = st;
  // scene units: Earth radius 3; Earth–Moon distance compressed to 16 units
  const ER = 3, sunDir = new THREE.Vector3(-1, 0, 0);
  const sunL = new THREE.DirectionalLight(0xfff3df, 2.6); sunL.position.copy(sunDir).multiplyScalar(-40).negate(); scene.add(sunL);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,245,220,1)', 'rgba(255,190,80,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sunGlow.scale.setScalar(30); sunGlow.position.set(-120, 0, 0); scene.add(sunGlow);
  const tex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1b5f97'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#4c8a3e'; [[90, 70, 70, 50], [130, 160, 40, 70], [255, 85, 60, 90], [300, 60, 150, 50], [410, 170, 45, 30]].forEach(([a, b, w, h]) => { x.beginPath(); x.ellipse(a, b, w, h, 0.4, 0, 7); x.fill(); }); x.fillStyle = '#eef4f8'; x.fillRect(0, 0, 512, 14); x.fillRect(0, 242, 512, 14); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const earth = new THREE.Mesh(new THREE.SphereGeometry(ER, 64, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); earth.position.set(16, 0, 0); scene.add(earth);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(ER * RM / RE, 48, 24), new THREE.MeshStandardMaterial({ color: 0x9c968c, roughness: 1 })); scene.add(moon);
  // shadow cones (umbra dark, penumbra soft) as open cones from the Moon toward Earth
  const umbra = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x223355, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(umbra, pen);
  const spotU = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.85, depthWrite: false }));
  const spotP = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  scene.add(spotP, spotU);
  // inset: what an observer at the centre of the shadow sees
  const sky = new THREE.Scene(); const skyCam = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0, 10); skyCam.position.z = 5;
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(230,240,255,1)', 'rgba(150,180,255,0)'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }));
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshBasicMaterial({ color: 0x05060a }));
  moonDisc.position.z = 0.1; corona.position.z = -0.1; sky.add(corona, sunDisc, moonDisc); sky.background = new THREE.Color(0x0a1830);
  let clock = 0, type = '', umbraKm = 0, cover = 0;
  function update() {
    const off = P.offset + (mode === 'poster' ? 0 : Math.sin(clock * 0.25 * P.speed) * 0.9); // Moon slides across the Sun
    const dm = 16 * P.dist / 384400;
    moon.position.set(16 - dm, off * 0.6, 0);
    // umbra length from similar triangles: L = d_moon_sun * RM / (RS - RM)
    const Lkm = (DSUN - P.dist) * RM / (RS - RM), dEarth = P.dist - RE; // to Earth's near surface
    umbraKm = 2 * RM * (1 - dEarth / Lkm); // negative → antumbra (annular)
    const s = ER / RE, mr = RM * s, toE = dm - ER;
    umbra.scale.set(1, toE, 1); umbra.geometry.dispose(); umbra.geometry = new THREE.CylinderGeometry(Math.max(0.01, Math.abs(umbraKm) / 2 * s), mr, 1, 48, 1, true);
    umbra.rotation.z = -Math.PI / 2; umbra.position.set(moon.position.x + toE / 2, moon.position.y * (1 - 0.5), 0);
    const penKm = 2 * RM + 2 * dEarth * (RS + RM) / DSUN;
    pen.geometry.dispose(); pen.geometry = new THREE.CylinderGeometry(penKm / 2 * s, mr, 1, 48, 1, true); pen.scale.set(1, toE, 1); pen.rotation.z = -Math.PI / 2; pen.position.copy(umbra.position);
    // shadow spots on the day side of Earth
    const hitY = moon.position.y; const onEarth = Math.abs(hitY) < ER;
    const surf = new THREE.Vector3(16 - Math.sqrt(Math.max(0, ER * ER - hitY * hitY)) - 0.02, hitY, 0);
    spotU.visible = spotP.visible = onEarth;
    spotU.position.copy(surf); spotP.position.copy(surf).x -= 0.01; spotU.lookAt(surf.clone().add(new THREE.Vector3(-1, 0, 0))); spotP.quaternion.copy(spotU.quaternion);
    spotU.scale.setScalar(Math.max(0.02, Math.abs(umbraKm) / 2 * s)); spotP.scale.setScalar(penKm / 2 * s);
    spotU.material.color.set(umbraKm > 0 ? 0x000000 : 0x332211);
    // sky view
    const angSun = 2 * Math.atan(RS / DSUN), angMoon = 2 * Math.atan(RM / dEarth);
    const k = angMoon / angSun; moonDisc.scale.setScalar(k);
    const sep = hitY / ER * 1.4; moonDisc.position.x = sep;
    const d = Math.abs(sep), r1 = 0.5, r2 = 0.5 * k;
    if (d >= r1 + r2) cover = 0; else if (d <= Math.abs(r2 - r1)) cover = Math.min(1, (r2 * r2) / (r1 * r1)); else { const a1 = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)), a2 = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2)), a3 = 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)); cover = (a1 + a2 - a3) / (Math.PI * r1 * r1); }
    const total = cover >= 0.999 && k >= 1;
    type = cover <= 0 ? 'No eclipse here' : total ? 'Total' : (d <= Math.abs(r2 - r1) && k < 1) ? 'Annular (ring of fire)' : 'Partial';
    corona.scale.setScalar(total ? 2.6 : 0.01); sky.background.setRGB(0.04 + 0.2 * (1 - cover), 0.07 + 0.35 * (1 - cover), 0.12 + 0.55 * (1 - cover));
  }
  update();
  return sim({
    st, P,
    action(a) { if (a === 'perigee') P.dist = 357000; if (a === 'apogee') P.dist = 406000; if (a === 'center') { P.offset = 0; clock = 0; } },
    step(dt) { clock += dt; update(); },
    render(dt) {
      st.ctl.update(dt); const w = R.domElement.width, h = R.domElement.height;
      R.setScissorTest(false); R.setViewport(0, 0, w / R.getPixelRatio(), h / R.getPixelRatio()); R.render(scene, cam);
      const sz = Math.min(w, h) / R.getPixelRatio() * 0.3; R.setScissorTest(true); R.setScissor(16, 16, sz, sz); R.setViewport(16, 16, sz, sz); R.render(sky, skyCam); R.setScissorTest(false);
    },
    readouts: () => [
      ['Moon distance', fmt(P.dist, 0) + ' km'],
      ['Moon vs Sun size in the sky', `${fmt(2 * Math.atan(RM / (P.dist - RE)) / (2 * Math.atan(RS / DSUN)) * 100, 1)}%`],
      ['At the shadow centre', type],
      ['Sun covered', fmt(cover * 100, 0) + '%'],
      [umbraKm > 0 ? 'Path of totality width' : 'Antumbra width', fmt(Math.abs(umbraKm), 0) + ' km'],
    ],
  });
}
