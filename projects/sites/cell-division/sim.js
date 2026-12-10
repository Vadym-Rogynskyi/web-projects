// Cell Division — mitosis: copied chromosomes condense, line up on the middle of the cell, are pulled apart by the
// spindle, and the cell pinches in two, each daughter with a full set. Stages are shown as a smooth sequence.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, pairs: 4, ...params };
  const st = stage(canvas, mode, { clear: 0x060812, cam: { radius: 18, posterRadius: 14, phi: 1.2, theta: 0.4, auto: 0.03 }, hemi: [0xffffff, 0x202040, 0.8], sun: [0xffffff, 1.2, 6, 10, 8] });
  const { scene } = st;
  const memM = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.22, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const cellA = new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), memM), cellB = cellA.clone(); scene.add(cellA, cellB);
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(2.8, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xc792ff, transparent: true, opacity: 0.25, depthWrite: false })); scene.add(nuc);
  const poles = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); scene.add(m); return m; });
  const COLS = [0xff5c5c, 0x5fd0ff, 0x7fffb0, 0xffd27a, 0xff9aff, 0xffa54a];
  let chroms = [], fibers;
  function build() {
    chroms.forEach((c) => scene.remove(c.g)); chroms = [];
    const n = Math.round(P.pairs); for (let i = 0; i < n * 2; i++) { const col = COLS[i % n % COLS.length], len = 0.9 + (i % n) * 0.25, g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 });
      const armA = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, len, 4, 8), m), armB = armA.clone(); armA.rotation.z = 0.35; armB.rotation.z = -0.35; armA.position.x = -0.12; armB.position.x = 0.12; g.add(armA, armB);
      const home = new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3).clampLength(0, 2); scene.add(g); chroms.push({ g, armA, armB, home, slot: (i - n + 0.5) / (n * 2) * 6 }); }
    if (fibers) scene.remove(fibers); fibers = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 4 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.5 })); fibers.frustumCulled = false; scene.add(fibers);
  }
  build();
  const STAGES = [['Interphase', 'DNA copied; chromosomes loose and invisible'], ['Prophase', 'chromosomes condense into X shapes'], ['Metaphase', 'chromosomes line up at the middle'], ['Anaphase', 'sister chromatids pulled to opposite poles'], ['Telophase & cytokinesis', 'two nuclei form and the cell pinches in two']];
  let t = mode === 'poster' ? 3.35 : 0; const ss = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  function place() {
    const ph = t % 5.5, cond = ss(0.6, 1.4, ph), align = ss(1.6, 2.3, ph), sep = ss(2.9, 3.8, ph), split = ss(3.9, 4.9, ph), reset = ss(5.1, 5.5, ph);
    const sp = 4.2 * Math.max(cond, 0.0) * (1 - reset); poles[0].position.set(-sp, 0, 0); poles[1].position.set(sp, 0, 0); poles.forEach((p) => (p.visible = cond > 0.1 && reset < 0.9));
    nuc.scale.setScalar(Math.max(0.01, 1 - cond) + reset); nuc.visible = nuc.scale.x > 0.05;
    const d = 2.6 * split; cellA.position.x = -d; cellB.position.x = d; const sq = 1 - 0.3 * split; cellA.scale.set(sq, 1 - 0.05 * split, 1 - 0.05 * split); cellB.scale.copy(cellA.scale);
    const fp = fibers.geometry.attributes.position; let fk = 0;
    chroms.forEach((c, i) => { const s = c.armA.scale; const len = 0.25 + 0.75 * cond; c.armA.scale.set(1, len, 1); c.armB.scale.set(1, len, 1); c.g.visible = true;
      const plate = new THREE.Vector3(0, c.slot, (i % 2 ? 0.4 : -0.4)), pos = c.home.clone().lerp(plate, align);
      const half = 3.2 * sep + 2.6 * split; c.armA.position.x = -0.12 - half; c.armB.position.x = 0.12 + half; c.armA.rotation.z = 0.35 * (1 - sep); c.armB.rotation.z = -0.35 * (1 - sep);
      if (reset > 0) pos.lerp(c.home, reset), c.armA.position.x = -0.12, c.armB.position.x = 0.12;
      c.g.position.copy(pos); c.g.rotation.y = (1 - align) * i;
      const a = c.armA.getWorldPosition(new THREE.Vector3()), b = c.armB.getWorldPosition(new THREE.Vector3()); const show = align > 0.2 && split < 0.8 && reset < 0.5;
      [[poles[0].position, a], [poles[1].position, b]].forEach(([p, q]) => { fp.setXYZ(fk++, show ? p.x : 0, show ? p.y : 0, show ? p.z : 0); fp.setXYZ(fk++, show ? q.x : 0, show ? q.y : 0, show ? q.z : 0); }); });
    fp.needsUpdate = true; place.k = ph < 0.6 || reset > 0.5 ? 0 : ph < 1.6 ? 1 : ph < 2.9 ? 2 : ph < 3.9 ? 3 : 4;
  }
  place();
  return sim({ st, P, set(k) { if (k === 'pairs') build(); },
    action(a) { const m = { pro: 0.9, meta: 2.5, ana: 3.4, telo: 4.6 }[a]; if (m !== undefined) t = m; },
    step(dt) { if (mode === 'poster') return; t += dt * 0.35 * P.speed; place(); },
    readouts: () => { const s = STAGES[place.k]; return [['Stage', s[0]], ['What happens', s[1]], ['Chromosome pairs', String(Math.round(P.pairs)) + ' (humans: 23)'], ['Each daughter gets', 'one copy of every chromosome'], ['Typical duration', 'about an hour in human cells']]; } });
}
