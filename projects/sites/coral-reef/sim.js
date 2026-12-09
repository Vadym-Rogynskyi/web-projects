// Coral Reef — a living reef in 3D. Corals host tiny algae that give them colour and food; when the
// water stays too warm for too long they expel them and turn white. NOAA measures that heat stress in
// Degree Heating Weeks.
import { stage, sim, THREE, rand, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { temp: 28.4, speed: 1, ...params };
  const MMM = 28.0; // the reef's normal warmest-month temperature; bleaching threshold is 1 °C above it
  const st = stage(canvas, mode, { clear: 0x0a4a6a, sky: [[0, '#1a8ab8'], [0.5, '#0b5a80'], [1, '#05243a']], fog: [0x0b5a80, 18, 70], cam: { radius: 26, posterRadius: 20, phi: 1.25, theta: 0.5, target: [0, 3, 0], auto: 0.03 }, hemi: [0xbfefff, 0x0a2a3a, 1.0], sun: [0xe8fbff, 1.8, 5, 30, 8] });
  const { scene } = st; const r = rand(21);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(120, 120, 60, 60), new THREE.MeshStandardMaterial({ color: 0xd8c79a, roughness: 1 })); sand.rotation.x = -Math.PI / 2;
  { const p = sand.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 2] = Math.sin(p[i] * 0.3) * 0.3 + Math.cos(p[i + 1] * 0.25) * 0.3; sand.geometry.computeVertexNormals(); } scene.add(sand);
  const caustic = new THREE.PointLight(0x9fefff, 30, 40, 1.4); caustic.position.set(0, 12, 0); scene.add(caustic);
  // corals: each with a healthy colour; we blend toward bleached white or dead brown
  const corals = [];
  const add = (mesh, color) => { mesh.material = new THREE.MeshStandardMaterial({ color, roughness: 0.7 }); scene.add(mesh); corals.push({ mesh, base: new THREE.Color(color) }); };
  const branch = (x, z, color) => { // staghorn-style branching coral
    const g = new THREE.Group(); g.position.set(x, 0, z); const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
    const grow = (p, d, len, depth) => { const end = p.clone().addScaledVector(d, len); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * (depth + 1) * 0.5, 0.16 * (depth + 1) * 0.5, len, 6), mat); c.position.copy(p).add(end).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(c); if (depth > 0) for (let k = 0; k < 2 + (r() < 0.4); k++) { const nd = d.clone().add(new THREE.Vector3(r() - 0.5, r() * 0.4, r() - 0.5).multiplyScalar(1.2)).normalize(); grow(end, nd, len * 0.78, depth - 1); } };
    for (let k = 0; k < 4; k++) grow(new THREE.Vector3(), new THREE.Vector3(r() - 0.5, 1, r() - 0.5).normalize(), 1.4, 3);
    scene.add(g); corals.push({ mesh: g, base: new THREE.Color(color), mat });
  };
  const palette = [0xff6f91, 0xffa94d, 0x9b5de5, 0x00bbf9, 0xf15bb5, 0x8ac926, 0xffd166];
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 2 + r() * 14; branch(Math.cos(a) * d, Math.sin(a) * d, palette[i % palette.length]); }
  for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = 3 + r() * 15, s = 1 + r() * 1.8; const m = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); add(m, palette[(i + 3) % palette.length]); } // brain corals
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 4 + r() * 12; const m = new THREE.Mesh(new THREE.CylinderGeometry(2 + r() * 1.5, 0.4, 0.35, 24)); m.position.set(Math.cos(a) * d, 1.4 + r() * 1.2, Math.sin(a) * d); add(m, palette[(i + 5) % palette.length]); } // table corals
  corals.forEach((c) => { if (!c.mat) c.mat = c.mesh.material; });
  // fish
  const NF = 160, fish = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.8, 6).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.4 }), NF); fish.frustumCulled = false; scene.add(fish);
  const fp = Array.from({ length: NF }, (_, i) => ({ a: r() * 6.28, rad: 4 + r() * 12, h: 1 + r() * 6, sp: 0.3 + r() * 0.4, ph: r() * 6 }));
  const fc = new THREE.Color(); fp.forEach((f, i) => { fc.setHSL([0.13, 0.55, 0.02, 0.6, 0.12][i % 5], 0.9, 0.55); fish.setColorAt(i, fc); });
  let dhw = 0, health = 1, weeks = 0; const white = new THREE.Color(0xf4f4ee), dead = new THREE.Color(0x6b6250), tmp = new THREE.Color();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  function week() { // one model week of heat stress: accumulate 'hotspots' ≥ 1 °C over the 12-week window
    weeks++; const hot = P.temp - MMM; dhw = Math.max(0, dhw * (11 / 12) + (hot >= 1 ? hot : 0));
    if (dhw >= 12) health = Math.max(0, health - 0.03); else if (dhw < 4) health = Math.min(1, health + 0.004);
  }
  function paint(clock) {
    const bleach = Math.min(1, Math.max(0, (dhw - 2) / 8));
    corals.forEach((c) => { tmp.copy(c.base).lerp(white, bleach).lerp(dead, 1 - health); c.mat.color.copy(tmp); });
    fp.forEach((f, i) => { f.a += 0.01 * f.sp * (0.5 + health); const x = Math.cos(f.a) * f.rad, z = Math.sin(f.a) * f.rad, y = f.h + Math.sin(clock + f.ph) * 0.4; v.set(x, y, z); q.setFromAxisAngle(up, -f.a - Math.PI / 2); m4.compose(v, q, i < NF * (0.25 + 0.75 * health) ? one : v.set(0, 0, 0).clone()); fish.setMatrixAt(i, m4); });
    fish.instanceMatrix.needsUpdate = true; if (fish.instanceColor) fish.instanceColor.needsUpdate = true;
    caustic.position.x = Math.sin(clock * 0.7) * 6; caustic.position.z = Math.cos(clock * 0.5) * 6; caustic.intensity = 26 + Math.sin(clock * 3) * 6;
  }
  let clock = 0, acc = 0;
  if (mode === 'poster') { P.temp = 28.6; }
  paint(0);
  const status = () => dhw >= 12 ? 'Severe bleaching, corals dying' : dhw >= 8 ? 'Severe bleaching likely' : dhw >= 4 ? 'Significant bleaching likely' : P.temp - MMM >= 1 ? 'Heat stress building' : 'Healthy';
  return sim({
    st, P,
    action(a) { if (a === 'heatwave') P.temp = 30.5; if (a === 'cool') P.temp = 27.8; if (a === 'reset') { dhw = 0; health = 1; P.temp = 28.4; } },
    step(dt) { clock += dt; if (mode !== 'poster') { acc += dt * 2 * P.speed; while (acc >= 1) { week(); acc--; } } paint(clock); },
    readouts: () => [
      ['Sea temperature', fmt(P.temp, 1) + ' °C'],
      ['Bleaching threshold', fmt(MMM + 1, 1) + ' °C'],
      ['Degree Heating Weeks', fmt(dhw, 1) + ' °C-weeks'],
      ['Reef status', status()],
      ['Living coral', fmt(health * 100, 0) + '%'],
      ['Weeks simulated', String(weeks)],
    ],
  });
}
