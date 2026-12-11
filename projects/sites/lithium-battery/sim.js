// Lithium-Ion Battery — charging pushes lithium ions out of the cathode's layered oxide, through the electrolyte and
// separator, into the graphite anode, while electrons take the outer circuit. Discharging reverses it. Voltage follows a
// typical LCO/graphite curve between 3.0 V and 4.2 V; heavier current means more resistive loss and heat.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { crate: 1, charging: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08090e, cam: { radius: 22, posterRadius: 18, phi: 1.2, theta: 0.35, target: [0, 1, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.4, 10, 20, 10] });
  const { scene } = st;
  const slab = (x, w, c, o, lbl) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 7, 5), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.5, depthWrite: o > 0.9 })); m.position.x = x; scene.add(m); const l = label(lbl, { size: 0.55, color: '#e8ecff' }); l.position.set(x, 4.3, 0); scene.add(l); return m; };
  slab(-6.3, 0.4, 0xb87333, 1, 'Copper'); slab(-4.2, 3.8, 0x2a2a30, 0.35, 'Graphite anode (−)'); slab(0, 0.3, 0xe8e8f0, 0.25, 'Separator'); slab(4.2, 3.8, 0x3a5a8a, 0.35, 'Cathode LiCoO₂ (+)'); slab(6.3, 0.4, 0xc0c4cc, 1, 'Aluminium');
  for (let i = 0; i < 6; i++) { const g = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 4.8), new THREE.MeshStandardMaterial({ color: 0x555566 })); g.position.set(-4.2, -3 + i * 1.2, 0); scene.add(g); const c = g.clone(); c.material = new THREE.MeshStandardMaterial({ color: 0x5a7aaa }); c.position.x = 4.2; scene.add(c); }
  const wire = new THREE.CatmullRomCurve3([new THREE.Vector3(-6.3, 3.5, 0), new THREE.Vector3(-6.3, 7, 0), new THREE.Vector3(6.3, 7, 0), new THREE.Vector3(6.3, 3.5, 0)]); scene.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 60, 0.08, 8), new THREE.MeshStandardMaterial({ color: 0xd8a060 })));
  const box = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x22252e })); box.position.y = 7; scene.add(box); const bl = label('', { size: 0.45, color: '#7fffb0' }); bl.position.set(0, 7, 0.4); scene.add(bl);
  const NI = 300, ions = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x664400 }), NI); ions.frustumCulled = false; scene.add(ions);
  const NE = 24, els = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4affe0 }), NE); els.frustumCulled = false; scene.add(els);
  const ip = []; for (let i = 0; i < NI; i++) ip.push({ side: 1, layer: Math.floor(Math.random() * 6), off: Math.random(), z: (Math.random() - 0.5) * 4.4, x: 4.2, t: 0, moving: false });
  let soc = 0.15, ph = 0, temp = 25; const m4 = new THREE.Matrix4();
  const ocv = (s) => 3.0 + 0.6 * s + 0.35 * (1 - Math.exp(-s * 12)) + 0.25 * Math.pow(s, 6) - 0.05;
  if (mode === 'poster') { soc = 0.55; ip.forEach((p, i) => { p.side = i / NI < soc ? -1 : 1; }); }
  return sim({ st, P,
    step(dt) { const ch = P.charging > 0.5 ? 1 : -1; const rate = P.crate / 3600 * 60 * (mode === 'poster' ? 0 : 1); soc = Math.max(0, Math.min(1, soc + ch * rate * dt)); temp += (25 + P.crate * P.crate * 4 - temp) * dt * 0.2; ph += dt * (0.2 + P.crate * 0.3);
      const target = Math.round(soc * NI); let anode = ip.filter((p) => p.side === -1 && !p.moving).length + ip.filter((p) => p.moving && p.to === -1).length;
      for (const p of ip) { if (anode < target && p.side === 1 && !p.moving) { p.moving = true; p.to = -1; p.t = 0; anode++; } else if (anode > target && p.side === -1 && !p.moving) { p.moving = true; p.to = 1; p.t = 0; anode--; } if (anode === target) break; }
      ip.forEach((p, i) => { let x; if (p.moving) { p.t += dt * (0.5 + P.crate * 0.5); const from = p.side * 4.2, to = p.to * 4.2; x = from + (to - from) * Math.min(1, p.t); if (p.t >= 1) { p.side = p.to; p.moving = false; } } else x = p.side * (2.6 + p.off * 3.2); const y = -3 + p.layer * 1.2 + 0.18 + (p.moving ? Math.sin(p.t * Math.PI) * 0.6 : 0); m4.makeTranslation(x, y, p.z); ions.setMatrixAt(i, m4); }); ions.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NE; i++) { let u = (i / NE + ph) % 1; if (ch < 0) u = 1 - u; const q = wire.getPointAt(u); m4.makeTranslation(q.x, q.y, 0.15); els.setMatrixAt(i, m4); } els.instanceMatrix.needsUpdate = true; bl.set(fmt(ocv(soc) + ch * P.crate * 0.08, 2) + ' V · ' + fmt(soc * 100, 0) + '%');
      if (soc >= 1 && ch > 0) P.charging = 0; if (soc <= 0 && ch < 0) P.charging = 1; },
    action(a) { if (a === 'charge') P.charging = 1; if (a === 'discharge') P.charging = 0; if (a === 'fast') P.crate = 3; if (a === 'gentle') P.crate = 0.5; },
    readouts: () => { const ch = P.charging > 0.5; return [['Mode', ch ? 'charging: ions → anode' : 'discharging: ions → cathode'], ['State of charge', fmt(soc * 100, 0) + '%'], ['Terminal voltage', fmt(ocv(soc) + (ch ? 1 : -1) * P.crate * 0.08, 2) + ' V'], ['C-rate', fmt(P.crate, 1) + 'C (full in ' + fmt(60 / P.crate, 0) + ' min)'], ['Cell temperature (model)', fmt(temp, 0) + ' °C']]; } });
}
