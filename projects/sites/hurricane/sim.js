// Hurricane — a 3D tropical cyclone made of cloud parcels following a modified Rankine vortex:
// low-level inflow spirals in, rises in the eyewall, and spreads out (anticyclonically) at the top.
import * as THREE from 'three';
import { orbit, renderer, glowTexture } from '../kit/orbit.js';

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x02060f });
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 105 : 125, phi: 0.62, theta: 0.4, target: [0, 0, 0], auto: 0.02, max: 160 });
  const P = { ...params };
  // ocean and sunlight
  scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x0a1d33, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.position.set(60, 80, 30); scene.add(sun);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(220, 96), new THREE.MeshStandardMaterial({ color: 0x0b3a63, roughness: 0.35, metalness: 0.2 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.5; scene.add(sea);
  // cloud parcels
  const N = mode === 'embed' ? 14000 : 26000;
  const r = new Float32Array(N), th = new Float32Array(N), z = new Float32Array(N), seed = new Float32Array(N);
  const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  const mat = new THREE.PointsMaterial({ map: glowTexture(THREE), size: 2.6, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false });
  const clouds = new THREE.Points(g, mat); clouds.frustumCulled = false; scene.add(clouds);
  const RMAXW = 60; // outer radius of the storm (scene units ≈ 10 km)
  function spawn(i, anywhere) {
    // rainbands: favour logarithmic-spiral arms
    let rr, tt, tries = 0;
    do { rr = anywhere ? 4 + Math.pow(Math.random(), 0.8) * RMAXW : RMAXW * (0.85 + Math.random() * 0.15); tt = Math.random() * Math.PI * 2; tries++; }
    while (tries < 8 && Math.random() > 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.cos(2 * (tt - 1.6 * Math.log(rr + 1))), 3) && rr > P.eye * 2.2);
    r[i] = rr; th[i] = tt; z[i] = Math.random() * 2.5; seed[i] = Math.random();
  }
  for (let i = 0; i < N; i++) spawn(i, true);
  const wind = (rr) => { const Rm = P.eye * 1.6; return rr < Rm ? P.vmax * rr / Rm : P.vmax * Math.pow(Rm / rr, 0.55); };
  let clock = 0;
  const lightning = new THREE.PointLight(0xbcd4ff, 0, 60); scene.add(lightning);
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; },
    action(a) { if (a === 'reseed') for (let i = 0; i < N; i++) spawn(i, true); if (a === 'flip') P.hemi = P.hemi > 0 ? -1 : 1; },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      clock += dt; const sp = P.speed * dt; const dir = P.hemi >= 0 ? 1 : -1; // NH: counter-clockwise seen from above
      const Rm = P.eye * 1.6, top = 7 + P.vmax * 0.08;
      for (let i = 0; i < N; i++) {
        let rr = r[i], zz = z[i];
        const v = wind(rr) * 0.035;
        // low levels: inflow; eyewall: rise; top: outflow, turning anticyclonic far out
        let dr, dz;
        if (zz < 2.5 && rr > Rm * 1.05) { dr = -0.06 * (1 + v); dz = 0.004; }
        else if (rr <= Rm * 1.35 && zz < top) { dr = 0.01; dz = 0.35 + v * 0.4; }
        else { dr = 0.22; dz = -0.002; }
        const swirl = (zz > top * 0.8 && rr > Rm * 2.5 ? -0.25 : 1) * v / Math.max(rr, 1);
        rr += dr * sp * 6; zz += dz * sp * 6; th[i] += dir * swirl * sp * 6;
        if (rr > RMAXW * 1.15 || rr < P.eye * 0.9 && zz < top * 0.5) { spawn(i, false); continue; }
        if (zz > top) zz = top;
        r[i] = rr; z[i] = zz;
        const wob = Math.sin(seed[i] * 40 + clock) * 0.3;
        pos[i * 3] = Math.cos(th[i]) * rr; pos[i * 3 + 2] = Math.sin(th[i]) * rr; pos[i * 3 + 1] = zz + wob;
        // brighter, denser towers in the eyewall; grey low clouds outside
        const b = rr < Rm * 1.6 ? 1 : 0.7 + 0.3 * (zz / top);
        colr[i * 3] = colr[i * 3 + 1] = b * 0.95; colr[i * 3 + 2] = b;
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
      mat.size = 2.2 + P.vmax * 0.004;
      // eyewall lightning
      if (Math.random() < dt * 0.8 * (P.vmax / 60)) { const a = Math.random() * 6.28; lightning.position.set(Math.cos(a) * Rm * 1.4, 4, Math.sin(a) * Rm * 1.4); lightning.intensity = 400; }
      lightning.intensity *= Math.exp(-dt * 18);
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => {
      const ms = P.vmax, mph = ms * 2.237, kt = ms * 1.944;
      const cat = mph < 39 ? 'Tropical depression' : mph < 74 ? 'Tropical storm' : mph < 96 ? 'Category 1' : mph < 111 ? 'Category 2' : mph < 130 ? 'Category 3' : mph < 157 ? 'Category 4' : 'Category 5';
      const pres = 1010 - Math.pow(kt / 6.7, 1 / 0.644); // Atkinson–Holliday wind–pressure relation
      return [['Saffir–Simpson', cat], ['Max sustained wind', Math.round(mph) + ' mph · ' + Math.round(ms * 3.6) + ' km/h'], ['Central pressure ≈', Math.round(pres) + ' hPa'], ['Eye diameter ≈', Math.round(P.eye * 2 * 10) + ' km'], ['Rotation', P.hemi >= 0 ? 'Counter-clockwise (N. Hem.)' : 'Clockwise (S. Hem.)'], ['Cloud parcels', N.toLocaleString()]];
    },
  };
}
