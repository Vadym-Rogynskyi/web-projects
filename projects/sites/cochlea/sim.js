// Cochlea — the snail-shaped inner ear turns sound into nerve signals. Along its coiled basilar membrane, each place
// resonates with one frequency: high notes near the base, low notes near the tip. A travelling wave grows, peaks at
// its place and dies away (von Békésy). Place follows the human Greenwood map f = 165.4·(10^(2.1x) − 0.88).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { freq: 1000, unroll: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0810, cam: { radius: 22, posterRadius: 17, phi: 0.75, theta: 0.4, target: [0, 1, 0], auto: 0.03 }, hemi: [0xffffff, 0x302040, 0.9], sun: [0xffffff, 1.2, 8, 15, 10] });
  const { scene } = st; const NU = 500, NV = 6, LEN = 35; // mm
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(NU * NV * 3), col = new Float32Array(NU * NV * 3), idx = [];
  for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV - 1; j++) { const a = i * NV + j, b = a + NV; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const membrane = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4 })); scene.add(membrane);
  const shell = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => { const x = i / 59, th = x * 2.6 * Math.PI * 2, r = 6 * Math.exp(-x * 1.25); return new THREE.Vector3(Math.cos(th) * r, x * 4, Math.sin(th) * r); })), 300, 1.1, 12, false), new THREE.MeshPhysicalMaterial({ color: 0xffe0c8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })); scene.add(shell);
  const place = (f) => Math.log10(f / 165.4 + 0.88) / 2.1; // 0 = apex, 1 = base
  const c = new THREE.Color(); let t = 0;
  function draw() {
    const xf = place(P.freq), k = P.unroll;
    for (let i = 0; i < NU; i++) { const x = i / (NU - 1); // x from base (0) to apex (1) along the coil
      const th = x * 2.6 * Math.PI * 2, r = 6 * Math.exp(-x * 1.25), cx = Math.cos(th) * r, cz = Math.sin(th) * r, cy = x * 4; const ux = -18 + x * 36, uy = 0, uz = 0;
      const xa = 1 - x; // apex-based coordinate used by the Greenwood map
      const env = xa > xf ? Math.exp(-(((xa - xf) / 0.035) ** 2)) : Math.exp(-((xf - xa) / 0.12)) * Math.min(1, (xa + 0.02) / 0.02); const amp = env * Math.sin(t * 10 - (1 - xa) * 120);
      const w = 0.25 + 0.55 * x; // membrane widens toward the apex
      for (let j = 0; j < NV; j++) { const v = j / (NV - 1) - 0.5, o = (i * NV + j) * 3; const px = cx + Math.cos(th) * v * w * 2, pz = cz + Math.sin(th) * v * w * 2, py = cy + amp * 0.6 * Math.cos(v * Math.PI);
        const qx = ux, qy = uy + amp * 1.2 * Math.cos(v * Math.PI), qz = v * w * 2; pos[o] = px + (qx - px) * k; pos[o + 1] = py + (qy - py) * k; pos[o + 2] = pz + (qz - pz) * k;
        c.setHSL(0.75 - 0.75 * x, 0.65, 0.35 + 0.45 * env); col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; } }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); shell.visible = k < 0.5;
  }
  draw();
  const NOTES = [[27.5, 'lowest piano A'], [262, 'middle C'], [1000, 'a whistle'], [4000, 'a smoke alarm'], [16000, 'a mosquito-tone ring']];
  return sim({ st, P, set() { draw(); },
    action(a) { const m = { low: 100, mid: 1000, high: 8000 }[a]; if (m) P.freq = m; if (a === 'unroll') P.unroll = P.unroll > 0.5 ? 0 : 1; draw(); },
    step(dt) { t += dt; draw(); },
    readouts: () => { const xa = place(P.freq), fromBase = (1 - xa) * LEN, near = NOTES.reduce((b, n) => Math.abs(Math.log(n[0] / P.freq)) < Math.abs(Math.log(b[0] / P.freq)) ? n : b); return [['Frequency', fmt(P.freq, 0) + ' Hz (near ' + near[1] + ')'], ['Peak position', fmt(fromBase, 1) + ' mm from the base'], ['Along the membrane', fmt((1 - xa) * 100, 0) + '% of 35 mm'], ['Hearing range', '20 Hz – 20,000 Hz'], ['Hair cells', '~3,500 inner, ~12,000 outer']]; } });
}
