// Chladni Plate — a square metal plate vibrating in a standing wave. Sand bounces off the parts that
// move and comes to rest on the still lines between them, drawing the plate's hidden pattern.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

const MODES = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [1, 5], [3, 5], [4, 5], [2, 7], [3, 7], [5, 6], [4, 7], [6, 7], [5, 8], [3, 8]];
export async function create(canvas, { params, mode }) {
  const P = { mode: 2, strength: 1, sign: -1, ...params };
  const st = stage(canvas, mode, { clear: 0x101216, cam: { radius: 3.4, posterRadius: 2.6, phi: 0.62, theta: 0.5, auto: 0.03 }, hemi: [0xffffff, 0x303038, 0.9], sun: [0xfff2e0, 2.2, 2, 4, 1.5], fog: [0x101216, 5, 14] });
  const { scene } = st;
  const N = 120, geo = new THREE.PlaneGeometry(2, 2, N, N); geo.rotateX(-Math.PI / 2);
  const plate = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0x2c2f36, metalness: 0.9, roughness: 0.32, clearcoat: 0.4 })); scene.add(plate);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.03, 2.02), new THREE.MeshStandardMaterial({ color: 0x55585f, metalness: 0.8, roughness: 0.4 })); edge.position.y = -0.02; scene.add(edge);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.2, 16), new THREE.MeshStandardMaterial({ color: 0x777b83, metalness: 0.9, roughness: 0.3 })); post.position.y = -0.62; scene.add(post);
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.7, 0.04), new THREE.MeshStandardMaterial({ color: 0x8a5a2b })); bow.position.set(1.04, 0.1, 0.6); bow.rotation.z = 0.5; scene.add(bow);
  const G = mode === 'embed' ? 9000 : 16000, gx = new Float32Array(G), gz = new Float32Array(G), gh = new Float32Array(G);
  const sand = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0065, 5, 3), new THREE.MeshStandardMaterial({ color: 0xe9d3a4, roughness: 1 }), G); sand.frustumCulled = false; scene.add(sand);
  const amp = (x, z) => { const [n, m] = MODES[P.mode % MODES.length]; const a = Math.PI * (x + 1) / 2, b = Math.PI * (z + 1) / 2; return Math.cos(n * a) * Math.cos(m * b) + P.sign * Math.cos(m * a) * Math.cos(n * b); };
  function sprinkle() { for (let i = 0; i < G; i++) { gx[i] = Math.random() * 2 - 1; gz[i] = Math.random() * 2 - 1; gh[i] = Math.random() * 0.05; } }
  sprinkle();
  const m4 = new THREE.Matrix4(); let clock = 0, settled = 0;
  function shake(dt) {
    settled = 0; const k = 0.9 * P.strength * dt;
    for (let i = 0; i < G; i++) {
      const a = Math.abs(amp(gx[i], gz[i]));
      // grains on moving plate get kicked randomly in proportion to the local amplitude; still lines trap them
      gx[i] += (Math.random() - 0.5) * a * k * 3; gz[i] += (Math.random() - 0.5) * a * k * 3;
      gh[i] = Math.max(gh[i] * 0.8, a * 0.02 * P.strength * Math.random());
      if (gx[i] < -1 || gx[i] > 1 || gz[i] < -1 || gz[i] > 1) { if (Math.random() < 0.6) { gx[i] = Math.random() * 2 - 1; gz[i] = Math.random() * 2 - 1; } else { gx[i] = Math.max(-0.999, Math.min(0.999, gx[i])); gz[i] = Math.max(-0.999, Math.min(0.999, gz[i])); } }
      if (a < 0.12) settled++;
    }
  }
  function draw() {
    const p = geo.attributes.position.array, vib = Math.sin(clock * 60) * 0.012 * P.strength;
    for (let i = 0; i < p.length; i += 3) p[i + 1] = amp(p[i], p[i + 2]) * vib;
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    for (let i = 0; i < G; i++) { m4.makeTranslation(gx[i], 0.006 + gh[i] + amp(gx[i], gz[i]) * vib, gz[i]); sand.setMatrixAt(i, m4); }
    sand.instanceMatrix.needsUpdate = true;
  }
  for (let k = 0; k < (mode === 'poster' ? 900 : 300); k++) shake(1 / 30);
  draw();
  const freq = () => { const [n, m] = MODES[P.mode % MODES.length]; return (n * n + m * m) / 5; };
  return sim({
    st, P,
    set(k) { if (k === 'mode') P.mode = Math.round(P.mode); },
    action(a) { if (a === 'next') { P.mode = (Math.round(P.mode) + 1) % MODES.length; } if (a === 'sprinkle') sprinkle(); if (a === 'flip') P.sign = -P.sign; },
    step(dt) { clock += dt; if (mode !== 'poster') shake(dt * 1.5); draw(); bow.rotation.z = 0.5 + Math.sin(clock * 3) * 0.05; },
    readouts: () => { const [n, m] = MODES[P.mode % MODES.length]; return [
      ['Mode', `(${n}, ${m}) ${P.sign < 0 ? 'minus' : 'plus'}`],
      ['Relative pitch', fmt(freq(), 2) + '× the (1,2) mode'],
      ['Grains', G.toLocaleString('en-US')],
      ['Grains on still lines', fmt(settled / G * 100, 0) + '%'],
      ['Shaking', fmt(P.strength, 2)],
    ]; },
  });
}
