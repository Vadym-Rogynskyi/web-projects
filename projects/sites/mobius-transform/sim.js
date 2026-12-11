// Möbius transformations revealed (after Arnold & Rogness, 2007). A checkered sphere sits on the complex plane; light
// from its north pole casts the pattern onto the plane (stereographic projection). Moving the sphere rigidly and
// projecting again gives every Möbius transformation f(z) = (az + b)/(cz + d): slides, rotations, zooms and inversions.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { motion: 0, speed: 0.5, grid: 8, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0b10, cam: { radius: 20, posterRadius: 16, phi: 1.0, theta: 0.5, target: [0, 1, 0], auto: 0.02 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.5, 6, 14, 8] });
  const { scene } = st; const R = 1.6, N = 180, SZ = 22;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0.92, roughness: 0.4 })); scene.add(ball);
  const pole = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffaa })); scene.add(pole); const lamp = new THREE.PointLight(0xffffcc, 3, 10); pole.add(lamp);
  const pg = new THREE.PlaneGeometry(SZ, SZ, N - 1, N - 1).rotateX(-Math.PI / 2); const col = new Float32Array(N * N * 3); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const plane = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ vertexColors: true })); scene.add(plane);
  const palette = [[0.95, 0.82, 0.35], [0.25, 0.55, 0.95], [0.95, 0.4, 0.45], [0.3, 0.85, 0.6]];
  let G = -1; function paint() { const n = Math.round(P.grid); G = n; for (let i = 0; i < n * 2; i++) for (let j = 0; j < n; j++) { const p = palette[(i + j) % 2 + (j < n / 2 ? 0 : 2)]; g.fillStyle = `rgb(${p[0] * 255},${p[1] * 255},${p[2] * 255})`; g.fillRect(i * cv.width / (n * 2), j * cv.height / n, cv.width / (n * 2) + 1, cv.height / n + 1); } tex.needsUpdate = true; }
  const pos = pg.attributes.position, q = new THREE.Quaternion(), qi = new THREE.Quaternion(), v = new THREE.Vector3(), c = new THREE.Vector3(), top = new THREE.Vector3(); let T = 0, kind = '';
  function cell(lp) { const n = G; const lon = Math.atan2(lp.z, -lp.x) / (2 * Math.PI) + 0.5, lat = Math.acos(Math.max(-1, Math.min(1, lp.y / R))) / Math.PI; const i = Math.floor(lon * n * 2), j = Math.floor(lat * n); const p = palette[((i + j) % 2 + 2) % 2 + (j < n / 2 ? 0 : 2)]; return p; }
  function draw() {
    const m = Math.round(P.motion), s = T; c.set(0, R, 0); q.identity();
    if (m === 0) c.x = 2.2 * Math.sin(s); if (m === 1) q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s); if (m === 2) c.y = R + 1.2 + 1.1 * Math.sin(s); if (m === 3) q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), s); if (m === 4) { c.set(1.6 * Math.sin(s * 0.7), R + 0.8 + 0.7 * Math.sin(s), 1.2 * Math.cos(s * 0.5)); q.setFromEuler(new THREE.Euler(s * 0.4, s * 0.6, 0)); }
    kind = ['translation (parabolic)', 'rotation (elliptic)', 'dilation (hyperbolic)', 'inversion-like (elliptic)', 'loxodromic (spiral)'][m];
    ball.position.copy(c); ball.quaternion.copy(q); qi.copy(q).invert(); top.set(c.x, c.y + R, c.z); pole.position.copy(top);
    const ox = top.x - c.x, oy = top.y - c.y, oz = top.z - c.z;
    for (let k = 0; k < N * N; k++) { const x = pos.getX(k), z = pos.getZ(k); const dx = x - top.x, dy = -top.y, dz = z - top.z; const b = dx * ox + dy * oy + dz * oz, a = dx * dx + dy * dy + dz * dz; const t = -2 * b / a; v.set(ox + t * dx, oy + t * dy, oz + t * dz).applyQuaternion(qi); const p = cell(v); const fade = 1 / (1 + 0.004 * (x * x + z * z)); col[k * 3] = p[0] * fade; col[k * 3 + 1] = p[1] * fade; col[k * 3 + 2] = p[2] * fade; }
    pg.attributes.color.needsUpdate = true;
  }
  paint(); if (mode === 'poster') { P.motion = 4; T = 1.3; } draw();
  return sim({ st, P, step(dt) { if (Math.round(P.grid) !== G) paint(); if (mode !== 'poster') T += dt * P.speed; draw(); },
    action(a) { const M = { slide: 0, spin: 1, zoom: 2, flip: 3, spiral: 4 }; if (a in M) { P.motion = M[a]; T = 0; } },
    readouts: () => [['Sphere motion', ['slide sideways', 'spin about vertical', 'lift and lower', 'roll over', 'all at once'][Math.round(P.motion)]], ['Möbius type', kind], ['Form', 'f(z) = (az + b)/(cz + d), ad − bc ≠ 0'], ['Projection', 'stereographic from the north pole'], ['Grid', Math.round(P.grid) * 2 + ' × ' + Math.round(P.grid) + ' squares on the sphere']] });
}
