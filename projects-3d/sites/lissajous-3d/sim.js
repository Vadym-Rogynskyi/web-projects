// Lissajous knots: three sine waves, one per axis, with whole-number frequency ratios. The tube traces
// (sin(a t + φx), sin(b t + φy), sin(c t + φz)); as the phase drifts the closed curve tumbles through shapes. With
// pairwise-coprime a, b, c the curve can be a genuine knot. A glowing bead runs along it, leaving a comet tail.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { tube } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { a: 3, b: 2, c: 5, drift: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05040a, cam: { radius: 24, posterRadius: 20, phi: 1.2, theta: 0.6, auto: 0.06 }, hemi: [0xffffff, 0x221133, 1.1], sun: [0xffffff, 1.3, 6, 10, 8] });
  const R = 6.5; let mesh = null, ph = 0, key = '', t = 0; const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff })); st.scene.add(bead);
  const TAIL = 120, tail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd0ff, transparent: true, opacity: 0.6 }), TAIL); tail.frustumCulled = false; st.scene.add(tail);
  const pt = (s) => new THREE.Vector3(R * Math.sin(Math.round(P.a) * s + ph * 0.7), R * Math.sin(Math.round(P.b) * s + ph + 0.4), R * Math.sin(Math.round(P.c) * s + ph * 1.3 + 0.9));
  function build() { if (mesh) { st.scene.remove(mesh); mesh.geometry.dispose(); } const pts = []; for (let i = 0; i <= 900; i++) pts.push(pt(i / 900 * Math.PI * 2)); const curve = new THREE.CatmullRomCurve3(pts, true); const g = new THREE.TubeGeometry(curve, 900, 0.16, 8, true); const cols = new Float32Array(g.attributes.position.count * 3); const c = new THREE.Color(); for (let i = 0; i < g.attributes.position.count; i++) { const seg = Math.floor(i / 9) / 900; c.setHSL((seg + ph * 0.05) % 1, 0.85, 0.58); cols.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.4, emissive: 0x111111 })); st.scene.add(mesh); }
  build(); const hist = []; const m4 = new THREE.Matrix4();
  return sim({ st, P, step(dt) { const k = [P.a, P.b, P.c].map(Math.round).join(); if (mode !== 'poster') { ph += dt * 0.25 * P.drift * P.speed; } if (k !== key || (mode !== 'poster' && P.drift > 0.01)) { key = k; build(); } t += dt * 0.6 * P.speed; const p = pt(t); bead.position.copy(p); hist.unshift(p.clone()); if (hist.length > TAIL) hist.pop(); hist.forEach((q, i) => { const s = 1 - i / TAIL; m4.makeScale(s, s, s).setPosition(q.x, q.y, q.z); tail.setMatrixAt(i, m4); }); tail.count = hist.length; tail.instanceMatrix.needsUpdate = true; },
    action(a) { const s = (x, y, z) => { P.a = x; P.b = y; P.c = z; }; if (a === 'k325') s(3, 2, 5); if (a === 'k327') s(3, 2, 7); if (a === 'k234') s(2, 3, 4); if (a === 'k111') s(1, 1, 1); if (a === 'k457') s(4, 5, 7); if (a === 'freeze') P.drift = 0; if (a === 'drift') P.drift = 1; },
    readouts: () => { const a = Math.round(P.a), b = Math.round(P.b), c = Math.round(P.c); return [['Frequencies', `${a} : ${b} : ${c}`], ['Pairwise coprime', gcd(a, b) === 1 && gcd(b, c) === 1 && gcd(a, c) === 1 ? 'yes (knot possible)' : 'no'], ['Phase', fmt(ph % 6.283, 2) + ' rad'], ['Curve', 'x = sin(at), y = sin(bt), z = sin(ct)'], ['Lobes along x', String(a)], ['Drift', P.drift > 0.01 ? 'tumbling' : 'frozen']]; } });
}
