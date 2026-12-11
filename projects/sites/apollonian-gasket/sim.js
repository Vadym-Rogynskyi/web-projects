// The Apollonian gasket: start with three mutually tangent circles inside a fourth, then fill every gap with the
// largest circle that fits, forever. Descartes' theorem gives each new circle: k' = 2(k₁+k₂+k₃) − k, and for centres
// (as complex numbers) k'z' = 2(k₁z₁+k₂z₂+k₃z₃) − kz. Starting from curvatures (−1, 2, 2, 3), every curvature is an integer.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const configs = [[-1, 2, 2, 3], [-2, 3, 6, 7], [-3, 4, 12, 13], [-6, 11, 14, 15]];
export async function create(canvas, { params, mode }) {
  const P = { config: 0, minr: 0.012, grow: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07070b, cam: { radius: 15, posterRadius: 11.5, phi: 0.7, theta: 0.2, auto: 0.03 }, hemi: [0xffffff, 0x222, 1.1], sun: [0xffffff, 1.6, 6, 14, 6] });
  const MAX = 6000, S = 5; const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.15 }), MAX); mesh.frustumCulled = false; st.scene.add(mesh);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(S, 0.05, 8, 160), new THREE.MeshStandardMaterial({ color: 0xffffff })); rim.rotation.x = Math.PI / 2; st.scene.add(rim);
  let circles = [], shown = 0, key = '', T = 0;
  function initial(cf) { // place circles for an integral root quadruple: outer k0<0, then k1 and k2 tangent, k3 from Descartes
    const [k0, k1, k2, k3] = cf, R0 = -1 / k0, r1 = 1 / k1, r2 = 1 / k2, r3 = 1 / k3; const c1 = [-(R0 - r1), 0]; const d12 = r1 + r2, d02 = R0 - r2; // circle 2 tangent to outer and circle 1
    const aa = R0 - r1, x2 = (d12 * d12 - d02 * d02 - aa * aa) / (2 * aa); const c2 = [x2, Math.sqrt(Math.max(0, d02 * d02 - x2 * x2))];
    const A = { k: k0, z: [0, 0] }, B = { k: k1, z: c1 }, C = { k: k2, z: c2 };
    // fourth from complex Descartes: kz = k0z0 + k1z1 + k2z2 ± 2√(k0k1z0z1 + k1k2z1z2 + k2k0z2z0)
    const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], sc = (a, s) => [a[0] * s, a[1] * s], sq = (a) => { const r = Math.hypot(a[0], a[1]), t = Math.atan2(a[1], a[0]) / 2; return [Math.sqrt(r) * Math.cos(t), Math.sqrt(r) * Math.sin(t)]; };
    const s = add(add(sc(A.z, A.k), sc(B.z, B.k)), sc(C.z, C.k)), p = add(add(sc(mul(A.z, B.z), A.k * B.k), sc(mul(B.z, C.z), B.k * C.k)), sc(mul(C.z, A.z), C.k * A.k)), rt = sc(sq(p), 2);
    let best = null; for (const sg of [1, -1]) { const z = sc(add(s, sc(rt, sg)), 1 / k3); const ok = Math.abs(Math.hypot(z[0] - B.z[0], z[1] - B.z[1]) - (r1 + r3)) + Math.abs(Math.hypot(z[0] - C.z[0], z[1] - C.z[1]) - (r2 + r3)); if (!best || ok < best.e) best = { e: ok, z }; }
    return [A, B, C, { k: k3, z: best.z }];
  }
  function build() {
    const cf = configs[Math.round(P.config)], q0 = initial(cf), R0 = -1 / cf[0]; circles = q0.slice(); const seen = new Set(circles.map((c) => Math.round(c.z[0] * 1e5) + ',' + Math.round(c.z[1] * 1e5) + ',' + c.k));
    const queue = [q0]; while (queue.length && circles.length < MAX) { const q = queue.shift(); for (let i = 0; i < 4; i++) { const o = q.filter((_, j) => j !== i); const k = 2 * (o[0].k + o[1].k + o[2].k) - q[i].k; if (k <= 0 || 1 / k < P.minr * R0) continue; const z = [0, 1].map((d) => (2 * (o[0].k * o[0].z[d] + o[1].k * o[1].z[d] + o[2].k * o[2].z[d]) - q[i].k * q[i].z[d]) / k); const key2 = Math.round(z[0] * 1e5) + ',' + Math.round(z[1] * 1e5) + ',' + Math.round(k); if (seen.has(key2)) continue; seen.add(key2); const c = { k, z }; circles.push(c); queue.push([...o, c]); } }
    circles.sort((a, b) => Math.abs(a.k) - Math.abs(b.k));
  }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw(frac) { const cf = configs[Math.round(P.config)], R0 = -1 / cf[0], sc = S / R0; let i = 0; const lim = Math.floor(circles.length * frac); for (const c of circles) { if (c.k < 0) continue; if (i >= lim) break; const r = 1 / c.k * sc, h = 0.12 + 0.95 / Math.pow(c.k / Math.abs(cf[0]), 0.55); m4.makeScale(r * 0.985, h, r * 0.985).setPosition(c.z[0] * sc, h / 2, c.z[1] * sc); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col.setHSL((Math.log(c.k) * 0.23) % 1, 0.75, 0.58)); i++; } mesh.count = i; shown = i; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  build(); draw(1);
  return sim({ st, P, step(dt) { const k = Math.round(P.config) + ':' + P.minr; if (k !== key) { key = k; build(); T = 0; } if (mode !== 'poster' && P.grow) { T += dt * 0.25; draw(Math.min(1, T * T)); } else draw(1); },
    action(a) { const M = { a: 0, b: 1, c: 2, d: 3 }; if (a in M) P.config = M[a]; if (a === 'deep') P.minr = 0.004; if (a === 'coarse') P.minr = 0.03; if (a === 'regrow') T = 0; },
    readouts: () => { const cf = configs[Math.round(P.config)]; const ks = circles.filter((c) => c.k > 0).map((c) => c.k); return [['Root quadruple', '(' + cf.join(', ') + ')'], ['Circles shown', shown.toLocaleString('en-US')], ['Largest curvature', String(Math.round(Math.max(...ks)))], ['All integers?', ks.every((k) => Math.abs(k - Math.round(k)) < 1e-6) ? 'yes ✓' : 'no'], ['Fractal dimension', '≈ 1.3057']]; } });
}
