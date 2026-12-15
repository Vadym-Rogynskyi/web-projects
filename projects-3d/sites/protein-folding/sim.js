// Protein folding in miniature (the HP model): a chain of 48 beads, orange water-hating (H) and blue water-loving (P).
// Springs hold the chain together; H beads attract each other. Random thermal kicks let it explore; as it cools
// (simulated annealing) it collapses into a compact shape with an oily H core and a polar shell — how real proteins fold.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet } from '../kit/four.js';
const SEQ = 'HPHPPHHPHPPHPHHPPHPHHPHHPPHPPHHPHPHPPHHPHPPHHPHH';
export async function create(canvas, { params, mode }) {
  const P = { temp: 1, cycle: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07080c, cam: { radius: 20, posterRadius: 15, phi: 1.15, theta: 0.5, auto: 0.04 }, hemi: [0xffffff, 0x223, 1.2], sun: [0xffffff, 1.5, 10, 14, 8] });
  const N = SEQ.length; const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshStandardMaterial({ roughness: 0.35 }), N); beads.frustumCulled = false; st.scene.add(beads); const bonds = edgeSet(N, 0.12, new THREE.MeshStandardMaterial({ color: 0xd0d8e8 })); st.scene.add(bonds.mesh);
  const c = new THREE.Color(); for (let i = 0; i < N; i++) beads.setColorAt(i, c.setHex(SEQ[i] === 'H' ? 0xff9a3a : 0x5ab0ff));
  let x, v, T = 0, temp = 1, E = 0, Rg = 0, contacts = 0;
  function reset() { x = []; v = []; for (let i = 0; i < N; i++) { x.push([(i - N / 2) * 1.0, Math.sin(i * 0.7) * 0.4, Math.cos(i * 0.5) * 0.4]); v.push([0, 0, 0]); } T = 0; }
  function forces() { const f = x.map(() => [0, 0, 0]); E = 0; contacts = 0; for (let i = 0; i < N - 1; i++) { const d = [0, 1, 2].map((k) => x[i + 1][k] - x[i][k]), r = Math.hypot(...d), s = 40 * (r - 1) / r; for (let k = 0; k < 3; k++) { f[i][k] += s * d[k]; f[i + 1][k] -= s * d[k]; } }
    for (let i = 0; i < N; i++) for (let j = i + 2; j < N; j++) { const d = [0, 1, 2].map((k) => x[j][k] - x[i][k]), r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; if (r2 > 9) continue; const r = Math.sqrt(r2); let s = 0; if (r < 1.0) s = -60 * (1.0 - r) / r; if (SEQ[i] === 'H' && SEQ[j] === 'H') { if (r < 1.8) { contacts++; E -= 1; } if (r > 1.0 && r < 2.6) s += 3.0 * (r - 1.1) / r * Math.exp(-((r - 1.1) ** 2)); } for (let k = 0; k < 3; k++) { f[i][k] += s * d[k]; f[j][k] -= s * d[k]; } } return f; }
  function step(dt) { const f = forces(); const g = 1.5; for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { v[i][k] += (f[i][k] - g * v[i][k]) * dt + Math.sqrt(2 * g * temp * dt) * (Math.random() * 2 - 1) * 1.7; x[i][k] += v[i][k] * dt; } }
  function draw() { const cm = [0, 1, 2].map((k) => x.reduce((s, p) => s + p[k], 0) / N); Rg = Math.sqrt(x.reduce((s, p) => s + (p[0] - cm[0]) ** 2 + (p[1] - cm[1]) ** 2 + (p[2] - cm[2]) ** 2, 0) / N); const m4 = new THREE.Matrix4(); x.forEach((p, i) => { m4.makeTranslation(p[0] - cm[0], p[1] - cm[1], p[2] - cm[2]); beads.setMatrixAt(i, m4); }); beads.instanceMatrix.needsUpdate = true; beads.instanceColor.needsUpdate = true; for (let i = 0; i < N - 1; i++) bonds.set(i, x[i].map((q, k) => q - cm[k]), x[i + 1].map((q, k) => q - cm[k])); bonds.done(N - 1); }
  reset(); if (mode === 'poster') { for (let k = 0; k < 3000; k++) { temp = Math.max(0.02, 1 - k / 2500); step(0.01); } } draw();
  return sim({ st, P, step(dt) { if (mode === 'poster') return; T += dt * P.speed; if (P.cycle) { const ph = (T % 40) / 40; temp = ph < 0.1 ? 1.5 : Math.max(0.03, 1.5 * (1 - (ph - 0.1) / 0.6)); if (ph < 0.01) reset(); } else temp = P.temp; const n = Math.round(8 * P.speed); for (let k = 0; k < n; k++) step(0.008); draw(); },
    action(a) { if (a === 'melt') { P.cycle = 0; P.temp = 1.5; } if (a === 'cool') { P.cycle = 0; P.temp = 0.03; } if (a === 'anneal') { P.cycle = 1; T = 0; } if (a === 'restart') { reset(); T = 0; } },
    readouts: () => [['Temperature', fmt(temp, 2)], ['H–H contacts', String(contacts)], ['Energy', fmt(E, 0)], ['Radius of gyration', fmt(Rg, 2) + ' bead lengths'], ['Sequence', SEQ.length + ' beads, ' + [...SEQ].filter((s) => s === 'H').length + ' H'], ['State', Rg < 3 ? 'folded (compact core)' : Rg < 5 ? 'molten globule' : 'unfolded']] });
}
