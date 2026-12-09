// Sandpile — the Bak–Tang–Wiesenfeld model (1987) of self-organised criticality. Drop grains one at a time; a
// site holding 4 grains topples, passing one to each neighbour. The pile tunes itself to a critical state
// where avalanches of every size happen, following a power law.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { rate: 20, drop: 0, ...params }; // drop: 0 centre, 1 random
  const st = stage(canvas, mode, { clear: 0x14100c, sky: [[0, '#2a2018'], [1, '#0a0806']], cam: { radius: 64, posterRadius: 56, phi: 0.85, theta: 0.6, auto: 0.03 }, hemi: [0xfff2dc, 0x302418, 0.9], sun: [0xfff2dc, 1.3, -30, 60, 20], fog: [0x14100c, 110, 220] });
  const { scene } = st; const N = mode === 'embed' ? 61 : 81, C = (N - 1) / 2;
  const h = new Uint8Array(N * N), lit = new Float32Array(N * N);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 1, 0.95).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), N * N); mesh.frustumCulled = false; scene.add(mesh);
  const cols = [0x3a2a1a, 0xb8864a, 0xe0b060, 0xfff0b0].map((c) => new THREE.Color(c)), hotC = new THREE.Color(0xff4a2a), m4 = new THREE.Matrix4(), c = new THREE.Color();
  let grains = 0, lastAv = 0, biggest = 0, avs = 0; const sizes = [];
  function topple(start) {
    const stack = [start]; let size = 0;
    while (stack.length) { const i = stack.pop(); if (h[i] < 4) continue; h[i] -= 4; size++; lit[i] = 1; const x = i % N, y = (i / N) | 0;
      [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].forEach(([a, b]) => { if (a >= 0 && a < N && b >= 0 && b < N) { const j = b * N + a; h[j]++; if (h[j] >= 4) stack.push(j); } else grains--; });
      if (h[i] >= 4) stack.push(i); }
    return size;
  }
  function drop() { const i = P.drop >= 0.5 ? (Math.random() * N * N) | 0 : C * N + C; h[i]++; grains++; if (h[i] >= 4) { const s = topple(i); lastAv = s; biggest = Math.max(biggest, s); avs++; sizes.push(s); if (sizes.length > 4000) sizes.shift(); } }
  function draw(dt) { for (let i = 0; i < N * N; i++) { const x = i % N - C, z = ((i / N) | 0) - C; m4.makeScale(1, 0.35 + h[i] * 0.9, 1); m4.setPosition(x, 0, z); mesh.setMatrixAt(i, m4); c.copy(cols[Math.min(3, h[i])]).lerp(hotC, lit[i]); mesh.setColorAt(i, c); lit[i] = Math.max(0, lit[i] - dt * 4); } mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  for (let k = 0; k < (mode === 'poster' ? 60000 : 12000); k++) drop(); lit.fill(0);
  draw(0);
  let acc = 0;
  const big = () => sizes.filter((s) => s >= 100).length;
  return sim({
    st, P,
    action(a) { if (a === 'reset') { h.fill(0); lit.fill(0); grains = 0; lastAv = biggest = avs = 0; sizes.length = 0; } if (a === 'fill') { for (let k = 0; k < 20000; k++) drop(); } if (a === 'one') drop(); },
    step(dt) { if (mode === 'poster') return; acc += dt * P.rate * 2; while (acc >= 1) { drop(); acc--; } draw(dt); },
    readouts: () => [
      ['Grains on the table', grains.toLocaleString('en-US')],
      ['Last avalanche', lastAv.toLocaleString('en-US') + ' topples'],
      ['Largest avalanche', biggest.toLocaleString('en-US') + ' topples'],
      ['Avalanches (recent 4,000)', `${sizes.length.toLocaleString('en-US')}, of which ${big()} with 100+ topples`],
      ['Toppling rule', '4 grains → 1 to each neighbour'],
    ],
  });
}
