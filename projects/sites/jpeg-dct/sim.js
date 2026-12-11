// JPEG Compression — the image is cut into 8×8 blocks and each block is rewritten as a mix of 64 cosine patterns
// (the discrete cosine transform). Quantization divides by the standard JPEG table and rounds, throwing away fine
// detail the eye barely notices. Lower the quality and watch coefficients vanish and blocks appear.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const QT = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const C = (u) => (u ? 1 : Math.SQRT1_2), COS = []; for (let x = 0; x < 8; x++) for (let u = 0; u < 8; u++) COS[x * 8 + u] = Math.cos((2 * x + 1) * u * Math.PI / 16);
export async function create(canvas, { params, mode }) {
  const P = { quality: 30, block: 27, ...params };
  const st = stage(canvas, mode, { clear: 0x08080c, cam: { radius: 42, posterRadius: 36, phi: 1.2, theta: 0.1, target: [0, 4, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const N = 64;
  const img = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 120 + 80 * Math.sin(x * 0.09) * Math.cos(y * 0.07); if (Math.hypot(x - 40, y - 26) < 14) v = 230 - Math.hypot(x - 40, y - 26) * 3; if (x > 8 && x < 26 && y > 36 && y < 56) v = ((x + y) % 6 < 3) ? 40 : 200; v += (Math.sin(x * 1.7 + y * 2.3) * 6); img[y * N + x] = Math.max(0, Math.min(255, v)); }
  const mkTex = () => { const c = document.createElement('canvas'); c.width = c.height = N; const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return [c, t]; };
  const [c0, t0] = mkTex(), [c1, t1] = mkTex();
  const plane = (t, x, lbl) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, 6, 0); scene.add(m); const l = text(lbl, { size: 0.7, color: '#e8ecff' }); l.position.set(x, 11.8, 0); scene.add(l); return m; };
  plane(t0, -11, 'Original'); plane(t1, 11, 'Compressed');
  const sel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(10 / 8, 10 / 8)), new THREE.LineBasicMaterial({ color: 0xffd23a })); scene.add(sel);
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 1, 0.8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 64); bars.frustumCulled = false; scene.add(bars); const bl = text('DCT coefficients of the gold block (low → high frequency)', { size: 0.55, color: '#c8d0ff' }); bl.position.set(0, -0.6, 6); scene.add(bl);
  let out = new Float32Array(N * N), coefs = [], nz = 0, psnr = 0;
  function draw(c, arr) { const g = c.getContext('2d'), d = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, arr[i])); d.data[i * 4] = v; d.data[i * 4 + 1] = v * 0.95; d.data[i * 4 + 2] = v * 0.85 + 20; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); }
  function run() { const q = Math.max(1, Math.round(P.quality)), s = q < 50 ? 5000 / q : 200 - 2 * q; nz = 0; let se = 0; const bsel = Math.round(P.block);
    for (let by = 0; by < 8; by++) for (let bx = 0; bx < 8; bx++) { const F = new Float32Array(64); for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let sum = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) sum += (img[(by * 8 + y) * N + bx * 8 + x] - 128) * COS[x * 8 + u] * COS[y * 8 + v]; const val = 0.25 * C(u) * C(v) * sum; const qq = Math.max(1, Math.floor((QT[v * 8 + u] * s + 50) / 100)); F[v * 8 + u] = Math.round(val / qq) * qq; if (F[v * 8 + u] !== 0) nz++; }
      if (by * 8 + bx === bsel) coefs = Array.from(F);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let sum = 0; for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) sum += C(u) * C(v) * F[v * 8 + u] * COS[x * 8 + u] * COS[y * 8 + v]; const i = (by * 8 + y) * N + bx * 8 + x; out[i] = sum / 4 + 128; se += (out[i] - img[i]) ** 2; } }
    psnr = 10 * Math.log10(255 * 255 / (se / (N * N))); draw(c0, img); draw(c1, out); t0.needsUpdate = t1.needsUpdate = true;
    const bx = bsel % 8, by = Math.floor(bsel / 8); sel.position.set(11 - 5 + (bx + 0.5) * 10 / 8, 6 + 5 - (by + 0.5) * 10 / 8, 0.02);
    const m4 = new THREE.Matrix4(), col = new THREE.Color(); coefs.forEach((v, k) => { const u = k % 8, w = Math.floor(k / 8); const h = Math.min(6, Math.abs(v) / 40) + 0.03; m4.makeScale(1, h, 1); m4.setPosition((u - 3.5) * 1, 0, (w - 3.5) * 1 + 2); bars.setMatrixAt(k, m4); col.setHSL(v === 0 ? 0.65 : v > 0 ? 0.12 : 0.55, v === 0 ? 0.1 : 0.85, v === 0 ? 0.25 : 0.55); bars.setColorAt(k, col); }); bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true; }
  run(); let t = 0;
  return sim({ st, P, set() { run(); },
    step(dt) { if (mode === 'poster') return; t += dt; if (t > 2.5) { t = 0; P.block = (Math.round(P.block) + 9) % 64; run(); } },
    action(a) { if (a === 'high') P.quality = 90; if (a === 'mid') P.quality = 30; if (a === 'low') P.quality = 5; if (a === 'worst') P.quality = 1; run(); },
    readouts: () => [['Quality', String(Math.round(P.quality))], ['Non-zero coefficients', nz + ' of 4,096 (' + fmt(nz / 4096 * 100, 1) + '%)'], ['Approx. compression', fmt(4096 / Math.max(1, nz), 1) + '× fewer numbers'], ['PSNR', fmt(psnr, 1) + ' dB'], ['Selected block', '#' + Math.round(P.block)]] });
}
