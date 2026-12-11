// Word Embeddings — language models turn words into vectors so that meaning becomes geometry: similar words sit close
// together and relationships become directions. This 3D map is hand-built to illustrate the idea (real embeddings like
// word2vec use 300+ dimensions), but the vector arithmetic and nearest-neighbour search are computed for real.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const base = { man: [0, 0, 0], woman: [0, 0, 3], king: [6, 4, 0], queen: [6, 4, 3], prince: [5, 2.6, 0], princess: [5, 2.6, 3], boy: [-1.2, -2, 0], girl: [-1.2, -2, 3], father: [1.4, 1, 0.1], mother: [1.4, 1, 3.1], uncle: [1.6, 0.4, 0], aunt: [1.6, 0.4, 3] };
const groups = [[['paris', 'france'], ['rome', 'italy'], ['tokyo', 'japan'], ['kyiv', 'ukraine'], ['madrid', 'spain'], ['berlin', 'germany']], [['walk', 'walked'], ['swim', 'swam'], ['run', 'ran'], ['sing', 'sang']]];
const extra = { dog: [-8, 6, -5], cat: [-8.6, 6.4, -4.2], puppy: [-9.4, 4.6, -5], kitten: [-9.8, 5, -4.1], horse: [-7, 7.2, -6], apple: [-6, -6, 6], banana: [-5.2, -6.8, 6.6], bread: [-7, -5.6, 7.4], cheese: [-6.4, -7.2, 7.6], pizza: [-7.6, -6.2, 8.2] };
export async function create(canvas, { params, mode }) {
  const P = { query: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x06060d, cam: { radius: 27, posterRadius: 23, phi: 1.1, theta: 0.6, target: [0, 2, 0], auto: 0.012 }, hemi: [0xffffff, 0x202040, 1.1], sun: [0xffffff, 1.1, 10, 20, 10] });
  const { scene } = st; const V = {}; Object.assign(V, base, extra); groups[0].forEach(([c, n], i) => { V[n] = [-4 + i * 1.6, 9, -8 + i * 0.4]; V[c] = [-4 + i * 1.6, 11.5, -10 + i * 0.4]; }); groups[1].forEach(([p, q], i) => { V[p] = [8 + i * 1.4, -6, -4 + i]; V[q] = [10.2 + i * 1.4, -7.5, -4 + i]; });
  const nodes = {}; Object.entries(V).forEach(([w, v]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0x8a9aff, emissive: 0x101830 })); m.position.set(...v); scene.add(m); const l = label(w, { size: 0.5, color: '#e8ecff' }); l.position.set(v[0], v[1] + 0.6, v[2]); scene.add(l); nodes[w] = m; });
  const Q = [['king', 'man', 'woman'], ['paris', 'france', 'japan'], ['walk', 'walked', 'swam'], ['puppy', 'dog', 'cat'], ['boy', 'man', 'woman'], ['rome', 'italy', 'ukraine']];
  const arrows = new THREE.Group(); scene.add(arrows); let res = null, pt = new THREE.Vector3();
  const resM = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshBasicMaterial({ color: 0xffd23a })); scene.add(resM);
  const arr = (a, b, c) => { const d = b.clone().sub(a); const h = new THREE.ArrowHelper(d.clone().normalize(), a, d.length(), c, 0.6, 0.35); arrows.add(h); };
  function run() { arrows.clear(); const [a, b, c] = Q[Math.round(P.query)]; const va = new THREE.Vector3(...V[a]), vb = new THREE.Vector3(...V[b]), vc = new THREE.Vector3(...V[c]); pt = va.clone().sub(vb).add(vc); let best = null, bd = Infinity; Object.entries(V).forEach(([w, v]) => { if ([a, b, c].includes(w)) return; const d = pt.distanceTo(new THREE.Vector3(...v)); if (d < bd) { bd = d; best = w; } }); res = [a, b, c, best, bd];
    arr(vb, va, 0xff6a8a); arr(vc, pt, 0xff6a8a); arr(vb, vc, 0x4affe0); resM.position.copy(pt); Object.entries(nodes).forEach(([w, m]) => { m.material.color.set([a, b, c].includes(w) ? 0xff6a8a : w === best ? 0xffd23a : 0x8a9aff); m.scale.setScalar([a, b, c, best].includes(w) ? 1.6 : 1); }); }
  run(); let t = 0;
  return sim({ st, P, set() { run(); },
    step(dt) { resM.rotation.y += dt * 2; if (mode === 'poster') return; t += dt; if (t > 4) { t = 0; P.query = (Math.round(P.query) + 1) % Q.length; run(); } },
    action(a) { const m = { king: 0, capital: 1, tense: 2, young: 3, gender: 4, kyiv: 5 }[a]; if (m !== undefined) { P.query = m; run(); } },
    readouts: () => { const [a, b, c, best, d] = res; return [['Equation', a + ' − ' + b + ' + ' + c], ['Nearest word', best], ['Distance to it', fmt(d, 2)], ['Words in the map', String(Object.keys(V).length)], ['Pink arrows', 'the same relationship, moved']]; } });
}
