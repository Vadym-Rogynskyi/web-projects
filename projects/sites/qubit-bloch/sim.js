// Qubit — a quantum bit lives on the Bloch sphere: north pole |0⟩, south pole |1⟩, and every point in between a
// superposition. Gates are rotations (X, Y, Z by 180°, H swaps the poles with the equator, S and T turn about Z).
// Measuring collapses the state to 0 or 1 with probabilities cos²(θ/2) and sin²(θ/2); run many shots to see them.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text, label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { theta: 60, phi: 30, ...params };
  const st = stage(canvas, mode, { clear: 0x06050c, cam: { radius: 9, posterRadius: 7.5, phi: 1.2, theta: 0.7, target: [1, 0, 0], auto: 0.01 }, hemi: [0xffffff, 0x202040, 1.1], sun: [0xffffff, 1.2, 5, 8, 5] });
  const { scene } = st;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(2, 48, 32), new THREE.MeshStandardMaterial({ color: 0x5a7aff, transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.2 })));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(2.005, 24, 16), new THREE.MeshBasicMaterial({ color: 0x8aa0ff, wireframe: true, transparent: true, opacity: 0.12 })));
  const eq = new THREE.Mesh(new THREE.TorusGeometry(2, 0.015, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })); eq.rotation.x = Math.PI / 2; scene.add(eq);
  [[0, 1, 0, '|0⟩'], [0, -1, 0, '|1⟩'], [1, 0, 0, '|+⟩'], [-1, 0, 0, '|−⟩'], [0, 0, 1, '|+i⟩']].forEach(([x, y, z, n]) => { const t = text(n, { size: 0.35, color: '#e8ecff' }); t.position.set(x * 2.45, y * 2.45, z * 2.45); scene.add(t); });
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((d) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...d).multiplyScalar(-2.2), new THREE.Vector3(...d).multiplyScalar(2.2)]), new THREE.LineBasicMaterial({ color: 0x5a6a9a })); scene.add(l); });
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 2, 0xffd23a, 0.4, 0.22); scene.add(arrow);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd23a })); scene.add(tip);
  const trail = []; const trailL = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.5 })); scene.add(trailL);
  const bars = [0x4ab0ff, 0xff6a8a].map((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: c })); m.position.set(4 + i * 1, -1.6, 0); scene.add(m); const t = text(i ? '1' : '0', { size: 0.4, color: '#fff' }); t.position.set(4 + i * 1, -2.4, 0.4); scene.add(t); return m; });
  const hl = label('', { size: 0.17, color: '#ffd27a' }); hl.position.set(4.5, -0.2, 0); scene.add(hl);
  let v = new THREE.Vector3(), target = null, axis = null, ang = 0, done = 0, shots = [0, 0];
  const fromP = () => { const t = P.theta * Math.PI / 180, p = P.phi * Math.PI / 180; return new THREE.Vector3(Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)); };
  v.copy(fromP());
  const GATES = { x: [[1, 0, 0], Math.PI], y: [[0, 0, 1], Math.PI], z: [[0, 1, 0], Math.PI], h: [[Math.SQRT1_2, Math.SQRT1_2, 0], Math.PI], s: [[0, 1, 0], Math.PI / 2], t: [[0, 1, 0], Math.PI / 4] };
  function setFromV() { const t = Math.acos(Math.max(-1, Math.min(1, v.y))); let p = Math.atan2(v.z, v.x); P.theta = t * 180 / Math.PI; P.phi = ((p * 180 / Math.PI) + 360) % 360; }
  function draw() { arrow.setDirection(v.clone().normalize()); tip.position.copy(v).multiplyScalar(2); trail.push(tip.position.clone()); if (trail.length > 160) trail.shift(); trailL.geometry.setFromPoints(trail); const tot = shots[0] + shots[1]; bars.forEach((b, i) => (b.scale.y = Math.max(0.01, tot ? shots[i] / tot * 3 : 0.01))); hl.set(tot ? shots[0] + ' × 0,  ' + shots[1] + ' × 1' : 'no measurements yet'); }
  draw();
  return sim({ st, P, set() { if (!axis) { v.copy(fromP()); draw(); } },
    step(dt) { if (axis) { const d = Math.min(ang - done, dt * 2.5); v.applyAxisAngle(axis, d); done += d; if (done >= ang - 1e-6) { axis = null; setFromV(); } } draw(); },
    action(a) { if (GATES[a] && !axis) { axis = new THREE.Vector3(...GATES[a][0]).normalize(); ang = GATES[a][1]; done = 0; } if (a === 'measure' || a === 'shots') { const p0 = (1 + v.y) / 2; const n = a === 'shots' ? 1000 : 1; for (let i = 0; i < n; i++) shots[Math.random() < p0 ? 0 : 1]++; if (a === 'measure') { v.set(0, shots[0] && Math.random() < p0 ? 1 : -1, 0); setFromV(); } } if (a === 'reset') { v.set(0, 1, 0); shots = [0, 0]; setFromV(); trail.length = 0; } draw(); },
    readouts: () => { const p0 = (1 + v.y) / 2, tot = shots[0] + shots[1]; return [['State angles', 'θ = ' + fmt(P.theta, 0) + '°, φ = ' + fmt(P.phi, 0) + '°'], ['Amplitudes', '|α| = ' + fmt(Math.sqrt(p0), 3) + ', |β| = ' + fmt(Math.sqrt(1 - p0), 3)], ['P(measure 0)', fmt(p0 * 100, 1) + '%'], ['Measured so far', tot ? fmt(shots[0] / tot * 100, 1) + '% zeros of ' + tot : '—'], ['Gates', 'X Y Z H S T rotate the arrow']]; } });
}
