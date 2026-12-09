// Seafloor Spreading — new crust forms at a mid-ocean ridge and moves away on both sides. As lava cools it records
// the direction of Earth's magnetic field, which flips at random intervals, leaving mirror-image stripes
// (Vine & Matthews, 1963). Crust also sinks as it cools: depth ≈ 2,500 m + 350 m × √(age in Myr).
import { stage, sim, THREE, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { rate: 3, flips: 1, speed: 1, ...params }; // rate: half-spreading in cm/yr
  const st = stage(canvas, mode, { clear: 0x07101a, sky: [[0, '#0d2436'], [1, '#03080e']], cam: { radius: 34, posterRadius: 26, phi: 0.95, theta: 0.55, target: [0, -2, 0], auto: 0.02 }, hemi: [0xbfe4ff, 0x10202a, 0.8], sun: [0xfff2dc, 1.4, -10, 30, 20], fog: [0x07101a, 45, 110] });
  const { scene } = st; let r = rand(5);
  const NX = 240, NZ = 40, L = 50; // L km-ish units each side of 50 shown
  const geo = new THREE.PlaneGeometry(L * 2, 24, NX, NZ); geo.rotateX(-Math.PI / 2);
  const col = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const crust = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true })); scene.add(crust);
  const magma = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3, 24), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); magma.position.y = -3.3; 
  const glow = new THREE.PointLight(0xff6a2a, 6, 18, 2); glow.position.set(0, 1, 0); scene.add(glow);
  // Polarity history: list of reversal times (Myr ago), Poisson with mean interval ~0.45 Myr / flips
  let hist = [], T = 0; // reversal times on an absolute clock (Myr); T = now
  const gap = () => -Math.log(1 - r()) * 0.45 / Math.max(0.1, P.flips);
  function makeHist() { r = rand((Math.random() * 1e6) | 0); hist = []; let tt = T - 80; while (tt < T + 5) { tt += gap(); hist.push(tt); } }
  function extend() { while (hist[hist.length - 1] < T + 5) hist.push(hist[hist.length - 1] + gap()); while (hist.length > 2 && hist[1] < T - 90) hist.shift(); }
  const polarity = (time) => { let k = 0; while (k < hist.length && hist[k] < time) k++; return k % 2 === 0 ? 1 : -1; };
  const pos = geo.attributes.position, nrm = new THREE.Color(0xd8483a), rev = new THREE.Color(0x3a6ed8), c = new THREE.Color();
  function draw() {
    const kmPerUnit = 10; // 1 unit = 10 km, so 100 units = 1,000 km across
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), dist = Math.abs(x) * kmPerUnit; // km from ridge
      const age = dist * 1e5 / (P.rate * 1e6) ; // km→cm / (cm/yr) → yr → Myr: dist*1e5 cm / rate cm/yr /1e6
      const depth = 2500 + 350 * Math.sqrt(age);
      pos.setY(i, -(depth - 2500) / 350 * 0.9 + (Math.abs(x) < 1.2 ? 0.6 - Math.abs(x) * 0.3 : 0) + Math.sin(pos.getZ(i) * 0.7 + x) * 0.04);
      const pol = polarity(T - age);
      c.copy(pol > 0 ? nrm : rev).lerp(new THREE.Color(0x202830), Math.min(0.55, age / 40)); if (Math.abs(x) < 0.6) c.set(0xff7a3a);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  makeHist(); draw();
  let acc = 0;
  return sim({
    st, P,
    set(k) { if (k === 'flips') makeHist(); draw(); },
    action(a) { if (a === 'reroll') { makeHist(); draw(); } if (a === 'slow') { P.rate = 1; draw(); } if (a === 'fast') { P.rate = 8; draw(); } },
    step(dt) { if (mode === 'poster') return; acc += dt; if (acc > 0.1) { T += acc * 0.15 * P.speed; acc = 0; extend(); draw(); } },
    readouts: () => { const edgeAge = 500 * 1e5 / (P.rate * 1e6); return [
      ['Half-spreading rate', fmt(P.rate, 1) + ' cm/yr'],
      ['Distance shown each side', '500 km'],
      ['Crust age at the edges', fmt(edgeAge, 1) + ' Myr'],
      ['Depth at the edges', fmt(2500 + 350 * Math.sqrt(edgeAge), 0) + ' m'],
      ['Reversals recorded', String(hist.filter((h) => h > T - edgeAge && h < T).length)],
      ['Field now', polarity(T) > 0 ? 'Normal (red)' : 'Reversed (blue)'],
    ]; },
  });
}
