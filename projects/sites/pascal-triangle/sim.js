// Pascal's triangle in 3D: row n, entry k is C(n, k) = C(n−1, k−1) + C(n−1, k). Columns rise by log C(n, k);
// colouring by C(n, k) mod m reveals hidden patterns — mod 2 gives the Sierpiński triangle.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { rows: 32, mod: 2, height: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08080c, cam: { radius: 46, posterRadius: 36, phi: 0.85, theta: 0.0, target: [0, 0, 0], auto: 0.02 }, hemi: [0xffffff, 0x222, 1.0], sun: [0xffffff, 1.6, 20, 40, 15] });
  const MAXR = 64, MAX = MAXR * (MAXR + 1) / 2; const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1, 0.9), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }), MAX); mesh.frustumCulled = false; st.scene.add(mesh);
  const C = []; for (let n = 0; n < MAXR; n++) { C.push([]); for (let k = 0; k <= n; k++) C[n].push(k === 0 || k === n ? 1n : C[n - 1][k - 1] + C[n - 1][k]); }
  const lg = (b) => { const s = b.toString(); return Math.log10(Number(s.slice(0, 15))) + Math.max(0, s.length - 15); };
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let key = '', shown = 0, ones = 0;
  function build() {
    const R = Math.round(P.rows), md = Math.round(P.mod); let i = 0; ones = 0; const sp = 0.95, z0 = -R * sp * 0.866 / 2;
    for (let n = 0; n < R; n++) for (let k = 0; k <= n; k++) { const v = C[n][k], r = md >= 2 ? Number(v % BigInt(md)) : 1; if (md >= 2 && r !== 0) ones++; const h = 0.15 + P.height * (md >= 2 && r === 0 ? 0.05 : lg(v) * 0.9 + 0.3); const x = (k - n / 2) * sp, z = z0 + n * sp * 0.866; m4.makeScale(1, h, 1).setPosition(x, h / 2, z); mesh.setMatrixAt(i, m4); if (md >= 2) col.setHSL(r === 0 ? 0.65 : (r / md) * 0.85, r === 0 ? 0.25 : 0.8, r === 0 ? 0.18 : 0.58); else col.setHSL(0.62 - Math.min(1, lg(v) / 18) * 0.6, 0.8, 0.55); mesh.setColorAt(i, col); i++; }
    mesh.count = i; shown = i; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  }
  build();
  return sim({ st, P, step() { const k = [P.rows, P.mod, P.height].map((v) => Math.round(v * 100)).join(); if (k !== key) { key = k; build(); } },
    action(a) { if (a === 'm2') P.mod = 2; if (a === 'm3') P.mod = 3; if (a === 'm5') P.mod = 5; if (a === 'none') P.mod = 0; if (a === 'big') P.rows = 64; if (a === 'small') P.rows = 12; },
    readouts: () => { const R = Math.round(P.rows), md = Math.round(P.mod), mid = C[R - 1][Math.floor((R - 1) / 2)].toString(); return [['Rows', String(R)], ['Entries', String(shown)], ['Last row sum', '2^' + (R - 1) + ' = ' + (2n ** BigInt(R - 1)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',').slice(0, 26)], ['Largest entry', mid.length > 14 ? mid.slice(0, 4) + '… (' + mid.length + ' digits)' : mid], ['Colouring', md >= 2 ? 'mod ' + md + ': ' + ones + ' non-zero' : 'by size']]; } });
}
