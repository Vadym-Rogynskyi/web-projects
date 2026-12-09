// Prime Spiral — write the counting numbers in a square spiral and light up the primes. Stanisław
// Ulam noticed in 1963 that they line up along diagonals. Switch to Robert Sacks' round version to see curves.
import { stage, sim, THREE, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { n: 20000, style: 0, ...params };
  const MAX = 40000, sieve = new Uint8Array(MAX + 1).fill(1); sieve[0] = sieve[1] = 0; for (let i = 2; i * i <= MAX; i++) if (sieve[i]) for (let j = i * i; j <= MAX; j += i) sieve[j] = 0;
  const st = stage(canvas, mode, { clear: 0x05050a, cam: { radius: 150, posterRadius: 110, phi: 0.7, theta: 0.3, auto: 0.015, far: 2000 }, hemi: [0xffffff, 0x101020, 0.9], sun: [0xffffff, 1.4, 40, 80, 30] });
  const { scene } = st;
  const pillars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 1, 0.8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }), MAX); pillars.frustumCulled = false; scene.add(pillars);
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0x2a2f4a, size: 0.6 })); dots.frustumCulled = false; scene.add(dots);
  const ulam = (k) => { if (k === 1) return [0, 0]; const r = Math.ceil((Math.sqrt(k) - 1) / 2), side = 2 * r, start = (2 * r - 1) ** 2, t = k - start, leg = Math.floor((t - 1) / side), off = (t - 1) % side + 1; return [[r, -r + off], [r - off, r], [-r, r - off], [-r + off, -r]][leg]; };
  const sacks = (k) => { const r = Math.sqrt(k), a = 2 * Math.PI * r; return [Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1]; };
  let count = 0;
  function build() {
    const N = Math.min(MAX, Math.round(P.n)), f = Math.round(P.style) ? sacks : ulam, m4 = new THREE.Matrix4(), c = new THREE.Color(), dp = []; let i = 0; count = 0;
    for (let k = 1; k <= N; k++) { const [x, y] = f(k); if (sieve[k]) { const h = 1 + Math.log(k) * 0.9; m4.makeScale(1, h, 1); m4.setPosition(x, 0, y); pillars.setMatrixAt(i, m4); c.setHSL(0.6 - Math.min(0.6, Math.log(k) / Math.log(MAX) * 0.6), 0.85, 0.6); pillars.setColorAt(i, c); i++; count++; } else dp.push(x, 0, y); }
    pillars.count = i; pillars.instanceMatrix.needsUpdate = true; if (pillars.instanceColor) pillars.instanceColor.needsUpdate = true;
    dots.geometry.dispose(); dots.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  }
  build();
  return sim({
    st, P,
    set() { build(); },
    action(a) { if (a === 'ulam') { P.style = 0; build(); } if (a === 'sacks') { P.style = 1; build(); } },
    step() {},
    readouts: () => { const N = Math.min(MAX, Math.round(P.n)); return [
      ['Numbers placed', N.toLocaleString('en-US')],
      ['Primes found', count.toLocaleString('en-US')],
      ['Estimate N / ln N', fmt(N / Math.log(N), 0)],
      ['Layout', Math.round(P.style) ? 'Sacks spiral (√n turns)' : 'Ulam square spiral'],
      ['Largest prime shown', (() => { for (let k = N; k > 1; k--) if (sieve[k]) return k.toLocaleString('en-US'); return '—'; })()],
    ]; },
  });
}
