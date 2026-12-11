// Transistor — a MOSFET, the switch repeated billions of times in every chip. A positive voltage on the gate pulls
// electrons up under the thin oxide, forming a channel between source and drain; above the threshold voltage current
// flows. The live curve uses the textbook square-law model of drain current.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline, text } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { vg: 1.2, vd: 1.0, vth: 0.5, ...params };
  const st = stage(canvas, mode, { clear: 0x07080e, cam: { radius: 24, posterRadius: 20, phi: 1.1, theta: 0.45, target: [2, 0, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.4, 10, 20, 15] });
  const { scene } = st;
  const sub = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 6), new THREE.MeshStandardMaterial({ color: 0x5a4a8a, roughness: 0.7, transparent: true, opacity: 0.55 })); sub.position.y = -2; scene.add(sub);
  const nreg = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 6.02), new THREE.MeshStandardMaterial({ color: 0x3a8aff, roughness: 0.5, transparent: true, opacity: 0.85 })); m.position.set(x, -0.79, 0); scene.add(m); return m; };
  nreg(-5); nreg(5);
  const ox = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.25, 6), new THREE.MeshStandardMaterial({ color: 0xe8e8f0, transparent: true, opacity: 0.6 })); ox.position.y = 0.13; scene.add(ox);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0xd0a050, metalness: 0.8, roughness: 0.3, emissive: 0x000000 })); gate.position.y = 0.85; scene.add(gate);
  [[-5, 'Source'], [0, 'Gate'], [5, 'Drain']].forEach(([x, n]) => { const c = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), new THREE.MeshStandardMaterial({ color: 0xb8bcc8, metalness: 0.9, roughness: 0.25 })); c.position.set(x, x === 0 ? 2 : 0.6, 0); scene.add(c); const t = text(n, { size: 0.6, color: '#e8ecff' }); t.position.set(x, x === 0 ? 3.2 : 1.8, 2.8); scene.add(t); });
  const NE = 500, el = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9ae8ff }), NE); el.frustumCulled = false; scene.add(el);
  const ps = []; for (let i = 0; i < NE; i++) ps.push({ x: (Math.random() - 0.5) * 13, y: -Math.random() * 3.8, z: (Math.random() - 0.5) * 5.6, home: 0 });
  const ax = axes({ x: [0, 2, 'Gate voltage V_G (V)'], y: [0, 1, 'Drain current (rel.)'], size: [8, 5, 0], ticksY: 4 }); ax.group.position.set(9, 0, -2); ax.group.rotation.y = -0.5; scene.add(ax.group);
  const cv = polyline(100, 0x5affb0); ax.group.add(cv); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3a6a })); ax.group.add(dot);
  const Id = (vg, vd) => { const ov = vg - P.vth; if (ov <= 0) return 0.002 * Math.exp(ov / 0.08); return vd < ov ? ov * vd - vd * vd / 2 : ov * ov / 2; };
  const IMAX = () => Id(2, 2) || 1;
  function curve() { const pts = []; for (let i = 0; i <= 99; i++) { const v = i / 99 * 2; pts.push(ax.map(v, Math.min(1, Id(v, P.vd) / IMAX()), 0)); } cv.setPoints(pts); dot.position.copy(ax.map(P.vg, Math.min(1, Id(P.vg, P.vd) / IMAX()), 0.05)); }
  curve(); const m4 = new THREE.Matrix4();
  return sim({ st, P, set() { curve(); },
    step(dt) { const ov = Math.max(0, P.vg - P.vth), on = ov > 0; gate.material.emissive.setRGB(0.25 * Math.min(1, P.vg / 2), 0.15 * Math.min(1, P.vg / 2), 0); const flow = Id(P.vg, P.vd) / IMAX();
      ps.forEach((p, i) => { const inN = Math.abs(Math.abs(p.x) - 5) < 1.6 && p.y > -1.6; const chan = i < NE * Math.min(0.5, ov * 0.35);
        if (chan) { p.y += (-0.12 - p.y) * dt * 3; p.x += dt * (1 + 10 * flow) * (mode === 'poster' ? 0 : 1); if (p.x > 6.2) p.x = -6.2; }
        else if (!inN) { p.x += (Math.random() - 0.5) * dt * 2; p.y += (Math.random() - 0.5) * dt * 2 - (p.y > -1 ? dt * 1.5 : 0); p.z += (Math.random() - 0.5) * dt * 2; p.y = Math.max(-3.9, Math.min(-0.15, p.y)); p.x = Math.max(-6.9, Math.min(6.9, p.x)); }
        p.z = Math.max(-2.8, Math.min(2.8, p.z)); m4.makeTranslation(p.x, p.y, p.z); el.setMatrixAt(i, m4); }); el.instanceMatrix.needsUpdate = true; },
    action(a) { if (a === 'off') P.vg = 0.2; if (a === 'on') P.vg = 1.6; if (a === 'edge') P.vg = P.vth + 0.05; curve(); },
    readouts: () => { const r = Id(P.vg, P.vd) / IMAX(); return [['Gate voltage', fmt(P.vg, 2) + ' V'], ['Threshold', fmt(P.vth, 2) + ' V'], ['State', P.vg > P.vth ? 'ON: channel formed' : 'OFF: no channel'], ['Region', P.vg <= P.vth ? 'sub-threshold' : P.vd < P.vg - P.vth ? 'linear' : 'saturation'], ['Drain current', fmt(r * 100, 1) + '% of max']]; } });
}
