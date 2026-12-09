// Newton's Cradle — five steel balls on strings. Lift one and one flies out the other side: collisions between
// equal masses swap velocities, conserving both momentum and energy. Lower the restitution and the
// motion bleeds into the whole row. Each ball is a pendulum; contacts are resolved as instant 1-D collisions.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { lift: 2, rest: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x101214, sky: [[0, '#202428'], [1, '#08090a']], cam: { radius: 10, posterRadius: 8, phi: 1.32, theta: 0.5, target: [0, 1.6, 0], auto: 0.03 }, hemi: [0xffffff, 0x404448, 1.3], sun: [0xffffff, 2, 4, 8, 6], fog: [0x101214, 16, 40] });
  const { scene } = st; const N = 5, R = 0.3, L = 2.6, Y0 = 3.6, g = 9.81;
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd6de, metalness: 0.55, roughness: 0.18 });
  const frameM = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.4 });
  [[-3, 4, 3, 0xbfd8ff], [3, 3, -2, 0xffe2c0]].forEach(([a, b, c2, col]) => { const L2 = new THREE.PointLight(col, 18, 20, 2); L2.position.set(a, b, c2); scene.add(L2); });
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.5 })); scene.add(base);
  [[-2, -1], [-2, 1], [2, -1], [2, 1]].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, Y0, 10), frameM); p.position.set(x, Y0 / 2, z); scene.add(p); });
  [-1, 1].forEach((z) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 10), frameM); b.rotation.z = Math.PI / 2; b.position.set(0, Y0, z); scene.add(b); });
  const balls = [], strings = [];
  for (let i = 0; i < N; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), steel); scene.add(b); balls.push(b); const sg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]); const s = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0x9aa0aa })); s.frustumCulled = false; scene.add(s); strings.push(s); }
  const px = (i) => (i - (N - 1) / 2) * 2 * R * 1.001;
  let th = new Float64Array(N), w = new Float64Array(N), hits = 0;
  function lift() { th.fill(0); w.fill(0); for (let i = 0; i < Math.round(P.lift); i++) th[i] = -0.6; hits = 0; }
  const x = (i) => px(i) + L * Math.sin(th[i]);
  function stepPhys(h) {
    for (let i = 0; i < N; i++) { w[i] += -g / L * Math.sin(th[i]) * h; th[i] += w[i] * h; }
    for (let pass = 0; pass < N * 2; pass++) { let any = false; for (let i = 0; i < N - 1; i++) { const gap = x(i + 1) - x(i) - 2 * R; const v1 = w[i] * L * Math.cos(th[i]), v2 = w[i + 1] * L * Math.cos(th[i + 1]); if (gap < 0 && v1 > v2) { const e = P.rest, n1 = ((1 - e) * v1 + (1 + e) * v2) / 2, n2 = ((1 + e) * v1 + (1 - e) * v2) / 2; w[i] = n1 / (L * Math.cos(th[i])); w[i + 1] = n2 / (L * Math.cos(th[i + 1])); hits++; any = true; } } if (!any) break; }
  }
  function draw() { for (let i = 0; i < N; i++) { const bx = x(i), by = Y0 - L * Math.cos(th[i]); balls[i].position.set(bx, by, 0); const a = strings[i].geometry.attributes.position; a.setXYZ(0, px(i), Y0, -1); a.setXYZ(1, bx, by, 0); a.setXYZ(2, px(i), Y0, 1); a.needsUpdate = true; } }
  lift(); if (mode === 'poster') { th[0] = -0.6; th[N - 1] = 0; } draw();
  const energy = () => { let E = 0; for (let i = 0; i < N; i++) E += 0.5 * (w[i] * L) ** 2 + g * L * (1 - Math.cos(th[i])); return E; };
  const mom = () => { let p = 0; for (let i = 0; i < N; i++) p += w[i] * L * Math.cos(th[i]); return p; };
  const E0 = { v: energy() };
  return sim({
    st, P,
    set(k) { if (k === 'lift') { lift(); E0.v = energy(); } },
    action(a) { if (a === 'drop') { lift(); E0.v = energy(); } if (a === 'one') { P.lift = 1; lift(); E0.v = energy(); } if (a === 'three') { P.lift = 3; lift(); E0.v = energy(); } },
    step(dt) { if (mode === 'poster') return; const n = Math.ceil(dt * 2000 * P.speed); for (let k = 0; k < n; k++) stepPhys(dt * P.speed / n); draw(); },
    readouts: () => [
      ['Balls lifted', String(Math.round(P.lift))],
      ['Restitution', fmt(P.rest, 2) + (P.rest >= 0.999 ? ' (perfectly elastic)' : '')],
      ['Energy left', fmt(E0.v > 0 ? energy() / E0.v * 100 : 100, 1) + '%'],
      ['Momentum', fmt(mom(), 2) + ' kg·m/s per kg'],
      ['Collisions', hits.toLocaleString('en-US')],
    ],
  });
}
