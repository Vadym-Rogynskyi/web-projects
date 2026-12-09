// L-System Forest — trees grown from rewriting rules, as Aristid Lindenmayer described in 1968. Each
// generation replaces every branch symbol with a pattern of smaller branches; seasons recolour the leaves.
import { stage, sim, THREE, rand, fmt } from '../kit/stage.js';

const RULES = [
  { name: 'Oak-like', axiom: 'X', rules: { X: 'F[+X][-X]&[^X]FX', F: 'FF' }, angle: 25 },
  { name: 'Pine-like', axiom: 'X', rules: { X: 'F[&&+X][&&-X][&&^X][&&/X]FX', F: 'F' }, angle: 30 },
  { name: 'Bush', axiom: 'X', rules: { X: 'F[+X]F[-X]+X&X', F: 'FF' }, angle: 22 },
];
export async function create(canvas, { params, mode }) {
  const P = { gen: 4, season: 0.25, kind: 0, ...params };
  const st = stage(canvas, mode, { clear: 0xa8cce8, sky: [[0, '#6aa6d8'], [0.5, '#e6f0f6'], [1, '#4a5a30']], fog: [0xe6f0f6, 40, 140], cam: { radius: 42, posterRadius: 32, phi: 1.32, theta: 0.5, target: [0, 9, 0], auto: 0.02 }, hemi: [0xffffff, 0x4a5a30, 1.0], sun: [0xfff4dc, 1.8, 20, 40, 15] });
  const { scene } = st;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 48), new THREE.MeshStandardMaterial({ color: 0x6a8a3a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const forest = new THREE.Group(); scene.add(forest);
  const barkM = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 }), leafM = new THREE.MeshStandardMaterial({ color: 0x4f8a2a, roughness: 0.7 });
  const leafCols = [[0.33, 0.6, 0.45], [0.28, 0.55, 0.35], [0.08, 0.8, 0.5], [0.07, 0.1, 0.85]]; // spring, summer, autumn, winter (snow)
  let segs = 0, leaves = 0;
  function expand(rule, n) { let s = rule.axiom; for (let k = 0; k < n; k++) { let o = ''; for (const c of s) o += rule.rules[c] ?? c; s = o; if (s.length > 60000) break; } return s; }
  function grow(rule, n, pos, seed, scale) {
    const s = expand(rule, n), r = rand(seed), a = rule.angle * Math.PI / 180;
    const stack = [], segM = [], leafP = []; let p = pos.clone(), q = new THREE.Quaternion(), len = rule.rules.F === 'F' ? scale * 0.42 / Math.max(1, n - 1) : scale * Math.pow(0.5, n) * 1.7, w = scale * 0.05;
    const rot = (axis, ang) => q.multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang * (0.8 + r() * 0.4)));
    for (const c of s) {
      if (c === 'F') { const d = new THREE.Vector3(0, 1, 0).applyQuaternion(q), np = p.clone().addScaledVector(d, len); segM.push([p.clone(), np.clone(), w]); p = np; }
      else if (c === '+') rot(new THREE.Vector3(0, 0, 1), a); else if (c === '-') rot(new THREE.Vector3(0, 0, 1), -a);
      else if (c === '&') rot(new THREE.Vector3(1, 0, 0), a); else if (c === '^') rot(new THREE.Vector3(1, 0, 0), -a);
      else if (c === '/') rot(new THREE.Vector3(0, 1, 0), a * 2);
      else if (c === '[') { stack.push([p.clone(), q.clone(), w]); w *= 0.7; } else if (c === ']') { leafP.push(p.clone()); [p, q, w] = stack.pop(); }
    }
    return { segM, leafP };
  }
  function build() {
    forest.clear(); segs = 0; leaves = 0;
    const n = Math.round(P.gen), rule = RULES[Math.round(P.kind) % RULES.length];
    const spots = [[0, 0, 7], [-16, -8, 5], [14, -10, 5.5], [-10, 12, 4.5], [18, 10, 4]];
    const up = new THREE.Vector3(0, 1, 0), cyl = new THREE.CylinderGeometry(0.7, 1, 1, 6);
    const allSeg = [], allLeaf = [];
    spots.forEach(([x, z, sc], i) => { const g = grow(rule, Math.max(1, n - (i ? 1 : 0)), new THREE.Vector3(x, 0, z), 7 + i * 13, sc); allSeg.push(...g.segM); allLeaf.push(...g.leafP); });
    const im = new THREE.InstancedMesh(cyl, barkM, allSeg.length), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = new THREE.Vector3();
    allSeg.forEach(([a, b, w], i) => { const d = b.clone().sub(a); qq.setFromUnitVectors(up, d.clone().normalize()); sv.set(Math.max(0.03, w), d.length(), Math.max(0.03, w)); m4.compose(a.clone().add(b).multiplyScalar(0.5), qq, sv); im.setMatrixAt(i, m4); });
    forest.add(im); segs = allSeg.length;
    const lm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.45, 0), leafM, allLeaf.length); allLeaf.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); lm.setMatrixAt(i, m4); }); forest.add(lm); leaves = allLeaf.length;
    paintSeason();
  }
  function paintSeason() { const s = P.season * 4, i = Math.floor(s) % 4, f = s - Math.floor(s), a = leafCols[i], b = leafCols[(i + 1) % 4]; leafM.color.setHSL(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); const winter = i === 3 || (i === 2 && f > 0.7); ground.material.color.set(winter ? 0xe8eef2 : 0x6a8a3a); }
  build();
  return sim({
    st, P,
    set(k) { if (k === 'season') paintSeason(); else build(); },
    action(a) { if (a === 'grow') { P.gen = Math.min(6, Math.round(P.gen) + 1); build(); } if (a === 'prune') { P.gen = Math.max(1, Math.round(P.gen) - 1); build(); } if (a === 'kind') { P.kind = (Math.round(P.kind) + 1) % RULES.length; build(); } },
    step(dt) { if (mode !== 'poster' && P.autoSeason !== 0) { P.season = (P.season + dt * 0.02) % 1; paintSeason(); } },
    readouts: () => { const r = RULES[Math.round(P.kind) % RULES.length]; return [
      ['Species', r.name],
      ['Rule', `X → ${r.rules.X}`],
      ['Generation', String(Math.round(P.gen))],
      ['Branch segments', segs.toLocaleString('en-US')],
      ['Leaf clusters', leaves.toLocaleString('en-US')],
      ['Season', ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor(P.season * 4) % 4]],
    ]; },
  });
}
