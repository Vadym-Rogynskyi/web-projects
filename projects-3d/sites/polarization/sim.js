// Polarisation: light is a transverse wave, its electric field oscillating in one plane. A polariser passes only the
// component along its axis, so intensity follows Malus's law I = I₀cos²θ. Two crossed polarisers block everything,
// yet slipping a third one between them at 45° lets a quarter of the light through.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet } from '../kit/four.js';
export async function create(canvas, { params, mode }) {
  const P = { a1: 0, a2: 90, a3: 45, middle: 1, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07080e, cam: { radius: 17, posterRadius: 14, phi: 1.2, theta: 0.9, auto: 0.01 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.2, 10, 14, 8] });
  const { scene } = st; const X = [-10, -4, 0, 4, 10]; const D = Math.PI / 180;
  function filter(x) { const g = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 48).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a4a6a, transparent: true, opacity: 0.45, depthWrite: false })); g.add(disc); for (let k = -6; k <= 6; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.02, 4.6 * Math.sqrt(Math.max(0, 1 - (k / 6.5) ** 2)), 0.05), new THREE.MeshBasicMaterial({ color: 0xbfd8ff })); l.position.set(0.07, 0, k * 0.35); l.rotation.x = 0; g.add(l); } const rim = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.08, 8, 64).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc0c8d8, metalness: 0.6 })); g.add(rim); g.position.x = x; scene.add(g); return g; }
  const F = [filter(X[1]), filter(X[2]), filter(X[3])];
  const wave = edgeSet(800, 0.05, new THREE.MeshBasicMaterial()); scene.add(wave.mesh);
  const screen = new THREE.Mesh(new THREE.CircleGeometry(2.4, 48).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); screen.position.x = X[4] + 1; scene.add(screen);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff2c0 })); lamp.position.x = -13; scene.add(lamp);
  let T = 0, I = [1, 0.5, 0, 0, 0]; const c = new THREE.Color();
  function draw() { const use = [true, P.middle > 0.5, true], ang = [P.a1, P.a3, P.a2].map((a) => a * D); F.forEach((f, i) => { f.rotation.x = ang[i]; f.visible = use[i]; });
    // intensity after each stage; unpolarised in → 1/2
    let inten = 1, pol = null; const seg = [[-13, X[1]], [X[1], X[2]], [X[2], X[3]], [X[3], X[4] + 1]]; const out = []; [0, 1, 2].forEach((i) => { if (!use[i]) { out.push([inten, pol]); return; } inten = pol === null ? inten / 2 : inten * Math.cos(ang[i] - pol) ** 2; pol = ang[i]; out.push([inten, pol]); });
    I = out.map((o) => o[0]); let e = 0; const k = 4, w = 4 * T;
    seg.forEach(([a, b], s) => { const [amp, pa] = s === 0 ? [1, null] : out[s - 1]; const n = 80; let prev = null; for (let j = 0; j <= n; j++) { const x = a + (b - a) * j / n, ph = k * x - w; let y, z; if (pa === null) { const r = Math.sin(ph); const t = ph * 0.37; y = Math.cos(t) * r * 1.6; z = Math.sin(t) * r * 1.6; } else { const r = Math.sqrt(amp) * 2 * Math.sin(ph); y = r * Math.cos(pa); z = r * Math.sin(pa); } const p = [x, y, z]; if (prev) wave.set(e++, prev, p, c.setHSL(0.13, 1, 0.35 + 0.4 * Math.sqrt(amp)).getHex()); prev = p; } }); wave.done(e);
    screen.material.color.setScalar(Math.max(0.03, I[2] * 2)); }
  draw();
  return sim({ st, P, set(k) { if (k === 'a3') P.auto = 0; }, step(dt) { if (mode !== 'poster') { T += dt; if (P.auto) P.a3 = 45 + 45 * Math.sin(T * 0.3); } draw(); },
    action(a) { if (a === 'crossed') { P.a1 = 0; P.a2 = 90; P.middle = 0; } if (a === 'third') { P.middle = 1; P.auto = 0; P.a3 = 45; } if (a === 'parallel') { P.a1 = 0; P.a2 = 0; P.middle = 0; } if (a === 'sweep') { P.middle = 1; P.auto = 1; } },
    readouts: () => [['After first polariser', fmt(I[0] * 100, 1) + '%'], ['After middle', P.middle > 0.5 ? fmt(I[1] * 100, 1) + '%' : 'removed'], ['On the screen', fmt(I[2] * 100, 1) + '%'], ["Malus's law", 'I = I₀ cos²θ'], ['Three-filter paradox', 'crossed pair + 45° filter → 12.5%']] });
}
