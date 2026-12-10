// Periodic Table in 3D — the first five periods (H to Xe) as columns whose height shows a property: atomic mass,
// Pauling electronegativity, first ionization energy or valence electrons. Trends across periods and down groups
// become a landscape: electronegativity rises toward fluorine, ionization energy peaks at the noble gases.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const D = `H 1 1 1.008 2.20 13.60|He 18 1 4.003 0 24.59|Li 1 2 6.94 0.98 5.39|Be 2 2 9.012 1.57 9.32|B 13 2 10.81 2.04 8.30|C 14 2 12.011 2.55 11.26|N 15 2 14.007 3.04 14.53|O 16 2 15.999 3.44 13.62|F 17 2 18.998 3.98 17.42|Ne 18 2 20.180 0 21.56|Na 1 3 22.990 0.93 5.14|Mg 2 3 24.305 1.31 7.65|Al 13 3 26.982 1.61 5.99|Si 14 3 28.085 1.90 8.15|P 15 3 30.974 2.19 10.49|S 16 3 32.06 2.58 10.36|Cl 17 3 35.45 3.16 12.97|Ar 18 3 39.95 0 15.76|K 1 4 39.098 0.82 4.34|Ca 2 4 40.078 1.00 6.11|Sc 3 4 44.956 1.36 6.56|Ti 4 4 47.867 1.54 6.83|V 5 4 50.942 1.63 6.75|Cr 6 4 51.996 1.66 6.77|Mn 7 4 54.938 1.55 7.43|Fe 8 4 55.845 1.83 7.90|Co 9 4 58.933 1.88 7.88|Ni 10 4 58.693 1.91 7.64|Cu 11 4 63.546 1.90 7.73|Zn 12 4 65.38 1.65 9.39|Ga 13 4 69.723 1.81 6.00|Ge 14 4 72.630 2.01 7.90|As 15 4 74.922 2.18 9.79|Se 16 4 78.971 2.55 9.75|Br 17 4 79.904 2.96 11.81|Kr 18 4 83.798 3.00 14.00|Rb 1 5 85.468 0.82 4.18|Sr 2 5 87.62 0.95 5.69|Y 3 5 88.906 1.22 6.22|Zr 4 5 91.224 1.33 6.63|Nb 5 5 92.906 1.6 6.76|Mo 6 5 95.95 2.16 7.09|Tc 7 5 98 1.9 7.28|Ru 8 5 101.07 2.2 7.36|Rh 9 5 102.91 2.28 7.46|Pd 10 5 106.42 2.20 8.34|Ag 11 5 107.87 1.93 7.58|Cd 12 5 112.41 1.69 8.99|In 13 5 114.82 1.78 5.79|Sn 14 5 118.71 1.96 7.34|Sb 15 5 121.76 2.05 8.61|Te 16 5 127.60 2.1 9.01|I 17 5 126.90 2.66 10.45|Xe 18 5 131.29 2.6 12.13`.split('|').map((r, i) => { const [s, g, p, m, en, ie] = r.split(' '); return { z: i + 1, s, g: +g, p: +p, m: +m, en: +en, ie: +ie }; });
const PROPS = ['Atomic mass (u)', 'Electronegativity (Pauling)', 'First ionization energy (eV)', 'Valence electrons'];
const val = (e, k) => k === 0 ? e.m : k === 1 ? e.en : k === 2 ? e.ie : (e.g <= 2 ? e.g : e.g >= 13 ? e.g - 10 : e.g);
const MAX = [132, 4, 25, 8];
export async function create(canvas, { params, mode }) {
  const P = { prop: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08080f, cam: { radius: 34, posterRadius: 28, phi: 0.95, theta: 0.45, target: [0, 2, 0], auto: 0.015 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.4, 10, 30, 15] });
  const { scene } = st; const pos = (e) => [(e.g - 9.5) * 1.5, (e.p - 3) * 1.6];
  const blocks = D.map((e) => { const blk = e.g <= 2 || e.z === 1 ? 's' : e.g >= 13 ? 'p' : 'd'; const col = new THREE.Color(e.g === 18 ? 0x8a8aa8 : blk === 's' ? 0xff6a5a : blk === 'p' ? 0x4ad0ff : 0xffc04a);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1, 1.3).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.1 })); const [x, z] = pos(e); m.position.set(x, 0, z); scene.add(m);
    const t = text(e.s, { size: 0.55, color: '#ffffff', weight: 800 }); t.position.set(x, 0.5, z); scene.add(t); return { e, m, t, h: 0.1, target: 0.1 }; });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ color: 0x14141f })); base.rotation.x = -Math.PI / 2; base.position.y = -0.01; scene.add(base);
  function apply() { const k = Math.round(P.prop); blocks.forEach((b) => { const v = val(b.e, k); b.target = Math.max(0.08, v / MAX[k] * 9); }); }
  apply(); if (mode === 'poster') blocks.forEach((b) => (b.h = b.target));
  const peak = () => { const k = Math.round(P.prop); return D.reduce((a, e) => (val(e, k) > val(a, k) ? e : a)); };
  return sim({ st, P, set() { apply(); },
    step(dt) { blocks.forEach((b) => { b.h += (b.target - b.h) * Math.min(1, dt * 4); b.m.scale.y = b.h; b.t.position.y = b.h + 0.45; }); },
    action(a) { const m = { mass: 0, en: 1, ie: 2, val: 3 }[a]; if (m !== undefined) { P.prop = m; apply(); } },
    readouts: () => { const k = Math.round(P.prop), p = peak(); return [['Height shows', PROPS[k]], ['Highest', p.s + ' — ' + fmt(val(p, k), k === 3 ? 0 : 2)], ['Elements shown', 'H to Xe (Z = 1–54)'], ['Colours', 'red s-block · gold d-block · blue p-block · grey noble gases']]; } });
}
