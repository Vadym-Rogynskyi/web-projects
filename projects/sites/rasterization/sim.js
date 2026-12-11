// Rasterization — how a GPU turns triangles into pixels. A spinning low-poly model is projected onto a screen of
// chunky 3D pixels by a real software rasterizer: edge functions decide which pixels each triangle covers and a
// depth buffer keeps the nearest one. Pixel height shows depth; colour shows lighting.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { res: 40, model: 0, spin: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x06060c, cam: { radius: 34, posterRadius: 28, phi: 1.2, theta: 0.55, target: [4, 0, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const models = [new THREE.TorusKnotGeometry(1, 0.35, 48, 8), new THREE.IcosahedronGeometry(1.4, 1), new THREE.TorusGeometry(1.1, 0.45, 10, 20)];
  let src, tris = [], pix = null, N = 0;
  const wire = new THREE.Mesh(models[0], new THREE.MeshBasicMaterial({ color: 0x7fd0ff, wireframe: true, transparent: true, opacity: 0.6 })); wire.position.set(-9, 2, 0); wire.scale.setScalar(2.2); scene.add(wire);
  function setModel() { src = models[Math.round(P.model)].toNonIndexed(); wire.geometry = models[Math.round(P.model)]; }
  function setRes() { if (pix) scene.remove(pix); N = Math.round(P.res); pix = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N * N); pix.frustumCulled = false; scene.add(pix); }
  setModel(); setRes(); let ang = 0, frags = 0, covered = 0; const m4 = new THREE.Matrix4(), col = new THREE.Color(), rot = new THREE.Matrix4(), light = new THREE.Vector3(0.5, 0.7, 0.6).normalize();
  function raster() { const pos = src.attributes.position, z = new Float32Array(N * N).fill(Infinity), c = new Float32Array(N * N); rot.makeRotationFromEuler(new THREE.Euler(ang * 0.7, ang, 0)); wire.rotation.set(ang * 0.7, ang, 0); frags = 0; const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], s = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let t = 0; t < pos.count; t += 3) { for (let k = 0; k < 3; k++) { v[k].fromBufferAttribute(pos, t + k).applyMatrix4(rot); const d = 5 - v[k].z; s[k][0] = (v[k].x / d * 3.2 + 1) * N / 2; s[k][1] = (1 - v[k].y / d * 3.2) * N / 2; s[k][2] = d; }
      const nrm = new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).normalize(); const area = (s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[1][1] - s[0][1]) * (s[2][0] - s[0][0]); if (area >= 0) continue; // back-face cull
      const shade = 0.2 + 0.8 * Math.max(0, nrm.dot(light)); const x0 = Math.max(0, Math.floor(Math.min(s[0][0], s[1][0], s[2][0]))), x1 = Math.min(N - 1, Math.ceil(Math.max(s[0][0], s[1][0], s[2][0]))), y0 = Math.max(0, Math.floor(Math.min(s[0][1], s[1][1], s[2][1]))), y1 = Math.min(N - 1, Math.ceil(Math.max(s[0][1], s[1][1], s[2][1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = y + 0.5; const e = (a, b) => (s[b][0] - s[a][0]) * (py - s[a][1]) - (s[b][1] - s[a][1]) * (px - s[a][0]); const w0 = e(1, 2), w1 = e(2, 0), w2 = e(0, 1); if (w0 > 0 || w1 > 0 || w2 > 0) continue; frags++; const dz = (w0 * s[0][2] + w1 * s[1][2] + w2 * s[2][2]) / (w0 + w1 + w2); const i = y * N + x; if (dz < z[i]) { z[i] = dz; c[i] = shade; } } }
    covered = 0; const sz = 14 / N; for (let i = 0; i < N * N; i++) { const x = i % N, y = Math.floor(i / N); const h = z[i] < Infinity ? (7 - z[i]) * 1.4 : 0.05; if (z[i] < Infinity) covered++; m4.makeScale(sz * 0.92, sz * 0.92, Math.max(0.05, h)); m4.setPosition(4 + (x - N / 2) * sz, 7 - y * sz, h / 2 - 1); pix.setMatrixAt(i, m4); if (z[i] < Infinity) col.setHSL(0.55 - c[i] * 0.45, 0.85, 0.15 + c[i] * 0.55); else col.set(0x101018); pix.setColorAt(i, col); } pix.instanceMatrix.needsUpdate = true; pix.instanceColor.needsUpdate = true; }
  raster();
  return sim({ st, P, set(k) { if (k === 'res') setRes(); if (k === 'model') setModel(); raster(); },
    step(dt) { ang += dt * 0.5 * P.spin * (mode === 'poster' ? 0 : 1); raster(); },
    action(a) { if (a === 'low') { P.res = 12; setRes(); } if (a === 'high') { P.res = 64; setRes(); } const m = { knot: 0, ico: 1, torus: 2 }[a]; if (m !== undefined) { P.model = m; setModel(); } raster(); },
    readouts: () => [['Screen', N + ' × ' + N + ' pixels'], ['Triangles', String(src.attributes.position.count / 3)], ['Fragments tested', fmt(frags, 0)], ['Pixels covered', fmt(covered, 0)], ['Overdraw', covered ? fmt(frags / covered, 2) + '× (depth test keeps nearest)' : '—']] });
}
