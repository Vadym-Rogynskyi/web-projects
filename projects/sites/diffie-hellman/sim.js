// Diffie–Hellman Key Exchange — two people agree on a shared secret over a channel anyone can watch. Alice and Bob
// each keep a private number, publish g^private mod p, and combine what they receive with their own secret. Both get
// the same key; the eavesdropper only sees the public numbers. The arithmetic below is exact.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const modpow = (b, e, m) => { let r = 1n, x = BigInt(b) % BigInt(m), k = BigInt(e); const M = BigInt(m); while (k > 0n) { if (k & 1n) r = r * x % M; x = x * x % M; k >>= 1n; } return Number(r); };
const PRIMES = [23, 467, 7919, 104729, 2147483647];
export async function create(canvas, { params, mode }) {
  const P = { prime: 1, a: 153, b: 197, g: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x07080e, cam: { radius: 26, posterRadius: 22, phi: 1.15, theta: 0.0, target: [0, 1, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const person = (x, c, n) => { const g = new THREE.Group(); g.position.set(x, 0, 0); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 1.6, 8, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); body.position.y = 1.7; const head = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); head.position.y = 3.6; g.add(body, head); scene.add(g); const l = label(n, { size: 0.6, color: '#fff' }); l.position.set(x, 4.8, 0); scene.add(l); return g; };
  person(-9, 0x4ab0ff, 'Alice'); person(9, 0xff6a9a, 'Bob'); const eve = person(0, 0x6a6a7a, 'Eve (listening)'); eve.position.z = -5;
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 18, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a8aa0 })); wire.position.y = 2; scene.add(wire);
  const orb = (c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })); scene.add(m); return m; };
  const oA = orb(0x4ab0ff), oB = orb(0xff6a9a), kA = orb(0xffd23a), kB = orb(0xffd23a);
  const lA = label('', { size: 0.42, color: '#bfe0ff', bg: 'rgba(0,0,0,0.6)' }), lB = label('', { size: 0.42, color: '#ffc8d8', bg: 'rgba(0,0,0,0.6)' }), lE = label('', { size: 0.42, color: '#d0d0e0', bg: 'rgba(0,0,0,0.6)' }), lP = label('', { size: 0.5, color: '#ffd27a' }); lA.position.set(-9, -0.9, 1); lB.position.set(9, -0.9, 1); lE.position.set(0, -0.9, -5); lP.position.set(0, 7, 0); scene.add(lA, lB, lE, lP);
  let t = 0, v = {};
  function calc() { const p = PRIMES[Math.round(P.prime)], a = Math.max(2, Math.round(P.a)), b = Math.max(2, Math.round(P.b)), g = Math.round(P.g); const A = modpow(g, a, p), B = modpow(g, b, p); v = { p, g, a, b, A, B, sA: modpow(B, a, p), sB: modpow(A, b, p) }; lP.set('Public: prime p = ' + p + ', base g = ' + g); lA.set('secret a = ' + a + ' · sends A = ' + A); lB.set('secret b = ' + b + ' · sends B = ' + B); lE.set('Eve sees p, g, A = ' + A + ', B = ' + B); t = 0; }
  calc(); if (mode === 'poster') t = 3.5;
  return sim({ st, P, set() { calc(); },
    step(dt) { t += dt * (mode === 'poster' ? 0 : 0.5); const u = Math.min(1, t / 2); const y = 2 + Math.sin(u * Math.PI) * 1.5; oA.position.set(-9 + 18 * u, y, 0.4); oB.position.set(9 - 18 * u, y, -0.4); const done = t > 2.2; kA.visible = kB.visible = done; kA.position.set(-9, 6, 0); kB.position.set(9, 6, 0); kA.rotation.y += dt; kB.rotation.y += dt; if (t > 6) t = 0; },
    action(a) { if (a === 'new') { P.a = 2 + Math.floor(Math.random() * 5000); P.b = 2 + Math.floor(Math.random() * 5000); } if (a === 'tiny') P.prime = 0; if (a === 'big') P.prime = 4; calc(); },
    readouts: () => [['Alice computes Bᵃ mod p', String(v.sA)], ['Bob computes Aᵇ mod p', String(v.sB)], ['Shared secret matches', v.sA === v.sB ? 'yes ✓' : 'no'], ['Eve must solve', 'discrete log of ' + v.A + ' base ' + v.g + ' mod ' + v.p], ['Brute force here', 'up to ' + fmt(v.p, 0) + ' tries (real keys: 2048+ bits)']] });
}
