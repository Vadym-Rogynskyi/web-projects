// Gears — meshing gears trade speed for torque: the output turns slower by the ratio of tooth counts and pushes
// harder by the same ratio (minus friction). Chain a gear train and the ratios multiply, which is how a small
// motor lifts heavy loads and a clock turns once an hour from a fast-spinning escapement.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
function gearGeo(teeth, mod, thick) { const R = teeth * mod / 2, ra = R + mod, rd = R - 1.25 * mod; const s = new THREE.Shape(); const N = teeth; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, w = Math.PI * 2 / N; const pts = [[rd, a0], [rd, a0 + w * 0.12], [ra, a0 + w * 0.3], [ra, a0 + w * 0.5], [rd, a0 + w * 0.68], [rd, a0 + w]]; pts.forEach(([r, a], k) => { const x = r * Math.cos(a), y = r * Math.sin(a); if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y); }); }
  const hole = new THREE.Path(); hole.absarc(0, 0, Math.max(0.3, rd * 0.25), 0, Math.PI * 2, true); s.holes.push(hole); for (let k = 0; k < 5 && rd > 2.2; k++) { const h = new THREE.Path(); const a = k / 5 * Math.PI * 2; h.absarc(Math.cos(a) * rd * 0.6, Math.sin(a) * rd * 0.6, rd * 0.18, 0, Math.PI * 2, true); s.holes.push(h); }
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -thick / 2); }
export async function create(canvas, { params, mode }) {
  const P = { t1: 12, t2: 36, t3: 12, t4: 48, rpm: 60, torque: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x0e0d0b, cam: { radius: 50, posterRadius: 42, phi: 1.1, theta: 0.25, target: [1, 0, 0], auto: 0.01 }, hemi: [0xfff0e0, 0x302820, 1], sun: [0xffffff, 1.8, 10, 20, 20] });
  const { scene } = st; const mod = 0.5; let G = [], labs = [];
  const mats = [0xc8a050, 0xb8bcc8, 0xd8884a, 0x9ab0c8].map((c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: 0.32 }));
  function build() { G.forEach((g) => scene.remove(g.m)); labs.forEach((l) => scene.remove(l)); G = []; labs = []; const T = [P.t1, P.t2, P.t3, P.t4].map(Math.round);
    const r = T.map((t) => t * mod / 2); const x1 = -(r[0] + r[1]), z = [0, 0, 1.4, 1.4]; const pos = [[x1, 0], [0, 0], [0, 0], [r[2] + r[3], 0]];
    T.forEach((t, i) => { const m = new THREE.Mesh(gearGeo(t, mod, 1.1), mats[i]); m.position.set(pos[i][0], pos[i][1], z[i]); scene.add(m); G.push({ m, t, ang: 0 }); });
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x555a66, metalness: 0.9 })); axle.position.set(0, 0, 0.7); scene.add(axle); G.push({ m: axle, extra: true });
    const names = ['Motor ' + T[0] + 't', T[1] + 't', T[2] + 't', 'Output ' + T[3] + 't']; T.forEach((t, i) => { const l = label(names[i], { size: 0.8, color: '#ffe8c0', bg: 'rgba(0,0,0,0.5)' }); l.position.set(pos[i][0], r[i] + 1.6 + (i === 2 ? 0 : 0), z[i] + (i === 2 ? 1.2 : 0)); scene.add(l); labs.push(l); }); }
  build(); const ratio = () => (P.t2 / P.t1) * (P.t4 / P.t3);
  return sim({ st, P, set() { build(); },
    step(dt) { const w1 = P.rpm / 60 * Math.PI * 2 * (mode === 'poster' ? 0 : 1) * 0.25; const g = G; if (!g.length) return; g[0].ang += w1 * dt; g[1].ang = -g[0].ang * P.t1 / P.t2 + Math.PI / P.t2; g[2].ang = g[1].ang; g[3].ang = -g[2].ang * P.t3 / P.t4 + Math.PI / P.t4 + Math.PI; for (let i = 0; i < 4; i++) g[i].m.rotation.z = g[i].ang; },
    action(a) { if (a === 'slow') { P.t1 = 10; P.t2 = 40; P.t3 = 10; P.t4 = 50; } if (a === 'fast') { P.t1 = 40; P.t2 = 12; P.t3 = 36; P.t4 = 12; } if (a === 'equal') { P.t1 = P.t2 = P.t3 = P.t4 = 24; } build(); },
    readouts: () => { const R = ratio(), eff = 0.98 * 0.98; return [['Overall ratio', fmt(R, 2) + ' : 1'], ['Output speed', fmt(P.rpm / R, 1) + ' rpm (motor ' + fmt(P.rpm, 0) + ')'], ['Output torque', fmt(P.torque * R * eff, 1) + ' N·m (motor ' + fmt(P.torque, 1) + ', 98% per mesh)'], ['Power in → out', fmt(P.torque * P.rpm * 2 * Math.PI / 60, 1) + ' W → ' + fmt(P.torque * P.rpm * 2 * Math.PI / 60 * eff, 1) + ' W'], ['Direction', 'output turns the same way as the motor (two meshes)']]; } });
}
