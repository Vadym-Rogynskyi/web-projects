// Bioluminescent Bay — a night lagoon where dinoflagellates flash blue whenever the water is disturbed.
// Paddles, fish and raindrops trigger light; moonlight (from the real Moon phase) washes it out.
import * as THREE from 'three';
import { orbit, renderer, glowTexture } from '../kit/orbit.js';
import { ephem } from '../moonwatch/sim.js';

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x01030a });
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x01030a, 30, 90);
  const cam = new THREE.PerspectiveCamera(48, 1, 0.1, 300);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 19 : 23, phi: mode === 'poster' ? 1.12 : 1.33, theta: 0.2, target: [0, 0, 0], auto: 0.025, min: 10, max: 60 });
  const P = { ...params };
  const moon = ephem(new Date());
  const glow = glowTexture(THREE, 'rgba(160,240,255,1)', 'rgba(40,140,255,0)');
  // sky: stars + Milky Way band
  const sg = new THREE.BufferGeometry(), NS = 4000, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3);
  for (let i = 0; i < NS; i++) {
    const band = Math.random() < 0.55; let th = Math.random() * Math.PI * 2, ph = band ? Math.PI / 2 - 0.15 + (Math.random() - 0.5) * 0.35 * Math.random() : Math.acos(Math.random());
    const r = 140, x = r * Math.sin(ph) * Math.cos(th), y = r * Math.cos(ph), z = r * Math.sin(ph) * Math.sin(th);
    // tilt the band across the sky
    sp.set([x, Math.abs(y * 0.4 + z * 0.9) + 4, z * 0.4 - y * 0.9 - 20], i * 3);
    const c = 0.6 + Math.random() * 0.4; sc.set([c * 0.9, c * 0.92, c], i * 3);
  }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.7, vertexColors: true, transparent: true, depthWrite: false }); scene.add(new THREE.Points(sg, starMat));
  // mangroves around the lagoon
  const mangMat = new THREE.MeshBasicMaterial({ color: 0x020507 });
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + Math.random() * 0.05, r = 34 + Math.random() * 6, h = 3 + Math.random() * 4;
    const m = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 2.2, 8, 6), mangMat); m.scale.y = 0.65; m.position.set(Math.cos(a) * r, h, Math.sin(a) * r); scene.add(m);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, h, 4), mangMat); t.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); scene.add(t);
  }
  // water surface
  const N = 120, wg = new THREE.PlaneGeometry(80, 80, N, N); wg.rotateX(-Math.PI / 2);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x03080f, roughness: 0.55, metalness: 0.15 });
  const water = new THREE.Mesh(wg, wMat); scene.add(water);
  const moonLight = new THREE.DirectionalLight(0xbfd2ff, 0.2); moonLight.position.set(-30, 25, -40); scene.add(moonLight);
  const amb = new THREE.AmbientLight(0x223355, 0.3); scene.add(amb);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: 0xf1eedf, transparent: true })); moonDisc.position.set(-60, 45, -100); moonDisc.lookAt(0, 0, 0); scene.add(moonDisc);
  // light particles (the dinoflagellate flashes), pooled
  const MAXL = 9000, lp = new Float32Array(MAXL * 3), la = new Float32Array(MAXL), life = new Float32Array(MAXL); let lHead = 0;
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('alpha', new THREE.BufferAttribute(la, 1));
  const lMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: glow }, size: { value: 60 } },
    vertexShader: 'attribute float alpha; varying float vA; uniform float size; void main(){ vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*(0.4+alpha)/-mv.z; gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vec3(.35,.85,1.)*t.rgb, t.a*vA); }' });
  const lightPts = new THREE.Points(lg, lMat); lightPts.frustumCulled = false; scene.add(lightPts);
  let flashCount = 0, flashLog = [];
  const wave = (x, z, t) => Math.sin(x * 0.35 + t * 0.9) * 0.08 + Math.sin(z * 0.5 - t * 1.1) * 0.06 + Math.sin((x + z) * 0.9 + t * 1.7) * 0.03;
  function spark(x, z, n, spread, up = 0.2) {
    const dens = P.density;
    for (let i = 0; i < n * dens; i++) {
      const k = lHead++ % MAXL; const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
      lp[k * 3] = x + Math.cos(a) * r; lp[k * 3 + 2] = z + Math.sin(a) * r; lp[k * 3 + 1] = wave(x, z, clock) + Math.random() * up - 0.05;
      life[k] = 0.6 + Math.random() * 0.9; la[k] = 1;
    }
    flashCount++; flashLog.push(clock);
  }
  // actors: a kayak paddling a loop, fish darting, raindrops
  const kayak = new THREE.Group(); scene.add(kayak);
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 3.2, 4, 12), new THREE.MeshStandardMaterial({ color: 0x0b1420, roughness: 0.6 })); hull.rotation.z = Math.PI / 2; hull.scale.y = 1; kayak.add(hull);
  const paddler = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), new THREE.MeshStandardMaterial({ color: 0x0a0f18 })); paddler.position.y = 0.6; kayak.add(paddler);
  const fish = Array.from({ length: 14 }, () => ({ x: (Math.random() - 0.5) * 50, z: (Math.random() - 0.5) * 50, a: Math.random() * 6.28, v: 2 + Math.random() * 4, t: Math.random() * 5 }));
  let clock = 0, lastStroke = 0, wake = [];
  if (mode === 'poster') { clock = 3; P.moon = 0; }
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); lMat.uniforms.size.value = 150 * h / 800 * dpr; },
    set(k, v) { P[k] = v; },
    action(a) { if (a === 'splash') for (let i = 0; i < 6; i++) spark((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 80, 2.2, 0.6); if (a === 'school') fish.forEach((f) => (f.v = 9)); },
    pointer(x, y, down, kind) { ctl.pointer(x, y, down, kind); if (kind === 'down') { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x * 2 - 1, -(y * 2 - 1)), cam); const p = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) spark(p.x, p.z, 160, 1.6, 0.5); } },
    wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      clock += dt;
      // water waves
      const pos = wg.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, wave(pos.getX(i), pos.getZ(i), clock)); pos.needsUpdate = true; wg.computeVertexNormals();
      // moonlight from real phase, scaled by the "moon" control (0 = moon set)
      const ml = moon.illum * P.moon;
      moonLight.intensity = 0.05 + ml * 0.6; amb.intensity = 0.2 + ml * 0.4; moonDisc.material.opacity = P.moon > 0.05 ? 0.3 + moon.illum * 0.7 : 0; starMat.opacity = 1 - ml * 0.7;
      const visibility = Math.max(0.15, 1 - ml * 0.85);
      // kayak on a figure-eight
      const kt = clock * 0.06 * P.paddle;
      const kx = Math.sin(kt) * 16, kz = Math.sin(kt * 2) * 7, dx = Math.cos(kt) * 16, dz = Math.cos(kt * 2) * 14;
      kayak.position.set(kx, wave(kx, kz, clock) + 0.15, kz); kayak.rotation.y = Math.atan2(-dz, dx);
      if (clock - lastStroke > 0.9 / Math.max(0.2, P.paddle)) {
        lastStroke = clock; const side = Math.floor(clock * 2) % 2 ? 1 : -1; const nx = -dz, nz = dx, nl = Math.hypot(nx, nz) || 1;
        spark(kx + (nx / nl) * 1.4 * side, kz + (nz / nl) * 1.4 * side, 90, 0.8, 0.35);
      }
      if (Math.random() < dt * 20) spark(kx - (dx / 18) * 2.5 + (Math.random() - 0.5), kz - (dz / 18) * 2.5 + (Math.random() - 0.5), 6, 0.6); // wake
      for (const f of fish) { f.t -= dt; if (f.t < 0) { f.a += (Math.random() - 0.5) * 2; f.v = 1.5 + Math.random() * 5; f.t = 0.5 + Math.random() * 2; } f.v *= 0.995; f.x += Math.cos(f.a) * f.v * dt; f.z += Math.sin(f.a) * f.v * dt; if (Math.hypot(f.x, f.z) > 26) f.a += Math.PI; if (Math.random() < dt * 14) spark(f.x, f.z, 5 + f.v * 1.5, 0.35, 0.05); }
      if (P.rain > 0) for (let i = 0; i < P.rain * dt * 60; i++) spark((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 4, 0.12, 0.02);
      if (mode === 'poster' && (clock < 3.2 || Math.random() < 0.5)) { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28; spark(Math.sin(a) * 16, Math.sin(a * 2) * 7, 60, 1.4, 0.3); } fish.forEach((f) => spark(f.x, f.z, 40, 0.8, 0.1)); }
      // fade
      for (let k = 0; k < MAXL; k++) if (la[k] > 0) { life[k] -= dt; la[k] = Math.max(0, Math.min(1, life[k] * 1.4)) * visibility; }
      lg.attributes.position.needsUpdate = true; lg.attributes.alpha.needsUpdate = true;
      while (flashLog.length && flashLog[0] < clock - 1) flashLog.shift();
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => {
      const ml = moon.illum * P.moon;
      const rating = ml < 0.15 ? 'Excellent' : ml < 0.4 ? 'Good' : ml < 0.7 ? 'Fair' : 'Poor';
      return [['Tonight’s Moon', (moon.illum * 100).toFixed(0) + '% lit'], ['Viewing', rating], ['Disturbances / s', flashLog.length], ['Glow brightness', Math.round(Math.max(0.15, 1 - ml * 0.85) * P.density * 100) + '%'], ['Dinoflagellates', Math.round(P.density * 400).toLocaleString() + 'k / gal (model)'], ['Total flashes', flashCount.toLocaleString()]];
    },
  };
}
