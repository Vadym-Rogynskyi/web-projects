// Penrose Tiling — two rhombs that tile the plane forever without ever repeating. Each step splits
// every triangle by the golden ratio; the counts of fat and thin tiles approach φ ≈ 1.618.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

const PHI = (1 + Math.sqrt(5)) / 2;
export async function create(canvas, { params, mode }) {
  const P = { level: 6, wave: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0c0a14, cam: { radius: 26, posterRadius: 20, phi: 0.85, theta: 0.3, auto: 0.02 }, hemi: [0xffffff, 0x1a1428, 0.8], sun: [0xfff2e0, 1.8, 10, 20, 8], fog: [0x0c0a14, 30, 70] });
  const { scene } = st;
  let tris = [];
  function subdivide(T) { // Robinson triangles (Preshing's construction): [type, A, B, C] with complex points as [x, y]
    const out = [], add = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    for (const [c, A, B, C] of T) {
      if (c === 0) { const Pp = add(A, B, 1 / PHI); out.push([0, C, Pp, B], [1, Pp, C, A]); }
      else { const Q = add(B, A, 1 / PHI), R = add(B, C, 1 / PHI); out.push([1, R, C, A], [1, Q, R, B], [0, R, Q, A]); }
    }
    return out;
  }
  let fat = 0, thin = 0; const group = new THREE.Group(); scene.add(group);
  const mats = [new THREE.MeshPhysicalMaterial({ color: 0xffb84d, roughness: 0.35, clearcoat: 0.6 }), new THREE.MeshPhysicalMaterial({ color: 0x4f7cff, roughness: 0.35, clearcoat: 0.6 })];
  let meshes = [];
  function build() {
    group.clear(); meshes = [];
    tris = []; for (let i = 0; i < 10; i++) { let B = [Math.cos((2 * i - 1) * Math.PI / 10) * 14, Math.sin((2 * i - 1) * Math.PI / 10) * 14], C = [Math.cos((2 * i + 1) * Math.PI / 10) * 14, Math.sin((2 * i + 1) * Math.PI / 10) * 14]; if (i % 2 === 0) [B, C] = [C, B]; tris.push([0, [0, 0], B, C]); }
    for (let k = 0; k < Math.round(P.level); k++) tris = subdivide(tris);
    fat = tris.filter((t) => t[0] === 0).length / 2; thin = tris.filter((t) => t[0] === 1).length / 2;
    // all tiles of one kind merged into a single mesh; each triangle is a slightly inset prism
    [0, 1].forEach((kind) => {
      const pos = [], tile = []; let ti = 0;
      for (const [c, A, B, C] of tris) { if (c !== kind) continue; const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3, s = 0.94, pt = (p) => [cx + (p[0] - cx) * s, cy + (p[1] - cy) * s]; const v = [pt(A), pt(B), pt(C)], H = 0.3;
        const push = (p, y) => { pos.push(p[0], y, -p[1]); tile.push(Math.hypot(cx, cy), Math.atan2(cy, cx)); };
        push(v[0], H); push(v[2], H); push(v[1], H);
        for (let e = 0; e < 3; e++) { const p = v[e], q = v[(e + 1) % 3]; push(p, 0); push(q, 0); push(q, H); push(p, 0); push(q, H); push(p, H); }
        ti++; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mats[kind]); m.material.side = THREE.DoubleSide; group.add(m); meshes.push({ m, base: Float32Array.from(pos), tile: Float32Array.from(tile) });
    });
  }
  build();
  let clock = 0;
  return sim({
    st, P,
    set(k) { if (k === 'level') { P.level = Math.round(P.level); build(); } },
    action(a) { if (a === 'deflate') { P.level = Math.min(7, Math.round(P.level) + 1); build(); } if (a === 'inflate') { P.level = Math.max(1, Math.round(P.level) - 1); build(); } },
    step(dt) { clock += dt; for (const M of meshes) { const p = M.m.geometry.attributes.position.array; for (let i = 0; i < p.length / 3; i++) { const d = M.tile[i * 2], a = M.tile[i * 2 + 1]; p[i * 3 + 1] = M.base[i * 3 + 1] + P.wave * 0.6 * Math.max(0, Math.sin(d * 0.6 - clock * 2 + Math.sin(a * 5) * 0.5)); } M.m.geometry.attributes.position.needsUpdate = true; } },
    readouts: () => [
      ['Splitting steps', String(Math.round(P.level))],
      ['Fat rhombs', fmt(fat, 0)],
      ['Thin rhombs', fmt(thin, 0)],
      ['Fat ÷ thin', fmt(fat / Math.max(1, thin), 4)],
      ['Golden ratio φ', fmt(PHI, 4)],
    ],
  });
}
