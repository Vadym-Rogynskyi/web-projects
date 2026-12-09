// Limestone Cave — drip by drip, water carrying dissolved limestone loses carbon dioxide and leaves a
// thin film of calcite. Stalactites grow down, stalagmites grow up, and over millennia they meet.
import { stage, sim, THREE, glowTexture, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { drip: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0b0806, cam: { radius: 26, posterRadius: 20, phi: 1.42, theta: 0.3, target: [0, 5, 0], auto: 0.015 }, hemi: [0x8a6a4a, 0x0a0604, 0.4], sun: false, fog: [0x0b0806, 18, 50] });
  const { scene } = st; const r = rand(31);
  const rockM = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 1, side: THREE.DoubleSide, flatShading: true });
  const rockG = new THREE.SphereGeometry(30, 48, 32); { const p = rockG.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const k = 1 + 0.08 * Math.sin(p[i] * 0.4) * Math.cos(p[i + 2] * 0.35) + (r() - 0.5) * 0.04; p[i] *= k; p[i + 1] = p[i + 1] * 0.42 * k + 6; p[i + 2] *= k; } rockG.computeVertexNormals(); }
  scene.add(new THREE.Mesh(rockG, rockM));
  const pool = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshPhysicalMaterial({ color: 0x2a6a7a, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8 })); pool.rotation.x = -Math.PI / 2; pool.position.set(-8, -5.6, 6); scene.add(pool);
  const lamp = new THREE.PointLight(0xffc27a, 60, 40, 1.6); lamp.position.set(6, 2, 8); scene.add(lamp);
  const lamp2 = new THREE.PointLight(0x7ac8ff, 25, 30, 1.6); lamp2.position.set(-10, 4, -6); scene.add(lamp2);
  const calcite = new THREE.MeshPhysicalMaterial({ color: 0xe8d9c0, roughness: 0.45, clearcoat: 0.6, sheen: 0.4 });
  const CEIL = 12.5, FLOOR = -5.8, sites = [];
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = 2 + r() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d; const rate = 0.3 + r() * 0.9;
    const tite = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 14, 6), calcite); tite.rotation.x = Math.PI; const mite = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 14, 6), calcite); scene.add(tite, mite);
    sites.push({ x, z, rate, tite, mite, up: 0.05, down: 0.05, joined: false, drop: r() }); }
  const NP = 200, dp = new Float32Array(NP * 3), dv = new Float32Array(NP); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const drops = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.25, map: glowTexture(THREE, 'rgba(200,240,255,1)', 'rgba(150,220,255,0)'), transparent: true, depthWrite: false })); drops.frustumCulled = false; scene.add(drops);
  for (let i = 0; i < NP; i++) dp[i * 3 + 1] = -99;
  let years = 0, di = 0, columns = 0;
  const RATE = 0.13; // mm per year, a typical stalactite growth rate; scene units are 10 cm
  function place() {
    for (const s of sites) {
      const gap = CEIL - FLOOR - s.down - s.up;
      if (gap <= 0.05 && !s.joined) { s.joined = true; columns++; }
      s.tite.scale.set(0.1 + s.down * 0.035, s.down, 0.1 + s.down * 0.035); s.tite.position.set(s.x, CEIL - s.down / 2, s.z);
      s.mite.scale.set(0.25 + s.up * 0.09, s.up, 0.25 + s.up * 0.09); s.mite.position.set(s.x, FLOOR + s.up / 2, s.z);
    }
  }
  function grow(dy) { // dy model years
    years += dy;
    for (const s of sites) { if (s.joined) continue; const g = RATE * s.rate * P.drip * dy / 100; s.down += g * 1.0; s.up += g * 0.8; } // 100 mm = 1 unit
    place();
  }
  function dripFx(dt) {
    for (const s of sites) { if (s.joined) continue; s.drop += dt * 0.6 * P.drip * s.rate; if (s.drop > 1) { s.drop = 0; const i = di++ % NP; dp[i * 3] = s.x; dp[i * 3 + 1] = CEIL - s.down; dp[i * 3 + 2] = s.z; dv[i] = 0; } }
    for (let i = 0; i < NP; i++) { if (dp[i * 3 + 1] < -50) continue; dv[i] += 9.8 * dt; dp[i * 3 + 1] -= dv[i] * dt; if (dp[i * 3 + 1] < FLOOR) dp[i * 3 + 1] = -99; }
    dg.attributes.position.needsUpdate = true;
  }
  grow(mode === 'poster' ? 7000 : 3500);
  return sim({
    st, P,
    action(a) { if (a === 'millennia') grow(5000); if (a === 'reset') { years = 0; columns = 0; for (const s of sites) { s.up = s.down = 0.05; s.joined = false; } place(); } },
    step(dt) { if (mode === 'poster') return; grow(dt * 600 * P.speed); dripFx(dt); lamp.intensity = 55 + Math.sin(years * 0.01) * 3; },
    readouts: () => { const tallest = Math.max(...sites.map((s) => s.down)); return [
      ['Time', `${fmt(years / 1000, 1)} thousand years`],
      ['Longest stalactite', fmt(tallest / 10, 2) + ' m'],
      ['Columns formed', `${columns} of ${sites.length}`],
      ['Growth rate (typical)', fmt(RATE * P.drip, 2) + ' mm per year'],
    ]; },
  });
}
