// Crystal Lattices — metals and salts stack atoms in repeating unit cells. Compare simple cubic, body-centred,
// face-centred cubic, hexagonal close packing, rock salt (NaCl) and diamond: how many atoms each cell holds,
// how many neighbours each atom touches, and how much of space the spheres fill (FCC and HCP reach 74%).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
const L = [['Simple cubic', 'polonium', 1, 6, 52.4], ['Body-centred cubic', 'iron, sodium, tungsten', 2, 8, 68.0], ['Face-centred cubic', 'copper, gold, aluminium', 4, 12, 74.0], ['Hexagonal close-packed', 'magnesium, zinc, titanium', 2, 12, 74.0], ['Rock salt (NaCl)', 'sodium chloride', 8, 6, 66.7], ['Diamond cubic', 'diamond, silicon', 8, 4, 34.0]];
function basis(k) { if (k === 0) return [[0, 0, 0, 0]]; if (k === 1) return [[0, 0, 0, 0], [0.5, 0.5, 0.5, 0]]; if (k === 2) return [[0, 0, 0, 0], [0.5, 0.5, 0, 0], [0.5, 0, 0.5, 0], [0, 0.5, 0.5, 0]];
  if (k === 4) { const f = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]; return [...f.map((p) => [...p, 0]), ...f.map((p) => [p[0] + 0.5, p[1], p[2], 1])]; }
  if (k === 5) { const f = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]; return [...f.map((p) => [...p, 0]), ...f.map((p) => [p[0] + 0.25, p[1] + 0.25, p[2] + 0.25, 0])]; } return []; }
const RAD = [0.5, Math.sqrt(3) / 4, Math.sqrt(2) / 4, 0.5, 0.25, Math.sqrt(3) / 8];
export async function create(canvas, { params, mode }) {
  const P = { type: 2, cells: 2, fill: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x070a10, cam: { radius: 9, posterRadius: 7.5, phi: 1.15, theta: 0.7, auto: 0.05 }, hemi: [0xffffff, 0x203040, 1.1], sun: [0xffffff, 1.6, 6, 10, 8] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp);
  function build() { grp.clear(); const k = Math.round(P.type), n = Math.round(P.cells), pts = [];
    if (k === 3) { const a = 1, c = 1.633; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let l = 0; l <= n * 2; l++) { const sh = l % 2 ? [1 / 2, Math.sqrt(3) / 6] : [0, 0]; const x = (i + j / 2 + sh[0]) * a, z = (j * Math.sqrt(3) / 2 + sh[1]) * a; if (Math.hypot(x, z) <= n * 0.75 + 0.01) pts.push([x, l * c / 2 - n * c / 2, z, 0]); } }
    else { const B = basis(k); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let l = 0; l <= n; l++) B.forEach((b) => { const p = [i + b[0], j + b[1], l + b[2]]; if (p.every((v) => v <= n + 1e-6)) pts.push([p[0] - n / 2, p[1] - n / 2, p[2] - n / 2, b[3]]); }); }
    const r0 = k === 3 ? 0.5 : RAD[k]; const rr = P.fill > 0.5 ? r0 : r0 * 0.35; const sc = k === 3 ? 1.4 : 2.4 / Math.max(1, n) * 1.4; const s = 3 / Math.max(n, 1);
    const cols = [new THREE.Color(k === 4 ? 0x9aa8ff : k === 5 ? 0x9ae8ff : 0xffc05a), new THREE.Color(0x5aff9a)];
    const geo = new THREE.SphereGeometry(1, 28, 18); pts.forEach((p) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[p[3]], roughness: 0.25, metalness: k < 4 ? 0.6 : 0.1, transparent: P.fill > 0.5, opacity: 0.92 })); const r = k === 4 && p[3] === 1 ? rr * 1.5 : k === 4 ? rr * 0.7 : rr; m.scale.setScalar(r * s); m.position.set(p[0] * s, p[1] * s, p[2] * s); grp.add(m); });
    if (P.fill < 0.5) { const nb = k === 5 ? 0.4331 : k === 4 ? 0.501 : k === 2 ? 0.7072 : k === 1 ? 0.8661 : 1.001; const mat = new THREE.MeshStandardMaterial({ color: 0x8890a8 }); for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const a = new THREE.Vector3(...pts[i].slice(0, 3)), b = new THREE.Vector3(...pts[j].slice(0, 3)); const d = a.distanceTo(b); if (d < nb + 0.01 && d > 0.05) { const cy = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, d * s, 8), mat); cy.position.copy(a.clone().add(b).multiplyScalar(s / 2)); cy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); grp.add(cy); } } }
    if (k !== 3) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s, s, s)), new THREE.LineBasicMaterial({ color: 0xffffff })); e.position.set((-n / 2 + 0.5) * s, (-n / 2 + 0.5) * s, (-n / 2 + 0.5) * s); grp.add(e); } }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { const m = { sc: 0, bcc: 1, fcc: 2, hcp: 3, nacl: 4, diamond: 5 }[a]; if (m !== undefined) { P.type = m; build(); } if (a === 'toggle') { P.fill = P.fill > 0.5 ? 0 : 1; build(); } },
    readouts: () => { const T = L[Math.round(P.type)]; return [['Lattice', T[0]], ['Examples', T[1]], ['Atoms per unit cell', String(T[2])], ['Nearest neighbours', String(T[3])], ['Space filled by spheres', fmt(T[4], 1) + '%']]; } });
}
