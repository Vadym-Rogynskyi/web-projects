// Pendulum Wave — N pendulums whose lengths are tuned so pendulum k makes (base + k) swings per cycle.
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x0b0a10 });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0b0a10, 14, 34);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const ctl = orbit(cam, { radius: mode === 'embed' ? 17 : mode === 'poster' ? 12.5 : 16, phi: 1.2, theta: 1.05, target: [0, 1.4, 0], auto: 0.05 });
  const P = { ...params };
  const g = 9.81;
  scene.add(new THREE.HemisphereLight(0xc9d4ff, 0x20180c, 0.5));
  const key = new THREE.SpotLight(0xffe8c8, 260, 40, 0.55, 0.5); key.position.set(4, 12, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const rim = new THREE.PointLight(0x7a8cff, 40, 30); rim.position.set(-6, 4, -5); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.55, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -2.2; floor.receiveShadow = true; scene.add(floor);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a2633, metalness: 0.8, roughness: 0.3 });
  const group = new THREE.Group(); scene.add(group);
  let pends = [], N = 0, T = P.cycle, base = 51, topY = 4.6, simT = mode === 'poster' ? P.cycle * 0.17 : 0;
  const ballMats = [];
  function build() {
    group.clear(); pends = []; N = Math.round(P.count); T = P.cycle; base = Math.round(P.base);
    const span = 9, z0 = -span / 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, span + 1), frameMat); bar.position.set(0, topY, 0); bar.castShadow = true; group.add(bar);
    for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, topY + 2.2, 16), frameMat); leg.position.set(0, (topY - 2.2) / 2, sz * (span / 2 + 0.5)); leg.castShadow = true; group.add(leg); }
    // physical lengths L_k = g (T / (2π (base + k)))², rescaled to fit the frame
    const Ls = Array.from({ length: N }, (_, k) => g * (T / (2 * Math.PI * (base + k))) ** 2);
    const scale = 5.6 / Ls[0];
    for (let k = 0; k < N; k++) {
      const L = Ls[k], len = L * scale, z = z0 + (k + 0.5) * (span / N);
      const pivot = new THREE.Group(); pivot.position.set(0, topY, z); group.add(pivot);
      const hue = k / N;
      const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setHSL(0.55 + hue * 0.45, 0.8, 0.55), metalness: 0.3, roughness: 0.15, clearcoat: 1, emissive: new THREE.Color().setHSL(0.55 + hue * 0.45, 0.9, 0.25), emissiveIntensity: 0.25 });
      ballMats.push(mat);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 6), new THREE.MeshBasicMaterial({ color: 0xbfc4d6 })); str.position.y = -len / 2; pivot.add(str);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(Math.min(0.26, (span / N) * 0.42), 32, 16), mat); ball.position.y = -len; ball.castShadow = true; pivot.add(ball);
      pends.push({ pivot, L, omega: Math.sqrt(g / L), ball });
    }
  }
  build();
  let phaseText = '';
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'count' || k === 'cycle' || k === 'base') { build(); simT = 0; } },
    action(a) { if (a === 'restart') simT = 0; if (a === 'half') simT = T / 2; },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      simT += dt * P.speed;
      const A = P.amp * Math.PI / 180;
      for (const p of pends) {
        const th = A * Math.cos(p.omega * simT);
        p.pivot.rotation.z = th;
      }
      const f = (simT % T) / T;
      const nearest = [[0, 'All in line'], [1 / 2, 'Two interleaved rows'], [1 / 3, 'Three rows'], [2 / 3, 'Three rows'], [1 / 4, 'Four rows'], [3 / 4, 'Four rows'], [1, 'All in line']].reduce((b, c) => Math.abs(c[0] - f) < Math.abs(b[0] - f) ? c : b);
      phaseText = Math.abs(nearest[0] - f) < 0.012 ? nearest[1] : f < 0.1 || f > 0.9 ? 'Snake wave' : 'Shifting patterns';
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => [
      ['Cycle time', T + ' s'], ['Elapsed', (simT % T).toFixed(1) + ' s'],
      ['Pattern', phaseText], ['Pendulums', N],
      ['Shortest', (pends[N - 1].L * 100).toFixed(1) + ' cm'], ['Longest', (pends[0].L * 100).toFixed(1) + ' cm'],
    ],
  };
}
