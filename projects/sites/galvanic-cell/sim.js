// Galvanic Cell — a zinc strip in zinc sulfate and a copper strip in copper sulfate, joined by a wire and a salt
// bridge: the Daniell cell. Zinc atoms give up electrons and dissolve; copper ions take them and plate out. The
// voltage follows the Nernst equation, E = E° − (0.0592/n) log Q, so it changes with the ion concentrations.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const PAIRS = [['Zn', 'Cu', 1.10, 0xb8c0c8, 0xd87a3a, 0xbfd8ff, 0x3a8aff], ['Mg', 'Cu', 2.71, 0xe0e0e0, 0xd87a3a, 0xe8f0ff, 0x3a8aff], ['Zn', 'Ag', 1.56, 0xb8c0c8, 0xe8e8f0, 0xbfd8ff, 0xe0e8ff]];
export async function create(canvas, { params, mode }) {
  const P = { pair: 0, anode: 1, cathode: 1, load: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0b10, cam: { radius: 26, posterRadius: 21, phi: 1.2, theta: 0.15, target: [0, 4, 0], auto: 0.012 }, hemi: [0xffffff, 0x303040, 1.1], sun: [0xffffff, 1.4, 8, 20, 14] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp);
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false });
  const beak = (x) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 6, 40, 1, true), glass); b.position.set(x, 3, 0); scene.add(b); const l = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 4.5, 40), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.45, roughness: 0.1 })); l.position.set(x, 2.3, 0); scene.add(l); return l; };
  const solA = beak(-6), solC = beak(6);
  const elA = new THREE.Mesh(new THREE.BoxGeometry(1, 7, 0.3), new THREE.MeshStandardMaterial({ metalness: 0.8, roughness: 0.3 })); elA.position.set(-6, 4, 0); scene.add(elA);
  const elC = new THREE.Mesh(new THREE.BoxGeometry(1, 7, 0.3), new THREE.MeshStandardMaterial({ metalness: 0.8, roughness: 0.3 })); elC.position.set(6, 4, 0); scene.add(elC);
  const wireC = new THREE.CatmullRomCurve3([new THREE.Vector3(-6, 7.5, 0), new THREE.Vector3(-6, 10, 0), new THREE.Vector3(-1.4, 11, 0), new THREE.Vector3(1.4, 11, 0), new THREE.Vector3(6, 10, 0), new THREE.Vector3(6, 7.5, 0)]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireC, 80, 0.08, 8), new THREE.MeshStandardMaterial({ color: 0xd8a060, metalness: 0.7 })));
  const meter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.8, 0.6), new THREE.MeshStandardMaterial({ color: 0x20222a })); meter.position.set(0, 11, 0); scene.add(meter);
  let vtext = text('1.10 V', { size: 0.75, color: '#7fffb0', weight: 800 }); vtext.position.set(0, 11, 0.7); vtext.material.depthTest = false; vtext.renderOrder = 5; scene.add(vtext);
  const bridgeC = new THREE.CatmullRomCurve3([new THREE.Vector3(-3.8, 1.5, 0), new THREE.Vector3(-3.8, 6.5, 0), new THREE.Vector3(3.8, 6.5, 0), new THREE.Vector3(3.8, 1.5, 0)]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeC, 60, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false })));
  const labA = text('', { size: 0.7 }), labC = text('', { size: 0.7 }); scene.add(labA, labC);
  const NE = 26, el = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe14a }), NE); el.frustumCulled = false; scene.add(el);
  const NI = 30, ion = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff7aa8, emissive: 0x401020 }), NI); ion.frustumCulled = false; scene.add(ion);
  const NX = 40, ions = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.3 }), NX * 2); ions.frustumCulled = false; scene.add(ions);
  const ip = []; for (let i = 0; i < NX * 2; i++) ip.push({ s: i < NX ? -6 : 6, a: Math.random() * 6.28, r: 0.8 + Math.random() * 1.9, y: 0.4 + Math.random() * 3.8, v: (Math.random() - 0.5) * 0.6 });
  let ph = 0, A, C, Q, E, used = 0;
  function setup() { const p = PAIRS[Math.round(P.pair)]; elA.material.color.set(p[3]); elC.material.color.set(p[4]); solA.material.color.set(p[5]); solC.material.color.set(p[6]);
    scene.remove(labA, labC); const la = text(p[0] + ' anode (−)  oxidation', { size: 0.6, color: '#c8d0ff' }), lc = text(p[1] + ' cathode (+)  reduction', { size: 0.6, color: '#ffc8a0' }); la.position.set(-6, -0.8, 0); lc.position.set(6, -0.8, 0); scene.add(la, lc); labA.visible = false; labC.visible = false; Object.assign(setup, { la, lc }); A = P.anode; C = P.cathode; used = 0; }
  function volts() { const p = PAIRS[Math.round(P.pair)]; const n = 2; Q = p[1] === 'Ag' ? A / (C * C) : A / C; E = p[2] - 0.05916 / n * Math.log10(Q); return E; }
  setup();
  let shown = '';
  return sim({ st, P, set(k) { if (k === 'pair') { scene.remove(setup.la, setup.lc); setup(); } if (k === 'anode') A = P.anode; if (k === 'cathode') C = P.cathode; },
    step(dt) { dt = Math.max(0, dt || 0); const e = volts(); const I = Math.max(0, e) * P.load; const s = mode === 'poster' ? 0 : dt * I * 0.004; if (C > 0.002 && mode !== 'poster') { A += s; C -= s; used += s; elA.scale.x = Math.max(0.3, 1 - used * 0.6); elC.scale.x = 1 + used * 0.6; } ph += (dt || 0) * (0.12 + 0.12 * I); if (!isFinite(ph)) ph = 0;
      const m4 = new THREE.Matrix4(); for (let i = 0; i < NE; i++) { const u = ((i / NE + ph) % 1); m4.makeTranslation(...wireC.getPointAt(u).toArray()); el.setMatrixAt(i, m4); } el.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NI; i++) { const u = ((i / NI + ph * 0.5) % 1); const p = bridgeC.getPointAt(i % 2 ? u : 1 - u); m4.makeTranslation(p.x, p.y, (i % 3 - 1) * 0.2); ion.setMatrixAt(i, m4); ion.setColorAt(i, new THREE.Color(i % 2 ? 0xff7aa8 : 0x7affd8)); } ion.instanceMatrix.needsUpdate = true; ion.instanceColor.needsUpdate = true;
      const pr = PAIRS[Math.round(P.pair)], cA = new THREE.Color(0xc8d0ff), cC = new THREE.Color(pr[1] === 'Ag' ? 0xf0f0ff : 0x3a8aff); const nA = Math.min(NX, Math.round(NX * A / 2)), nC = Math.min(NX, Math.round(NX * C / 2)); let k = 0;
      ip.forEach((q, i) => { const on = i < NX ? i < nA : i - NX < nC; if (!on) return; q.a += dt * q.v; q.y += Math.sin(ph * 3 + i) * dt * 0.2; m4.makeTranslation(q.s + Math.cos(q.a) * q.r, q.y, Math.sin(q.a) * q.r); ions.setMatrixAt(k, m4); ions.setColorAt(k++, i < NX ? cA : cC); }); ions.count = k; ions.instanceMatrix.needsUpdate = true; if (ions.instanceColor) ions.instanceColor.needsUpdate = true;
      const str = fmt(e, 3) + ' V'; if (str !== shown) { shown = str; scene.remove(vtext); vtext = text(str, { size: 0.75, color: '#7fffb0', weight: 800 }); vtext.position.set(0, 11, 0.7); vtext.material.depthTest = false; vtext.renderOrder = 5; scene.add(vtext); } },
    action(a) { if (a === 'reset') setup(); if (a === 'dilute') { C = 0.01; P.cathode = 0.01; } if (a === 'rich') { C = 2; A = 0.01; P.cathode = 2; P.anode = 0.01; } if (a === 'mg') { P.pair = 1; scene.remove(setup.la, setup.lc); setup(); } },
    readouts: () => { const p = PAIRS[Math.round(P.pair)]; return [['Cell', p[0] + ' | ' + p[0] + '²⁺ ‖ ' + (p[1] === 'Ag' ? 'Ag⁺' : p[1] + '²⁺') + ' | ' + p[1]], ['Standard voltage E°', fmt(p[2], 2) + ' V'], ['Anode ion concentration', fmt(A, 3) + ' M'], ['Cathode ion concentration', fmt(C, 3) + ' M'], ['Cell voltage (Nernst)', fmt(volts(), 3) + ' V']]; } });
}
