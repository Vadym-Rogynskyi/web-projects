// DNA — a B-form double helix built to scale (1 unit = 1 nm): 2 nm wide, 0.34 nm per base pair,
// 10.5 pairs per turn. A helicase unzips it and each strand is copied into two new helices.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

const BASE = { A: 0xff6b6b, T: 0xffd166, G: 0x4dabf7, C: 0x69db7c }, PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
export async function create(canvas, { params, mode }) {
  const P = { speed: 3, replicate: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x050814, starsN: 900, starsR: 120, cam: { radius: 12, posterRadius: 9.5, phi: 1.35, theta: 0.4, auto: 0.06 }, hemi: [0xcfe0ff, 0x1a1030, 1.0], sun: [0xffffff, 1.6, 6, 10, 8], fog: [0x050814, 16, 40] });
  const { scene } = st;
  const NB = 64, RISE = 0.34, TW = 2 * Math.PI / 10.5, R = 1.0, GROOVE = 2.5; // strand 2 offset ~143° → major/minor grooves
  const r = rand(5); let seq = Array.from({ length: NB }, () => 'ATGC'[(r() * 4) | 0]);
  const root = new THREE.Group(); root.rotation.z = Math.PI / 2; scene.add(root); // lie the helix horizontally
  const y0 = -NB * RISE / 2;
  const sugar = new THREE.MeshStandardMaterial({ color: 0xe8ecff, roughness: 0.35, metalness: 0.1 });
  const sugarNew = new THREE.MeshStandardMaterial({ color: 0xc792ff, roughness: 0.35, emissive: 0x220a44 });
  const phosG = new THREE.SphereGeometry(0.16, 12, 8), baseG = new THREE.CylinderGeometry(0.09, 0.09, 1, 8);
  const mats = Object.fromEntries(Object.entries(BASE).map(([k, c]) => [k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.12 })]));
  // per base pair: two backbone balls + two half-rungs, plus the copies that appear behind the fork
  const items = [];
  for (let i = 0; i < NB; i++) {
    const g = { a: new THREE.Mesh(phosG, sugar), b: new THREE.Mesh(phosG, sugar), ra: new THREE.Mesh(baseG, mats[seq[i]]), rb: new THREE.Mesh(baseG, mats[PAIR[seq[i]]]),
      na: new THREE.Mesh(phosG, sugarNew), nb: new THREE.Mesh(phosG, sugarNew), nra: new THREE.Mesh(baseG, mats[PAIR[seq[i]]]), nrb: new THREE.Mesh(baseG, mats[seq[i]]) };
    Object.values(g).forEach((m) => root.add(m)); items.push(g);
  }
  const heli = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.28, 16, 40), new THREE.MeshStandardMaterial({ color: 0xff9f43, roughness: 0.4, emissive: 0x401800 })); heli.rotation.x = Math.PI / 2; root.add(heli);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,170,80,0.9)', 'rgba(255,120,40,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); glow.scale.setScalar(3.5); root.add(glow);
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const rung = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); const d = v2.copy(b).sub(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(up, d.normalize()); };
  let fork = mode === 'poster' ? NB * 0.55 : 0, clock = 0, mutated = -1, copies = 0;
  function layout() {
    for (let i = 0; i < NB; i++) {
      const g = items[i], y = y0 + i * RISE, th = i * TW + clock * 0.0, behind = P.replicate >= 0.5 ? Math.max(0, fork - i) : 0;
      const open = Math.min(1, behind / 6), spread = open * (1.6 + behind * 0.05);
      const pa = new THREE.Vector3(Math.cos(th) * R, y, Math.sin(th) * R), pb = new THREE.Vector3(Math.cos(th + GROOVE) * R, y, Math.sin(th + GROOVE) * R);
      // when unzipped, each old strand swings out sideways and unwinds a little
      const sa = new THREE.Vector3(0, 0, spread), sb = new THREE.Vector3(0, 0, -spread);
      pa.add(sa); pb.add(sb);
      g.a.position.copy(pa); g.b.position.copy(pb);
      const mid = v1.copy(pa).add(pb).multiplyScalar(0.5);
      if (open < 0.02) { rung(g.ra, pa, mid); rung(g.rb, pb, mid); }
      else { const ia = pa.clone().lerp(mid, 0.25 * (1 - open) + 0.12), ib = pb.clone().lerp(mid, 0.25 * (1 - open) + 0.12); const da = pa.clone().add(new THREE.Vector3(-Math.cos(th), 0, -Math.sin(th)).multiplyScalar(0.9)), db = pb.clone().add(new THREE.Vector3(-Math.cos(th + GROOVE), 0, -Math.sin(th + GROOVE)).multiplyScalar(0.9)); rung(g.ra, pa, da); rung(g.rb, pb, db); }
      // new strands: built a few pairs behind the fork, pairing with each old strand
      const built = behind > 3;
      for (const k of ['na', 'nb', 'nra', 'nrb']) g[k].visible = built;
      if (built) {
        const na = pa.clone().add(new THREE.Vector3(-Math.cos(th) * 1.9, 0, -Math.sin(th) * 1.9)), nb = pb.clone().add(new THREE.Vector3(-Math.cos(th + GROOVE) * 1.9, 0, -Math.sin(th + GROOVE) * 1.9));
        g.na.position.copy(na); g.nb.position.copy(nb);
        const ma = pa.clone().lerp(na, 0.5), mb = pb.clone().lerp(nb, 0.5);
        rung(g.nra, na, ma); rung(g.nrb, nb, mb);
      }
      const hl = i === mutated ? 1.6 : 1; g.ra.scale.x = g.ra.scale.z = g.rb.scale.x = g.rb.scale.z = hl;
    }
    const fy = y0 + Math.min(NB - 1, fork) * RISE; heli.position.set(0, fy, 0); glow.position.set(0, fy, 0); heli.visible = glow.visible = P.replicate >= 0.5 && fork < NB;
  }
  layout();
  const gc = () => seq.filter((c) => c === 'G' || c === 'C').length / NB;
  return sim({
    st, P,
    action(a) {
      if (a === 'restart') { fork = 0; }
      if (a === 'mutate') { const i = (Math.random() * NB) | 0, nb = 'ATGC'.replace(seq[i], '')[(Math.random() * 3) | 0]; seq[i] = nb; items[i].ra.material = mats[nb]; items[i].rb.material = mats[PAIR[nb]]; items[i].nrb.material = mats[nb]; items[i].nra.material = mats[PAIR[nb]]; mutated = i; }
    },
    step(dt) {
      clock += dt;
      if (P.replicate >= 0.5 && mode !== 'poster') { fork += dt * P.speed; if (fork > NB + 14) { fork = 0; copies++; } }
      root.rotation.y += dt * 0.15; layout();
    },
    readouts: () => {
      const i = Math.max(0, Math.min(NB - 1, Math.floor(fork)));
      return [
        ['Length shown', `${NB} base pairs · ${fmt(NB * RISE, 1)} nm`],
        ['Turns of the helix', fmt(NB / 10.5, 1)],
        ['GC content', fmt(gc() * 100, 0) + '%'],
        ['Fork at pair', P.replicate >= 0.5 ? `${Math.min(NB, Math.floor(fork))} (${seq[i]}–${PAIR[seq[i]]})` : 'Paused'],
        ['Copies finished', String(copies)],
        ['Mutation', mutated >= 0 ? `pair ${mutated + 1} → ${seq[mutated]}–${PAIR[seq[mutated]]}` : 'none'],
      ];
    },
  });
}
