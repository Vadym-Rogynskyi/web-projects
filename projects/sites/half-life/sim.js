// Half-Life — radioactive decay is random for each atom but precise for many. Every atom has the same chance to
// decay in each instant; after one half-life about half remain, after two about a quarter. 4,096 atoms in a cube.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { iso: 0, speed: 1, ...params };
  const ISO = [['Carbon-14', 5730, 'years', 'Nitrogen-14', 'β⁻'], ['Iodine-131', 8.02, 'days', 'Xenon-131', 'β⁻'], ['Radon-222', 3.82, 'days', 'Polonium-218', 'α'], ['Uranium-238', 4.468e9, 'years', 'Thorium-234', 'α']];
  const st = stage(canvas, mode, { clear: 0x070a0c, cam: { radius: 34, posterRadius: 27, phi: 1.1, theta: 0.6, auto: 0.05 }, hemi: [0xffffff, 0x202830, 0.7], sun: [0xffffff, 1, 20, 30, 15], fog: [0x070a0c, 45, 100] });
  const { scene } = st; const S = 16, N = S * S * S;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), N); mesh.frustumCulled = false; scene.add(mesh);
  const m4 = new THREE.Matrix4(), live = new THREE.Color(0x7dff8a), dead = new THREE.Color(0x3a4048), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const x = i % S, y = ((i / S) | 0) % S, z = (i / S / S) | 0; m4.makeTranslation((x - S / 2 + 0.5) * 1.3, (y - S / 2 + 0.5) * 1.3, (z - S / 2 + 0.5) * 1.3); mesh.setMatrixAt(i, m4); }
  const alive = new Uint8Array(N); let left = N, hl = 0; // hl = elapsed half-lives
  // flashes
  const FN = 300, fp = new Float32Array(FN * 3), fv = new Float32Array(FN * 3), fa = new Float32Array(FN); let fk = 0;
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const flashes = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xfff2a8, size: 1.2, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flashes.frustumCulled = false; scene.add(flashes);
  const tmp = new THREE.Vector3();
  function paint() { for (let i = 0; i < N; i++) mesh.setColorAt(i, alive[i] ? live : dead); mesh.instanceColor.needsUpdate = true; }
  function reset() { alive.fill(1); left = N; hl = 0; paint(); fp.fill(9999); }
  reset();
  function advance(dhl) {
    const p = 1 - Math.pow(0.5, dhl); hl += dhl; let ch = false;
    for (let i = 0; i < N; i++) if (alive[i] && Math.random() < p) { alive[i] = 0; left--; mesh.setColorAt(i, dead); ch = true; mesh.getMatrixAt(i, m4); tmp.setFromMatrixPosition(m4); const k = fk++ % FN; fp[k * 3] = tmp.x; fp[k * 3 + 1] = tmp.y; fp[k * 3 + 2] = tmp.z; const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u); fv[k * 3] = s * Math.cos(a) * 20; fv[k * 3 + 1] = u * 20; fv[k * 3 + 2] = s * Math.sin(a) * 20; fa[k] = 0; }
    if (ch) mesh.instanceColor.needsUpdate = true;
  }
  if (mode === 'poster') advance(1.3);
  const iso = () => ISO[Math.round(P.iso)];
  const t = () => { const [, T, u] = iso(), v = hl * T; return (v >= 1e6 ? fmt(v / 1e6, 1) + ' million ' : v >= 1e4 ? fmt(v, 0) + ' ' : fmt(v, 1) + ' ') + u; };
  return sim({
    st, P,
    set(k) { if (k === 'iso') reset(); },
    action(a) { if (a === 'reset') reset(); if (a === 'one') advance(1); },
    step(dt) { if (mode === 'poster') return; if (hl < 12) advance(dt * 0.25 * P.speed); for (let k = 0; k < FN; k++) { fa[k] += dt; if (fa[k] > 0.6) { fp[k * 3] = 9999; continue; } fp[k * 3] += fv[k * 3] * dt; fp[k * 3 + 1] += fv[k * 3 + 1] * dt; fp[k * 3 + 2] += fv[k * 3 + 2] * dt; } fg.attributes.position.needsUpdate = true; },
    readouts: () => [
      ['Isotope', `${iso()[0]} → ${iso()[3]} (${iso()[4]} decay)`],
      ['Half-life', (iso()[1] >= 1e6 ? fmt(iso()[1] / 1e9, 2) + ' billion' : fmt(iso()[1], iso()[1] < 100 ? 2 : 0)) + ' ' + iso()[2]],
      ['Time elapsed', t() + ' (' + fmt(hl, 2) + ' half-lives)'],
      ['Atoms left', `${left.toLocaleString('en-US')} of ${N.toLocaleString('en-US')}`],
      ['Expected', fmt(N * Math.pow(0.5, hl), 0)],
    ],
  });
}
