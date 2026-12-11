// k-Nearest Neighbours — the simplest learning rule: to classify a new point, find the k closest labelled points and
// take a vote. Small k follows every noisy point; large k smooths the boundary. The floor shows the real k-NN decision
// for every location, and the roaming probe shows one vote at a time.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const COLS = [0xff5a7a, 0x4ab0ff, 0x5affb0];
export async function create(canvas, { params, mode }) {
  const P = { k: 5, spread: 1.6, n: 60, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 24, posterRadius: 20, phi: 0.85, theta: 0.4, target: [0, 1, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const G = 50, S = 16; let data = [];
  const floor = new THREE.InstancedMesh(new THREE.BoxGeometry(S / G, 0.1, S / G), new THREE.MeshBasicMaterial(), G * G); floor.frustumCulled = false; scene.add(floor);
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.3 }), 400); pts.frustumCulled = false; scene.add(pts);
  const probe = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x333333 })); scene.add(probe); const links = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); links.frustumCulled = false; scene.add(links);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); scene.add(ring);
  const g = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) / Math.sqrt(0.5); };
  function gen() { data = []; const C = [[-3.5, -2.5], [3.5, -2], [0, 3.5]]; const n = Math.round(P.n); for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) data.push([C[c][0] + g() * P.spread, C[c][1] + g() * P.spread, c]); }
  function nearest(x, y) { return data.map((d) => [Math.hypot(d[0] - x, d[1] - y), d]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(P.k)); }
  function vote(nb) { const v = [0, 0, 0]; nb.forEach(([, d]) => v[d[2]]++); const m = Math.max(...v); return [v.indexOf(m), v]; }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function drawAll() { for (let i = 0; i < G * G; i++) { const x = (i % G + 0.5) / G * S - S / 2, y = (Math.floor(i / G) + 0.5) / G * S - S / 2; const [c] = vote(nearest(x, y)); m4.makeTranslation(x, 0, y); floor.setMatrixAt(i, m4); col.setHex(COLS[c]).multiplyScalar(0.35); floor.setColorAt(i, col); } floor.instanceMatrix.needsUpdate = true; floor.instanceColor.needsUpdate = true; data.forEach(([x, y, c], i) => { m4.makeTranslation(x, 0.35, y); pts.setMatrixAt(i, m4); col.setHex(COLS[c]); pts.setColorAt(i, col); }); pts.count = data.length; pts.instanceMatrix.needsUpdate = true; pts.instanceColor.needsUpdate = true; }
  gen(); drawAll(); let t = 0, last = null;
  return sim({ st, P, set(k) { if (k !== 'k') gen(); drawAll(); },
    step(dt) { t += dt * (mode === 'poster' ? 0 : 0.35); const x = Math.sin(t * 1.3) * 6, y = Math.sin(t * 0.9 + 1) * 5.5; const nb = nearest(x, y); const [c, v] = vote(nb); last = [c, v]; probe.position.set(x, 1.2 + Math.sin(t * 5) * 0.1, y); probe.material.color.setHex(COLS[c]); probe.rotation.y += dt * 2; const seg = []; nb.forEach(([, d]) => seg.push(probe.position.clone(), new THREE.Vector3(d[0], 0.35, d[1]))); links.geometry.dispose(); links.geometry = new THREE.BufferGeometry().setFromPoints(seg); const r = nb[nb.length - 1][0]; ring.scale.setScalar(r); ring.position.set(x, 0.08, y); },
    action(a) { if (a === 'k1') P.k = 1; if (a === 'k15') P.k = 15; if (a === 'mixed') { P.spread = 3; gen(); } if (a === 'tidy') { P.spread = 1; gen(); } drawAll(); },
    readouts: () => [['k', String(Math.round(P.k))], ['Probe votes (red · blue · green)', last ? last[1].join(' · ') : '—'], ['Probe predicted', last ? ['red', 'blue', 'green'][last[0]] : '—'], ['Training points', String(data.length)], ['Gold ring', 'radius reaching the k-th neighbour']] });
}
