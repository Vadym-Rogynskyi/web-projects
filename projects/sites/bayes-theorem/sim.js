// Bayes' Theorem — a test that is 99% accurate can still be wrong most of the time, if what it tests for is rare.
// A crowd of 1,000 people: red have the condition. The test catches most of them (true positives, bright) but also
// flags some healthy people (false positives, orange). P(condition | positive) = TP / (TP + FP).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { prev: 1, sens: 99, spec: 95, ...params }; // %
  const st = stage(canvas, mode, { clear: 0x0a0a12, cam: { radius: 30, posterRadius: 24, phi: 0.85, theta: 0.25, auto: 0.015 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; const N = 1000, COLS = 40;
  const mesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.18, 0.4, 3, 8).translate(0, 0.38, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N); mesh.frustumCulled = false; scene.add(mesh);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshStandardMaterial({ color: 0x1a1d2a })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const u1 = Array.from({ length: N }, () => Math.random()), u2 = Array.from({ length: N }, () => Math.random()); let res = {};
  const C = { tp: new THREE.Color(0xff3a4a), fn: new THREE.Color(0x7a2a3a), fp: new THREE.Color(0xffb040), tn: new THREE.Color(0x4a5878) };
  function build() {
    const sick = u1.map((u) => u < P.prev / 100), test = u2.map((u, i) => sick[i] ? u < P.sens / 100 : u > P.spec / 100);
    const order = [...Array(N).keys()].sort((a, b) => ((test[b] ? 2 : 0) + (sick[b] ? 1 : 0)) - ((test[a] ? 2 : 0) + (sick[a] ? 1 : 0)));
    const m4 = new THREE.Matrix4(); let tp = 0, fp = 0, fn = 0, tn = 0;
    order.forEach((id, slot) => { const x = slot % COLS, z = Math.floor(slot / COLS), pos = test[id]; m4.makeScale(1, pos ? 1.25 : 0.85, 1); m4.setPosition((x - COLS / 2) * 0.6, pos ? 0.3 : 0, (z - 12) * 0.6); mesh.setMatrixAt(slot, m4); const k = sick[id] ? (pos ? 'tp' : 'fn') : (pos ? 'fp' : 'tn'); if (k === 'tp') tp++; else if (k === 'fp') fp++; else if (k === 'fn') fn++; else tn++; mesh.setColorAt(slot, C[k]); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    const p = P.prev / 100, se = P.sens / 100, sp = P.spec / 100; res = { tp, fp, fn, tn, ppv: p * se / (p * se + (1 - p) * (1 - sp)), npv: (1 - p) * sp / ((1 - p) * sp + p * (1 - se)) };
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'rare') { P.prev = 0.5; } if (a === 'common') { P.prev = 20; } if (a === 'better') { P.spec = 99.5; } build(); },
    readouts: () => [['Have the condition (red)', String(res.tp + res.fn) + ' of 1,000'], ['Positive tests (raised)', String(res.tp + res.fp) + ' (' + res.tp + ' true, ' + res.fp + ' false)'], ['Chance a positive is real', fmt(res.ppv * 100, 1) + '% (Bayes)'], ['Chance a negative is truly clear', fmt(res.npv * 100, 2) + '%'], ['Sensitivity / specificity', fmt(P.sens, 1) + '% / ' + fmt(P.spec, 1) + '%']] });
}
