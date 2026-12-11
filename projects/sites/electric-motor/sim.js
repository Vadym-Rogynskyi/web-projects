// Electric Motor — current through a coil in a magnetic field feels a force (F = BIL); a commutator flips the current
// every half turn so the torque keeps pushing the same way. This brushed DC motor's speed follows the real balance
// between supply voltage and back-EMF: ω = (V − IR)/k. Add load and it slows and draws more current.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { volts: 12, load: 0.05, field: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0b10, cam: { radius: 16, posterRadius: 13, phi: 1.15, theta: 0.7, target: [0, 0, 0], auto: 0.01 }, hemi: [0xffffff, 0x303040, 1.1], sun: [0xffffff, 1.5, 10, 20, 10] });
  const { scene } = st; const R = 1.2, k = 0.05, J = 0.002;
  const mag = (x, c, l) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4, 3), new THREE.MeshStandardMaterial({ color: c, metalness: 0.3, roughness: 0.4 })); m.position.x = x; scene.add(m); const t = text(l, { size: 1, color: '#fff', weight: 800 }); t.position.set(x, 0, 1.7); scene.add(t); };
  mag(-4, 0xff3a4a, 'N'); mag(4, 0x3a6aff, 'S');
  const FL = new THREE.Group(); scene.add(FL); for (let y = -1.5; y <= 1.5; y += 0.75) for (let z = -1; z <= 1; z += 1) { const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-3.2, y, z), 6.4, 0x6a7a9a, 0.25, 0.15); FL.add(a); }
  const rotor = new THREE.Group(); scene.add(rotor); const coilM = new THREE.MeshStandardMaterial({ color: 0xd88a3a, metalness: 0.8, roughness: 0.3, emissive: 0x000000 });
  const loop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 4).rotateZ(Math.PI / 4), coilM); for (let i = 0; i < 6; i++) { const l = loop.clone(); l.scale.set(2.4, 1.9, 1); l.position.z = 0; l.rotation.x = Math.PI / 2; l.position.y = -0.1 + i * 0.04; rotor.add(l); }
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb8bcc8, metalness: 0.9 })); scene.add(shaft);
  const comm = new THREE.Group(); comm.position.z = 2.6; scene.add(comm); [0, 1].forEach((i) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 24, 1, false, i * Math.PI + 0.15, Math.PI - 0.3).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc87a3a, metalness: 0.9 })); comm.add(h); });
  const fArrows = [0, 1].map(() => { const a = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x5affb0, 0.3, 0.2); scene.add(a); return a; });
  let ang = 0.3, w = 0, I = 0, tq = 0;
  function phys(dt) { const emf = k * P.field * w; I = (P.volts - emf) / R; tq = k * P.field * I; const load = P.load + 0.0005 * w; w += (tq - Math.sign(w) * load) / J * dt; if (w < 0 && P.volts >= 0) w = Math.max(w, 0); ang += w * dt; }
  if (mode === 'poster') for (let i = 0; i < 2000; i++) phys(0.002);
  return sim({ st, P,
    step(dt) { for (let i = 0; i < 20; i++) phys(dt / 20); const vis = ang * (mode === 'poster' ? 1 : 0.02); rotor.rotation.z = vis; comm.rotation.z = vis; shaft.rotation.z = vis; coilM.emissive.setRGB(Math.min(0.6, Math.abs(I) / 15), Math.min(0.3, Math.abs(I) / 30), 0);
      const c = Math.cos(vis), s = Math.sin(vis), f = Math.min(2, Math.abs(tq) * 6 + 0.3); fArrows.forEach((a, i) => { const sg = i ? -1 : 1; a.position.set(c * 1.15 * sg, s * 1.15 * sg, 0); a.setDirection(new THREE.Vector3(0, sg * (Math.sign(c) || 1), 0)); a.setLength(f, 0.3, 0.2); }); },
    action(a) { if (a === 'stall') P.load = 0.6; if (a === 'free') P.load = 0.0; if (a === 'boost') P.volts = 24; if (a === 'gentle') P.volts = 6; },
    readouts: () => [['Speed', fmt(w * 60 / (2 * Math.PI), 0) + ' rpm'], ['Current', fmt(I, 2) + ' A'], ['Back-EMF', fmt(k * P.field * w, 2) + ' V of ' + fmt(P.volts, 1) + ' V'], ['Torque', fmt(tq * 1000, 1) + ' mN·m'], ['Mechanical power', fmt(tq * w, 1) + ' W']] });
}
