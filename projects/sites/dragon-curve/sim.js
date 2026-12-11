// The Heighway dragon: fold a strip of paper in half n times, then open every crease to 90°. The turn sequence
// (right/left) follows the regular paper-folding sequence. Here the creases open together from straight (0°) to 90°,
// and the curve climbs in height along its length so its winding is visible in 3D. Four copies tile the plane.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { order: 11, angle: 90, auto: 1, lift: 1, copies: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0907, cam: { radius: 30, posterRadius: 24, phi: 0.75, theta: 0.4, auto: 0.02 }, hemi: [0xfff4e0, 0x302020, 1.1], sun: [0xffffff, 1.5, 10, 20, 8] });
  const MAXN = 1 << 14; const es = edgeSet(MAXN * 4, 0.09, new THREE.MeshStandardMaterial({ roughness: 0.45 })); st.scene.add(es.mesh);
  st.scene.add(new THREE.GridHelper(60, 30, 0x302820, 0x1a1612)).position.y = -0.05;
  const turn = (i) => { let k = i; while ((k & 1) === 0) k >>= 1; return ((k >> 1) & 1) ? -1 : 1; }; // i from 1
  let T = 0, key = '', segs = 0; const c = new THREE.Color();
  function draw() {
    const n = Math.round(P.order), N = 1 << n, phi = P.angle * Math.PI / 180, L = 22 / Math.pow(Math.SQRT2, n) * (P.angle > 60 ? 1 : 0.7 + 0.3 * P.angle / 60); let e = 0; const copies = Math.round(P.copies);
    for (let cp = 0; cp < copies; cp++) { let x = 0, z = 0, dir = cp * Math.PI / 2; for (let i = 0; i < N; i++) { if (i > 0) dir += turn(i) * phi; const nx = x + L * Math.cos(dir), nz = z + L * Math.sin(dir); const y0 = P.lift * 4 * i / N, y1 = P.lift * 4 * (i + 1) / N; es.set(e++, [x, y0, z], [nx, y1, nz], c.setHSL((i / N * 0.8 + cp * 0.25) % 1, 0.75, 0.58).getHex()); x = nx; z = nz; } }
    es.done(e); segs = e;
  }
  draw();
  return sim({ st, P, set(k) { if (k === 'angle') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt * 0.25; P.angle = 90 * (0.5 - 0.5 * Math.cos(T)); } const k = [P.order, P.angle, P.lift, P.copies].map((v) => Math.round(v * 100)).join(); if (k !== key) { key = k; draw(); } },
    action(a) { if (a === 'fold') P.auto = 1; if (a === 'open') { P.auto = 0; P.angle = 90; } if (a === 'tile') { P.copies = 4; P.auto = 0; P.angle = 90; P.lift = 0; } if (a === 'one') P.copies = 1; if (a === 'flat') P.lift = P.lift ? 0 : 1; },
    readouts: () => { const n = Math.round(P.order); let s = ''; for (let i = 1; i <= 15; i++) s += turn(i) > 0 ? 'R' : 'L'; return [['Folds n', String(n)], ['Segments', (1 << n).toLocaleString('en-US') + (Math.round(P.copies) > 1 ? ' × ' + Math.round(P.copies) : '')], ['Crease angle', fmt(P.angle, 0) + '°'], ['Turn sequence', s + '…'], ['Boundary dimension', '≈ 1.5236'], ['Tiles the plane?', 'yes, 4 copies around a point']]; } });
}
