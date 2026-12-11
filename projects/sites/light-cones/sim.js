// Light cones in 2+1-dimensional spacetime (time points up, c = 1). Events inside the upper cone can be reached from
// the origin (future), inside the lower cone could have caused it (past), outside are 'elsewhere'. Changing the
// observer's velocity v applies a Lorentz boost: the cone never changes, but the order of spacelike events can flip.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { v: 0, auto: 1, n: 70, ...params };
  const st = stage(canvas, mode, { clear: 0x07080e, cam: { radius: 26, posterRadius: 21, phi: 1.2, theta: 0.75, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const H = 7;
  const coneMat = (c) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 });
  const up = new THREE.Mesh(new THREE.ConeGeometry(H, H, 64, 1, true), coneMat(0xffd27a)); up.rotation.x = Math.PI; up.position.y = H / 2; const dn = new THREE.Mesh(new THREE.ConeGeometry(H, H, 64, 1, true), coneMat(0x7ab0ff)); dn.position.y = -H / 2; scene.add(up, dn);
  const wireU = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.ConeGeometry(H, H, 24, 1, true)), new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.25 })); wireU.rotation.x = Math.PI; wireU.position.y = H / 2; scene.add(wireU);
  const now = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })); now.rotation.x = -Math.PI / 2; scene.add(now);
  const tAx = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2 * H + 2, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(tAx);
  const tl = label('time', { size: 0.6, color: '#dfe6ff' }); tl.position.set(0, H + 1.6, 0); scene.add(tl);
  const origin = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(origin);
  const EV = []; for (let i = 0; i < 160; i++) EV.push([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 2 * H * 0.9]);
  const evm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 160); evm.frustumCulled = false; scene.add(evm);
  const wl = [-0.7, -0.3, 0.3, 0.6].map((u, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), new THREE.MeshStandardMaterial({ color: [0x8aff9a, 0x6ae0d2, 0xf29ac7, 0xc78af2][i], emissive: 0x111111 })); scene.add(m); return { u, x0: [-4, 3, -2, 5][i], y: [3, -4, 5, -2][i], m }; });
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let T = 0, cnt = { f: 0, p: 0, e: 0, before: 0 };
  const boost = (x, t, v) => { const g = 1 / Math.sqrt(1 - v * v); return [g * (x - v * t), g * (t - v * x)]; };
  function draw() {
    const v = P.v; cnt = { f: 0, p: 0, e: 0, before: 0 }; const n = Math.round(P.n);
    for (let i = 0; i < 160; i++) { const [x, y, t] = EV[i]; const [xp, tp] = boost(x, t, v); const s2 = t * t - x * x - y * y; const kind = s2 > 0 ? (t > 0 ? 'f' : 'p') : 'e'; if (i < n) { cnt[kind]++; if (kind === 'e' && tp < 0) cnt.before++; } m4.makeTranslation(xp, tp, y); if (i >= n || Math.abs(tp) > H * 1.4 || Math.abs(xp) > 12) m4.makeScale(0, 0, 0); evm.setMatrixAt(i, m4); evm.setColorAt(i, col.set(kind === 'f' ? 0xffd27a : kind === 'p' ? 0x7ab0ff : (tp < 0 ? 0xff6a8a : 0xb0b8c8))); }
    evm.instanceMatrix.needsUpdate = true; evm.instanceColor.needsUpdate = true;
    wl.forEach((w) => { const a = boost(w.x0 + w.u * -H, -H, v), b = boost(w.x0 + w.u * H, H, v); const A = new THREE.Vector3(a[0], a[1], w.y), B = new THREE.Vector3(b[0], b[1], w.y); w.m.position.copy(A).add(B).multiplyScalar(0.5); w.m.scale.set(1, A.distanceTo(B), 1); w.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); });
  }
  if (mode === 'poster') P.v = 0.45; draw();
  return sim({ st, P, set(k) { if (k === 'v') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt; P.v = 0.8 * Math.sin(T * 0.35); } draw(); },
    action(a) { if (a === 'rest') { P.auto = 0; P.v = 0; } if (a === 'fast') { P.auto = 0; P.v = 0.8; } if (a === 'back') { P.auto = 0; P.v = -0.8; } if (a === 'sweep') P.auto = 1; },
    readouts: () => { const g = 1 / Math.sqrt(1 - P.v * P.v); return [['Observer velocity', fmt(P.v, 2) + ' c'], ['Lorentz factor γ', fmt(g, 3)], ['Moving clocks tick', fmt(1 / g, 3) + '× as fast'], ['Future · past · elsewhere', cnt.f + ' · ' + cnt.p + ' · ' + cnt.e], ['Elsewhere events "already happened"', cnt.before + ' of ' + cnt.e + ' (frame-dependent)']]; } });
}
