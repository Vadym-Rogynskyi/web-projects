// Titration — sodium hydroxide drips from a burette into 25 mL of acid. pH is solved exactly from the charge balance
// at every drop, so the S-shaped curve is real chemistry: a steep jump at the equivalence point, a buffer region
// and a pH of 8.7 at equivalence for a weak acid (acetic, pKa 4.76). Phenolphthalein turns pink above pH ≈ 8.2.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline, label } from '../kit/chart.js';
const KW = 1e-14;
function pH(Ka, Ca, Va, Cb, Vb) { const V = Va + Vb, A = Ca * Va / V, Na = Cb * Vb / V; let lo = -1, hi = 15;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, H = 10 ** -m; const f = H + Na - KW / H - A * Ka / (Ka + H); if (f > 0) lo = m; else hi = m; } return (lo + hi) / 2; }
export async function create(canvas, { params, mode }) {
  const P = { acid: 1, conc: 0.1, rate: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0c12, cam: { radius: 27, posterRadius: 23, phi: 1.4, theta: -0.2, target: [0, 6.5, 0], auto: 0.008, min: 12 }, hemi: [0xffffff, 0x303848, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const Va = 25, Cb = 0.1, VMAX = 50;
  const ax = axes({ x: [0, VMAX, 'NaOH added (mL)'], y: [0, 14, 'pH'], size: [16, 12, 0], ticksY: 7 }); ax.group.position.set(-2, 0.5, 0); scene.add(ax.group);
  const curve = polyline(400, 0x5ad0ff); curve.position.copy(ax.group.position); scene.add(curve);
  const eqLine = polyline(2, 0xffd27a, { opacity: 0.6 }); eqLine.position.copy(ax.group.position); scene.add(eqLine); const eqL = label('equivalence', { size: 0.6, color: '#ffd27a' }); scene.add(eqL);
  const bx = -9, beakerG = new THREE.CylinderGeometry(2.6, 2.4, 5, 40, 1, true); const beaker = new THREE.Mesh(beakerG, new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); beaker.position.set(bx, 2.5, 0); scene.add(beaker);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.35, 1, 40), new THREE.MeshStandardMaterial({ color: 0xeef4ff, transparent: true, opacity: 0.75, roughness: 0.1 })); scene.add(liquid);
  const bur = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 9, 20), new THREE.MeshStandardMaterial({ color: 0xdde8ff, transparent: true, opacity: 0.35 })); bur.position.set(bx, 11, 0); scene.add(bur);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 12).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0xdde8ff })); tip.position.set(bx, 6.2, 0); scene.add(tip);
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 20), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.8 })); scene.add(fill);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0xbfd8ff })); scene.add(drop);
  let Vb = 0, dropY = 6, pts = [];
  const Ka = () => (P.acid > 0.5 ? 10 ** -4.76 : 1e3);
  const veq = () => P.conc * Va / Cb;
  function reset() { Vb = 0; pts = []; curve.setPoints([]); }
  function update() { const ph = pH(Ka(), P.conc, Va, Cb, Vb); pts.push(ax.map(Vb, ph, 0)); curve.setPoints(pts); const h = (Va + Vb) / 75 * 4.6; liquid.scale.y = h; liquid.position.set(bx, h / 2 + 0.05, 0);
    const pink = Math.min(1, Math.max(0, (ph - 8.2) / 1.8)); liquid.material.color.setRGB(0.93 + 0.05 * pink, 0.96 - 0.7 * pink, 1 - 0.35 * pink); const left = (VMAX - Vb) / VMAX * 8.5; fill.scale.y = Math.max(0.01, left); fill.position.set(bx, 6.75 + left / 2, 0); return ph; }
  function eq() { const v = veq(); if (v <= VMAX) { eqLine.setPoints([ax.map(v, 0, 0), ax.map(v, 14, 0)]); eqL.position.copy(ax.map(v, 14.6, 0)).add(ax.group.position); eqL.visible = true; } else { eqLine.setPoints([]); eqL.visible = false; } }
  let cur = 1; reset(); eq(); cur = update(); if (mode === 'poster') { while (Vb < VMAX) { Vb += 0.25; cur = update(); } }
  return sim({ st, P, set(k) { if (k === 'acid' || k === 'conc') { reset(); eq(); cur = update(); } },
    step(dt) { if (mode === 'poster' || Vb >= VMAX) { drop.visible = false; return; } drop.visible = true; dropY -= dt * 14; if (dropY < liquid.scale.y) { dropY = 6; const near = Math.abs(Vb - veq()) < 3; Vb = Math.min(VMAX, Vb + (near ? 0.1 : 0.35) * P.rate); cur = update(); } drop.position.set(bx, dropY, 0); },
    action(a) { if (a === 'reset') { reset(); cur = update(); } if (a === 'strong') { P.acid = 0; reset(); eq(); cur = update(); } if (a === 'weak') { P.acid = 1; reset(); eq(); cur = update(); } if (a === 'finish') { while (Vb < VMAX) { Vb += 0.25; cur = update(); } } },
    readouts: () => { const ph0 = pH(Ka(), P.conc, Va, Cb, veq()); return [['Acid', P.acid > 0.5 ? 'acetic acid (weak, pKa 4.76)' : 'hydrochloric acid (strong)'], ['NaOH added', fmt(Vb, 2) + ' mL'], ['pH now', fmt(cur, 2)], ['Equivalence point', fmt(veq(), 1) + ' mL, pH ' + fmt(ph0, 2)], ['Indicator', cur > 8.2 ? 'pink (phenolphthalein)' : 'colourless']]; } });
}
