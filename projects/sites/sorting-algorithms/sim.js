// Sorting Algorithms — bubble sort, insertion sort, quicksort and merge sort race on the same shuffled bars.
// Each step is a real comparison or swap from the algorithm; the counters show why n log n beats n² as the
// list grows.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const NAMES = ['Bubble sort', 'Insertion sort', 'Quicksort', 'Merge sort'];
function* bubble(a, c) { const n = a.length; for (let i = 0; i < n; i++) { let sw = false; for (let j = 0; j < n - 1 - i; j++) { c.cmp++; yield [j, j + 1]; if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; c.sw++; sw = true; } } if (!sw) break; } }
function* insertion(a, c) { for (let i = 1; i < a.length; i++) { let j = i; while (j > 0) { c.cmp++; yield [j - 1, j]; if (a[j - 1] > a[j]) { [a[j - 1], a[j]] = [a[j], a[j - 1]]; c.sw++; j--; } else break; } } }
function* quick(a, c, lo = 0, hi = a.length - 1) { if (lo >= hi) return; const p = a[hi]; let i = lo; for (let j = lo; j < hi; j++) { c.cmp++; yield [j, hi]; if (a[j] < p) { [a[i], a[j]] = [a[j], a[i]]; c.sw++; i++; } } [a[i], a[hi]] = [a[hi], a[i]]; c.sw++; yield* quick(a, c, lo, i - 1); yield* quick(a, c, i + 1, hi); }
function* merge(a, c, lo = 0, hi = a.length) { if (hi - lo < 2) return; const m = (lo + hi) >> 1; yield* merge(a, c, lo, m); yield* merge(a, c, m, hi); const L = a.slice(lo, m), R = a.slice(m, hi); let i = 0, j = 0, k = lo; while (i < L.length && j < R.length) { c.cmp++; yield [lo + i, m + j]; a[k++] = L[i] <= R[j] ? L[i++] : R[j++]; c.sw++; } while (i < L.length) { a[k++] = L[i++]; c.sw++; } while (j < R.length) { a[k++] = R[j++]; c.sw++; } }
const GEN = [bubble, insertion, quick, merge];
export async function create(canvas, { params, mode }) {
  const P = { n: 60, speed: 30, order: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x07070d, cam: { radius: 46, posterRadius: 40, phi: 0.8, theta: 0.25, target: [0, 2, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; let lanes = [];
  function reset() { lanes.forEach((l) => { scene.remove(l.mesh, l.lab); }); const n = Math.round(P.n); let base = Array.from({ length: n }, (_, i) => i + 1); if (P.order < 0.5) { for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; } } else if (P.order < 1.5) base.reverse(); else { for (let k = 0; k < n / 10; k++) { const i = Math.floor(Math.random() * n), j = Math.floor(Math.random() * n); [base[i], base[j]] = [base[j], base[i]]; } }
    lanes = GEN.map((g, li) => { const a = base.slice(), c = { cmp: 0, sw: 0 }; const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.4 }), n); mesh.frustumCulled = false; scene.add(mesh); const lab = text(NAMES[li], { size: 1.1, color: '#ffffff', align: 'right' }); lab.position.set(-17.5, 1, (li - 1.5) * 6); scene.add(lab); return { a, c, it: g(a, c), done: false, hl: [], mesh, z: (li - 1.5) * 6 }; }); draw(); }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw() { lanes.forEach((L) => { const n = L.a.length, w = 32 / n; L.a.forEach((v, i) => { m4.makeScale(w * 0.85, v / n * 6 + 0.05, 3.5); m4.setPosition(-16 + (i + 0.5) * w, 0, L.z); L.mesh.setMatrixAt(i, m4); if (L.hl.includes(i)) col.set(0xffffff); else if (L.done) col.setHSL(0.33, 0.7, 0.5); else col.setHSL(0.75 - v / n * 0.65, 0.8, 0.55); L.mesh.setColorAt(i, col); }); L.mesh.instanceMatrix.needsUpdate = true; L.mesh.instanceColor.needsUpdate = true; }); }
  let acc = 0; reset(); if (mode === 'poster') { lanes.forEach((L) => { for (let k = 0; k < 400; k++) { const r = L.it.next(); if (r.done) { L.done = true; break; } } }); draw(); }
  return sim({ st, P, set(k) { if (k === 'n' || k === 'order') reset(); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.speed; const k = Math.floor(acc); acc -= k; for (let s = 0; s < k; s++) lanes.forEach((L) => { if (L.done) return; const r = L.it.next(); if (r.done) { L.done = true; L.hl = []; } else L.hl = r.value; }); draw(); },
    action(a) { if (a === 'shuffle') { P.order = 0; reset(); } if (a === 'reversed') { P.order = 1; reset(); } if (a === 'nearly') { P.order = 2; reset(); } if (a === 'big') { P.n = 200; P.speed = 400; reset(); } },
    readouts: () => lanes.map((L, i) => [NAMES[i], fmt(L.c.cmp, 0) + ' comparisons' + (L.done ? ' ✓' : '')]).concat([['n', String(Math.round(P.n)) + ' (n² = ' + fmt(Math.round(P.n) ** 2, 0) + ', n log₂ n ≈ ' + fmt(Math.round(P.n) * Math.log2(P.n), 0) + ')']]) });
}
