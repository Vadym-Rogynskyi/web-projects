// Magnetic Field — two bar magnets modelled as pairs of magnetic poles. Field lines are traced
// step by step through the combined field, and iron filings on a sheet line up with it.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { gap: 7, angle: 0, flip: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0d12, cam: { radius: 26, posterRadius: 21, phi: 0.95, theta: 0.3, auto: 0.025 }, hemi: [0xe8f0ff, 0x101018, 0.9], sun: [0xffffff, 1.6, 8, 20, 10] });
  const { scene } = st;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.95 })); sheet.rotation.x = -Math.PI / 2; sheet.position.y = -0.62; scene.add(sheet);
  const red = new THREE.MeshStandardMaterial({ color: 0xd8322f, roughness: 0.4, metalness: 0.2 }), blue = new THREE.MeshStandardMaterial({ color: 0x2f5fd8, roughness: 0.4, metalness: 0.2 });
  const mk = () => { const g = new THREE.Group(); const n = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 1.2), red); n.position.x = 1; const s = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 1.2), blue); s.position.x = -1; g.add(n, s); scene.add(g); return g; };
  const m1 = mk(), m2 = mk();
  const filG = new THREE.BoxGeometry(0.42, 0.03, 0.05); const NF = mode === 'embed' ? 2400 : 4200;
  const fil = new THREE.InstancedMesh(filG, new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.7, roughness: 0.4 }), NF); scene.add(fil);
  const fx = new Float32Array(NF), fz = new Float32Array(NF); for (let i = 0; i < NF; i++) { fx[i] = (Math.random() - 0.5) * 33; fz[i] = (Math.random() - 0.5) * 23; }
  const lines = new THREE.Group(); scene.add(lines);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x1d4fd0, transparent: true, opacity: 0.75 });
  let poles = [], paths = [];
  function setPoles() {
    const a2 = P.angle * Math.PI / 180, s2 = P.flip >= 0.5 ? -1 : 1;
    m1.position.set(-P.gap / 2 - 1, 0, 0); m1.rotation.y = 0;
    m2.position.set(P.gap / 2 + 1, 0, 0); m2.rotation.y = -a2 + (s2 < 0 ? Math.PI : 0);
    const pole = (m, local, q) => { const v = new THREE.Vector3(local, 0, 0).applyEuler(m.rotation).add(m.position); return { p: v, q }; };
    poles = [pole(m1, 1.9, 1), pole(m1, -1.9, -1), pole(m2, 1.9, 1), pole(m2, -1.9, -1)];
  }
  const B = (x, y, z) => { let bx = 0, by = 0, bz = 0; for (const { p, q } of poles) { const dx = x - p.x, dy = y - p.y, dz = z - p.z, r2 = dx * dx + dy * dy + dz * dz + 0.05, r3 = r2 * Math.sqrt(r2); bx += q * dx / r3; by += q * dy / r3; bz += q * dz / r3; } return [bx, by, bz]; };
  function trace() {
    lines.children.forEach((l) => l.geometry.dispose()); lines.clear(); paths = [];
    for (const { p, q } of poles) { if (q < 0) continue;
      for (let k = 0; k < 18; k++) {
        const th = k / 18 * Math.PI * 2, ph = (k % 3 - 1) * 0.5;
        let x = p.x + Math.cos(th) * Math.cos(ph) * 0.35, y = p.y + Math.sin(ph) * 0.35, z = p.z + Math.sin(th) * Math.cos(ph) * 0.35; const pts = [new THREE.Vector3(x, y, z)];
        for (let s = 0; s < 500; s++) {
          const [bx, by, bz] = B(x, y, z), m = Math.hypot(bx, by, bz) || 1, h = 0.12; x += bx / m * h; y += by / m * h; z += bz / m * h; pts.push(new THREE.Vector3(x, y, z));
          if (Math.abs(x) > 22 || Math.abs(z) > 16 || Math.abs(y) > 12) break;
          if (poles.some((o) => o.q < 0 && o.p.distanceToSquared(pts[pts.length - 1]) < 0.12)) break;
        }
        if (pts.length > 4) { lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat)); paths.push(pts); }
      }
    }
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  function filings() { for (let i = 0; i < NF; i++) { const [bx, , bz] = B(fx[i], -0.6, fz[i]); q.setFromAxisAngle(up, -Math.atan2(bz, bx)); v.set(fx[i], -0.58, fz[i]); m4.compose(v, q, one); fil.setMatrixAt(i, m4); } fil.instanceMatrix.needsUpdate = true; }
  // glowing beads that run along the field lines
  const NB = 400, bp = new Float32Array(NB * 3), bead = Array.from({ length: NB }, () => ({ l: 0, s: Math.random() }));
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  const beads = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.45, map: glowTexture(THREE, 'rgba(255,120,60,1)', 'rgba(255,80,40,0)'), transparent: true, depthWrite: false, })); beads.frustumCulled = false; scene.add(beads);
  function rebuild() { setPoles(); trace(); filings(); bead.forEach((b) => { b.l = (Math.random() * paths.length) | 0; }); }
  rebuild();
  return sim({
    st, P,
    set() { rebuild(); },
    action(a) { if (a === 'flip') { P.flip = P.flip >= 0.5 ? 0 : 1; rebuild(); } if (a === 'shake') { for (let i = 0; i < NF; i++) { fx[i] = (Math.random() - 0.5) * 33; fz[i] = (Math.random() - 0.5) * 23; } filings(); } },
    step(dt) {
      for (let i = 0; i < NB; i++) { const b = bead[i], path = paths[b.l]; if (!path) continue; b.s += dt * 0.12; if (b.s >= 1) { b.s = 0; b.l = (Math.random() * paths.length) | 0; } const pt = path[Math.min(path.length - 1, (b.s * path.length) | 0)]; bp[i * 3] = pt.x; bp[i * 3 + 1] = pt.y; bp[i * 3 + 2] = pt.z; }
      bg.attributes.position.needsUpdate = true;
    },
    readouts: () => { const [bx, by, bz] = B(0, 0, 0), facing = Math.cos(P.angle * Math.PI / 180) * (P.flip >= 0.5 ? -1 : 1); return [
      ['Facing poles', facing > 0.3 ? 'N faces S: attract' : facing < -0.3 ? 'N faces N: repel' : 'At an angle: twisting force'],
      ['Field midway (relative)', fmt(Math.hypot(bx, by, bz) * 100, 1)],
      ['Gap', fmt(P.gap, 1) + ' units'],
      ['Field lines drawn', String(paths.length)],
      ['Iron filings', NF.toLocaleString('en-US')],
    ]; },
  });
}
