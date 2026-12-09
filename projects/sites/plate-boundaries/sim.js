// Plate Boundaries — Earth's rigid plates meet in three ways: they pull apart (divergent: ridges and rifts),
// push together (convergent: one plate dives beneath the other, building volcanoes and trenches), or slide
// past each other (transform faults like the San Andreas). A cut-away block shows each.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { type: 1, rate: 5, ...params }; // cm/yr
  const st = stage(canvas, mode, { clear: 0x0b0d14, sky: [[0, '#1c2a40'], [1, '#05070c']], cam: { radius: 34, posterRadius: 27, phi: 1.1, theta: 0.7, target: [0, -2, 0], auto: 0.02 }, hemi: [0xffffff, 0x302418, 0.9], sun: [0xfff2dc, 1.3, 10, 30, 20] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp);
  const crustM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true });
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(30, 6, 14), new THREE.MeshStandardMaterial({ color: 0xa0401a, emissive: 0x401006, roughness: 1 })); mantle.position.y = -6; scene.add(mantle);
  const N = 300, quakes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe08a }), N); quakes.frustumCulled = false; scene.add(quakes);
  const lava = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3), 3)), new THREE.PointsMaterial({ color: 0xff7a2a, size: 0.25 })); lava.frustumCulled = false; scene.add(lava);
  let parts = [], qk = [], shift = 0;
  function build() {
    grp.clear(); parts = []; const T = Math.round(P.type);
    const strip = (w, col) => { const g = new THREE.Group(); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(w / 8 - 0.05, 2, 14), crustM(i % 2 ? col : new THREE.Color(col).multiplyScalar(0.85))); b.position.x = (i + 0.5) * w / 8 - w / 2; g.add(b); } return g; };
    if (T === 0) { const L = strip(14, 0x3a5a7a), Rr = strip(14, 0x3a5a7a); L.position.set(-7.5, -2, 0); Rr.position.set(7.5, -2, 0); grp.add(L, Rr); parts = [[L, -1, 'x'], [Rr, 1, 'x']]; const ridge = new THREE.Mesh(new THREE.ConeGeometry(2, 1.6, 4, 1), crustM(0x2a2a2a)); ridge.scale.z = 3.5; ridge.rotation.y = Math.PI / 4; ridge.position.set(0, -0.4, 0); grp.add(ridge); }
    if (T === 1) { const oc = strip(16, 0x3a5a7a), co = strip(14, 0x6a8a4a); oc.position.set(-8, -2, 0); co.position.set(7, -1.4, 0); co.scale.y = 1.6; grp.add(oc, co); const slab = new THREE.Mesh(new THREE.BoxGeometry(12, 1.6, 14), crustM(0x2a4a6a)); slab.position.set(4, -6, 0); slab.rotation.z = -0.6; grp.add(slab); const volc = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 12), crustM(0x5a4a3a)); volc.position.set(8, 2.2, 0); grp.add(volc); parts = [[oc, 1, 'x']]; }
    if (T === 2) { const A = strip(30, 0x6a8a4a), B = strip(30, 0x7a7a4a); A.scale.z = 0.5; B.scale.z = 0.5; A.position.set(0, -2, -3.5); B.position.set(0, -2, 3.5); grp.add(A, B); parts = [[A, -1, 'x'], [B, 1, 'x']]; const road = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 6.9), new THREE.MeshBasicMaterial({ color: 0xffffff })); road.position.set(0, -0.97, -3.5); A.add(road); const road2 = road.clone(); road2.position.set(0, -0.97 + 2 - 2, 0); B.add(road2); road.position.set(0, 1.03, 0); road2.position.set(0, 1.03, 0); }
    shift = 0; qk = [];
  }
  build();
  const m4 = new THREE.Matrix4(); const lp = lava.geometry.attributes.position.array;
  function update(dt) {
    const T = Math.round(P.type), v = P.rate * 0.06 * dt; shift = (shift + v) % 2; parts.forEach(([g, s]) => { g.children.forEach((b, i) => { if (!b.isMesh || b.geometry.type !== 'BoxGeometry') return; }); g.position.x += s * v * 0.3; if (Math.abs(g.position.x) > 22) g.position.x -= s * 2; });
    if (T === 0) parts.forEach(([g, s]) => { if (Math.abs(g.position.x) > 9.5) g.position.x = s * 7.5; });
    if (T === 1) parts.forEach(([g]) => { if (g.position.x > -6) g.position.x = -8; });
    if (T === 2) parts.forEach(([g, s]) => { if (Math.abs(g.position.x) > 3) g.position.x = 0; });
    if (Math.random() < P.rate * dt * 0.6) { const q = T === 0 ? [(Math.random() - 0.5) * 1.5, -1 - Math.random() * 2, (Math.random() - 0.5) * 13] : T === 1 ? (() => { const s = Math.random() * 10; return [s * Math.cos(0.6) - 1, -1 - s * Math.sin(0.6) - Math.random(), (Math.random() - 0.5) * 13]; })() : [(Math.random() - 0.5) * 0.6, -1 - Math.random() * 1.5, (Math.random() - 0.5) * 1.5 + ((Math.random() < 0.5) ? -1 : 1) * 0.2]; qk.push([q, 1]); }
    qk = qk.filter((q) => (q[1] -= dt * 0.5) > 0).slice(-N); qk.forEach(([q, l], i) => { m4.makeScale(l + 0.2, l + 0.2, l + 0.2); m4.setPosition(q[0], q[1], q[2]); quakes.setMatrixAt(i, m4); }); quakes.count = qk.length; quakes.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 400; i++) { const o = i * 3; if (T === 2) { lp[o + 1] = -99; continue; } if (lp[o + 1] < -50 || lp[o + 1] > (T === 0 ? 0.6 : 4.5) || Math.random() < 0.01) { lp[o] = T === 0 ? (Math.random() - 0.5) * 1 : 8 + (Math.random() - 0.5); lp[o + 1] = T === 0 ? -4 : -3; lp[o + 2] = (Math.random() - 0.5) * (T === 0 ? 13 : 1.2); } lp[o + 1] += dt * (1 + Math.random() * 2); } lava.geometry.attributes.position.needsUpdate = true;
  }
  for (let i = 0; i < (mode === 'poster' ? 120 : 1); i++) update(1 / 30);
  const NAMES = [['Divergent', 'Mid-Atlantic Ridge, East African Rift', 'new crust, rift valleys, shallow quakes'], ['Convergent (subduction)', 'Andes, Japan, Cascades', 'trench, volcanoes, deep quakes down the slab'], ['Transform', 'San Andreas Fault, Alpine Fault', 'plates slide past; shallow quakes, offset roads']];
  return sim({ st, P, set(k) { if (k === 'type') build(); },
    action(a) { const m = { div: 0, conv: 1, trans: 2 }[a]; if (m !== undefined) { P.type = m; build(); } },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => { const n = NAMES[Math.round(P.type)]; return [['Boundary', n[0]], ['Examples', n[1]], ['Features', n[2]], ['Plate speed', fmt(P.rate, 1) + ' cm/yr (about as fast as fingernails grow)'], ['In a million years', fmt(P.rate * 10, 0) + ' km']]; } });
}
