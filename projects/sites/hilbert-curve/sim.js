// Hilbert Curve — a single line that visits every cell of a cube without crossing itself. Each order doubles the
// resolution; in the limit the curve fills space. Indices are mapped to points with Skilling's (2004) transform.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { order: 3, draw: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0a14, cam: { radius: 16, posterRadius: 12, phi: 1.05, theta: 0.7, auto: 0.06 }, hemi: false, sun: false, fog: [0x0a0a14, 22, 50] });
  const { scene } = st;
  function point(h, b) {
    const n = 3, X = [0, 0, 0];
    for (let k = 0; k < b; k++) for (let i = 0; i < n; i++) if ((h >> (k * n + (n - 1 - i))) & 1) X[i] |= 1 << k;
    const N = 2 << (b - 1); let t = X[n - 1] >> 1;
    for (let i = n - 1; i > 0; i--) X[i] ^= X[i - 1];
    X[0] ^= t;
    for (let Q = 2; Q !== N; Q <<= 1) { const Pm = Q - 1; for (let i = n - 1; i >= 0; i--) { if (X[i] & Q) X[0] ^= Pm; else { t = (X[0] ^ X[i]) & Pm; X[0] ^= t; X[i] ^= t; } } }
    return X;
  }
  let line, count = 0, shown = 0, b = 0, box;
  function build() {
    if (line) { scene.remove(line); line.geometry.dispose(); }
    b = Math.round(P.order); count = 1 << (3 * b); const side = (1 << b), s = 8 / side;
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), c = new THREE.Color();
    let bad = 0, prev = null;
    for (let h = 0; h < count; h++) {
      const X = point(h, b);
      if (prev && Math.abs(X[0] - prev[0]) + Math.abs(X[1] - prev[1]) + Math.abs(X[2] - prev[2]) !== 1) bad++;
      prev = X;
      pos[h * 3] = (X[0] + 0.5) * s - 4; pos[h * 3 + 1] = (X[1] + 0.5) * s - 4; pos[h * 3 + 2] = (X[2] + 0.5) * s - 4;
      c.setHSL(0.62 - 0.75 * h / count, 0.85, 0.58); col[h * 3] = c.r; col[h * 3 + 1] = c.g; col[h * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    line = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true })); line.frustumCulled = false; scene.add(line);
    shown = P.draw >= 1 ? count : 0; g.setDrawRange(0, shown || 2);
    build.bad = bad;
  }
  box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8, 8, 8)), new THREE.LineBasicMaterial({ color: 0x33355a })); scene.add(box);
  build();
  return sim({
    st, P,
    set(k) { if (k === 'order') build(); if (k === 'draw') { shown = P.draw >= 1 ? count : 0; } },
    action(a) { if (a === 'redraw') { shown = 0; P.draw = 0; } if (a === 'full') { shown = count; P.draw = 1; } },
    step(dt) { if (mode === 'poster') return; if (shown < count) { shown = Math.min(count, shown + Math.max(1, count * dt * 0.12 * P.speed)); } line.geometry.setDrawRange(0, Math.max(2, Math.floor(shown))); },
    readouts: () => [
      ['Order', String(b)],
      ['Cells visited', count.toLocaleString('en-US')],
      ['Cubes per side', String(1 << b)],
      ['Drawn so far', fmt(Math.floor(shown) / count * 100, 0) + '%'],
      ['Non-adjacent steps (should be 0)', String(build.bad)],
    ],
  });
}
