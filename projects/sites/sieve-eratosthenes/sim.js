// The sieve of Eratosthenes in 3D. Numbers 2…N stand as blocks on a grid. For each prime p in turn, every multiple
// from p² upward is struck out and sinks; what still stands after p passes √N are exactly the primes.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { N: 400, speed: 6, cols: 20, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0908, cam: { radius: 40, posterRadius: 31, phi: 0.85, theta: 0.3, target: [0, 0, 0], auto: 0.02 }, hemi: [0xfff4e0, 0x222, 1.1], sun: [0xffffff, 1.5, 15, 30, 10] });
  const MAX = 2500; const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.86, 1, 0.86), new THREE.MeshStandardMaterial({ roughness: 0.45 }), MAX); mesh.frustumCulled = false; st.scene.add(mesh);
  let N = 0, comp, struck, h, p, m, done, primes = 0, T = 0, key = '';
  const prime = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n >= 2; };
  function reset() { N = Math.round(P.N); comp = new Uint8Array(N + 1); struck = new Int32Array(N + 1); h = new Float32Array(N + 1).fill(1); p = 2; m = 4; done = false; T = 0; }
  function tick() { if (done) return; if (p * p > N) { done = true; return; } if (m <= N) { if (!comp[m]) { comp[m] = 1; struck[m] = p; } m += p; } else { p++; while (p <= N && comp[p]) p++; m = p * p; } }
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  function draw(dt) { const C = Math.round(P.cols); let cnt = 0; for (let n = 2; n <= N; n++) { const target = comp[n] ? 0.12 : (done ? 2.4 : 1); h[n] += (target - h[n]) * Math.min(1, dt * 6); const i = n - 2, x = (i % C) - C / 2 + 0.5, z = Math.floor(i / C) - Math.ceil((N - 1) / C) / 2; m4.makeScale(1, h[n], 1).setPosition(x, h[n] / 2, z); mesh.setMatrixAt(i, m4); if (comp[n]) col.setHSL((struck[n] * 0.137) % 1, 0.55, 0.22); else { cnt++; col.setHSL(n === p && !done ? 0.0 : 0.12, 0.9, n === p && !done ? 0.6 : done ? 0.62 : 0.5); } if (!comp[n] && m - p === n) col.setHex(0xffffff); mesh.setColorAt(i, col); } mesh.count = N - 1; primes = cnt; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
  reset(); key = Math.round(P.N) + ':' + Math.round(P.cols); if (mode === 'poster') { while (!done) tick(); for (let k = 0; k < 60; k++) draw(0.1); } else draw(1);
  let acc = 0;
  return sim({ st, P, step(dt) { const k = Math.round(P.N) + ':' + Math.round(P.cols); if (k !== key) { key = k; reset(); } if (mode !== 'poster') { acc += dt * P.speed * (p < 6 ? 1 : 3); while (acc > 1) { acc--; tick(); } } draw(dt); },
    action(a) { if (a === 'restart') reset(); if (a === 'finish') while (!done) tick(); if (a === 'fast') P.speed = 60; if (a === 'slow') P.speed = 3; if (a === 'big') P.N = 2400; if (a === 'six') { P.cols = 6; reset(); } },
    readouts: () => { const R = Math.floor(Math.sqrt(N)); return [['Range', '2 … ' + N], ['Sieving with', done ? 'finished (√N ≈ ' + fmt(Math.sqrt(N), 1) + ')' : 'p = ' + p], ['Still standing', String(primes)], ['Primes ≤ N', String(Array.from({ length: N - 1 }, (_, i) => i + 2).filter(prime).length)], ['N / ln N estimate', fmt(N / Math.log(N), 1)]]; } });
}
