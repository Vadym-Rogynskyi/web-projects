// Greenhouse Effect — sunlight warms the ground; the ground glows in infrared; greenhouse gases absorb some of that
// infrared and send part of it back down. A one-layer model: Tₛ = Tₑ·(2/(2−ε))^¼ with Tₑ = (S(1−α)/4σ)^¼.
// With albedo 0.3 and ε ≈ 0.78 it gives Earth's 288 K; with no absorbing gases, 255 K.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { eps: 0.78, albedo: 0.3, ...params };
  const st = stage(canvas, mode, { clear: 0x05070f, sky: [[0, '#05070f'], [1, '#14223a']], cam: { radius: 30, posterRadius: 24, phi: 1.35, theta: 0.4, target: [0, 6, 0], auto: 0.02 }, hemi: [0xffffff, 0x202030, 0.8], sun: [0xfff2dc, 1, 10, 30, 10] });
  const { scene } = st; const W = 30;
  const ground = new THREE.Mesh(new THREE.BoxGeometry(W, 1, 12), new THREE.MeshStandardMaterial({ color: 0x3a6a3a, roughness: 1 })); ground.position.y = -0.5; scene.add(ground);
  const layer = new THREE.Mesh(new THREE.BoxGeometry(W, 2, 12), new THREE.MeshStandardMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0.15, depthWrite: false })); layer.position.y = 9; scene.add(layer);
  const N = 1400, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), kind = new Uint8Array(N); // 0 free, 1 solar, 2 IR
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.9, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  const Te = () => Math.pow(1361 * (1 - P.albedo) / (4 * 5.670e-8), 0.25), Ts = () => Te() * Math.pow(2 / (2 - P.eps), 0.25);
  const emit = (k, x, y, z, vx, vy, vz) => { for (let i = 0; i < N; i++) if (!kind[i]) { kind[i] = k; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; const c = k === 1 ? [1, 0.9, 0.4] : [1, 0.25, 0.15]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; return; } };
  let acc = 0, back = 0, out = 0;
  function update(dt) {
    acc += dt * 70; while (acc >= 1) { acc--; emit(1, (Math.random() - 0.5) * W, 20, (Math.random() - 0.5) * 10, 0.4, -12, 0); }
    ground.material.color.setHSL(0.33 - Math.min(0.3, Math.max(0, (Ts() - 255) / 120)), 0.45, 0.32);
    for (let i = 0; i < N; i++) { if (!kind[i]) continue; const o = i * 3; pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt;
      if (kind[i] === 1 && pos[o + 1] <= 0) { if (Math.random() < P.albedo) { vel[o + 1] *= -1; col[o] = 0.8; col[o + 1] = 0.85; col[o + 2] = 1; kind[i] = 3; } else { kind[i] = 0; emit(2, pos[o], 0.1, pos[o + 2], (Math.random() - 0.5) * 4, 8, (Math.random() - 0.5) * 2); } }
      else if (kind[i] === 2 && vel[o + 1] > 0 && pos[o + 1] > 8 && pos[o + 1] < 8.4 && !vel.__) { if (Math.random() < P.eps) { if (Math.random() < 0.5) { vel[o + 1] = -8; back++; } else { vel[o + 1] = 8; out++; pos[o + 1] = 10.1; } kind[i] = 4; } else out++; }
      else if (kind[i] === 4 && vel[o + 1] < 0 && pos[o + 1] <= 0) { kind[i] = 0; emit(2, pos[o], 0.1, pos[o + 2], (Math.random() - 0.5) * 4, 8, (Math.random() - 0.5) * 2); }
      if (pos[o + 1] > 24 || Math.abs(pos[o]) > W / 2 + 2) { kind[i] = 0; }
      if (!kind[i]) pos[o + 1] = -99; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
  }
  for (let i = 0; i < (mode === 'poster' ? 240 : 1); i++) update(1 / 30);
  return sim({ st, P, set() { layer.material.opacity = 0.05 + 0.3 * P.eps; },
    action(a) { if (a === 'none') P.eps = 0; if (a === 'today') { P.eps = 0.78; P.albedo = 0.3; } if (a === 'more') P.eps = 0.9; if (a === 'snowball') P.albedo = 0.6; layer.material.opacity = 0.05 + 0.3 * P.eps; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['Surface temperature', fmt(Ts(), 0) + ' K (' + fmt(Ts() - 273.15, 0) + ' °C)'], ['Without greenhouse gases', fmt(Te(), 0) + ' K (' + fmt(Te() - 273.15, 0) + ' °C)'], ['Greenhouse warming', '+' + fmt(Ts() - Te(), 0) + ' K'], ['Infrared absorbed by the air', fmt(P.eps * 100, 0) + '%'], ['Sunlight reflected (albedo)', fmt(P.albedo * 100, 0) + '%']] });
}
