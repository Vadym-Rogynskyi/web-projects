// Genetic Algorithm — evolution as an optimiser. Fifty rockets each carry a "DNA" list of thrust directions. After each
// flight, the ones that got closest to the target (without crashing) are more likely to be parents; children mix their
// parents' genes and mutate a little. Within a few dozen generations they learn to fly around the barrier.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { pop: 50, mut: 0.02, speed: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, starsN: 1200, starsR: 120, cam: { radius: 34, posterRadius: 28, phi: 1.2, theta: 0.0, target: [0, 8, 0], auto: 0.004 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const LIFE = 200, T = new THREE.Vector3(0, 18, 0), START = new THREE.Vector3(0, 0, 0);
  const tgt = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: 0x5affb0, emissive: 0x1a6a3a })); tgt.position.copy(T); scene.add(tgt);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0xff4a5a, emissive: 0x401018 })); bar.position.set(-2, 9, 0); scene.add(bar); const box = new THREE.Box3().setFromObject(bar);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.4, 0.4, 24), new THREE.MeshStandardMaterial({ color: 0x3a3e4a })); pad.position.y = -0.4; scene.add(pad);
  const mesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.9, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 200); mesh.frustumCulled = false; scene.add(mesh);
  const trail = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6 })); trail.frustumCulled = false; scene.add(trail);
  let pop = [], gen = 1, step = 0, best = 0, hits = 0, bestPath = [];
  const rnd = () => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, (Math.random() - 0.5) * 0.6).normalize().multiplyScalar(0.06);
  const make = (dna) => ({ dna: dna || Array.from({ length: LIFE }, rnd), p: START.clone(), v: new THREE.Vector3(), done: false, crash: false, hit: false, path: [START.clone()], fit: 0 });
  function init() { pop = Array.from({ length: Math.round(P.pop) }, () => make()); gen = 1; step = 0; best = 0; hits = 0; bestPath = []; }
  function evaluate() { pop.forEach((r) => { const d = r.p.distanceTo(T); r.fit = 1 / (1 + d * d) * (r.hit ? 10 * (1 + (LIFE - r.t) / LIFE) : 1) * (r.crash ? 0.1 : 1); }); const mx = Math.max(...pop.map((r) => r.fit)); const b = pop.find((r) => r.fit === mx); bestPath = b.path; best = b.p.distanceTo(T); hits = pop.filter((r) => r.hit).length; }
  function breed() { const tot = pop.reduce((s, r) => s + r.fit, 0); const pick = () => { let x = Math.random() * tot; for (const r of pop) { x -= r.fit; if (x <= 0) return r; } return pop[0]; }; const next = []; for (let i = 0; i < Math.round(P.pop); i++) { const a = pick(), b = pick(), cut = Math.floor(Math.random() * LIFE); const dna = a.dna.map((g, k) => (Math.random() < P.mut ? rnd() : (k < cut ? g : b.dna[k]).clone())); next.push(make(dna)); } pop = next; gen++; step = 0; }
  function tick() { pop.forEach((r) => { if (r.done) return; r.v.add(r.dna[step]); r.v.y += 0.0; r.v.clampLength(0, 0.6); r.p.add(r.v); if (step % 4 === 0) r.path.push(r.p.clone()); if (r.p.distanceTo(T) < 1.2) { r.done = true; r.hit = true; r.t = step; } else if (box.containsPoint(r.p) || r.p.y < -0.5 || Math.abs(r.p.x) > 25 || r.p.y > 30) { r.done = true; r.crash = true; } }); step++; if (step >= LIFE) { evaluate(); breed(); } }
  init(); if (mode === 'poster') { for (let k = 0; k < LIFE * 25; k++) tick(); for (let k = 0; k < LIFE - 1; k++) tick(); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0); let acc = 0;
  function draw() { pop.forEach((r, i) => { q.setFromUnitVectors(up, r.v.lengthSq() > 1e-6 ? r.v.clone().normalize() : up); m4.compose(r.p, q, new THREE.Vector3(1, 1, 1)); mesh.setMatrixAt(i, m4); col.set(r.hit ? 0x5affb0 : r.crash ? 0xff4a5a : 0xe8ecff); mesh.setColorAt(i, col); }); mesh.count = pop.length; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; const seg = []; for (let k = 1; k < bestPath.length; k++) seg.push(bestPath[k - 1], bestPath[k]); trail.geometry.dispose(); trail.geometry = new THREE.BufferGeometry().setFromPoints(seg); }
  draw();
  return sim({ st, P, set(k) { if (k === 'pop') init(); },
    step(dt) { if (mode === 'poster') return; acc += dt * 60 * P.speed; let k = 0; while (acc > 1 && k < 2000) { acc--; tick(); k++; } draw(); },
    action(a) { if (a === 'restart') init(); if (a === 'turbo') P.speed = 30; if (a === 'normal') P.speed = 2; if (a === 'mutant') P.mut = 0.15; },
    readouts: () => [['Generation', String(gen)], ['Rockets', String(pop.length)], ['Reached target last generation', String(hits)], ['Best distance last generation', gen > 1 ? fmt(best, 2) : '—'], ['Mutation rate', fmt(P.mut * 100, 1) + '%']] });
}
