// Satellite Constellation — thousands of internet satellites fly in a "Walker" pattern: several orbital planes, evenly
// spaced, each with evenly spaced satellites. Orbits follow Kepler's third law (T = 2π√(a³/μ)), so lower shells circle
// faster. Laser links connect neighbours into a mesh that wraps the planet.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { mapTexture } from '../kit/geo.js';
const MU = 398600.4418, RE = 6371;
export async function create(canvas, { params, mode }) {
  const P = { planes: 22, per: 22, inc: 53, alt: 550, links: 1, speed: 60, ...params };
  const st = stage(canvas, mode, { clear: 0x020309, starsN: 2500, starsR: 400, cam: { radius: 4.2, posterRadius: 3.5, phi: 1.1, theta: 0.6, auto: 0.01, min: 1.6 }, hemi: [0xffffff, 0x203050, 1.2], sun: [0xffffff, 1.1, 5, 3, 5] });
  const { scene } = st; scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshStandardMaterial({ map: mapTexture({ ocean: '#0b2a4a', land: '#3e6a4a', coast: '#8ac0a0' }), roughness: 1 })));
  let sats, mesh, lines, T = 0, simT = 0;
  function build() { [mesh, lines].forEach((m) => m && scene.remove(m)); const np = Math.round(P.planes), ns = Math.round(P.per); sats = []; for (let p = 0; p < np; p++) for (let s = 0; s < ns; s++) sats.push({ raan: p / np * Math.PI * 2, m0: (s / ns + p / (np * ns)) * Math.PI * 2, p, s }); mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.012), new THREE.MeshBasicMaterial({ color: 0xffffff }), sats.length); mesh.frustumCulled = false; scene.add(mesh); lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x4affe0, transparent: true, opacity: 0.35 })); lines.frustumCulled = false; scene.add(lines); const a = RE + P.alt; T = 2 * Math.PI * Math.sqrt(a ** 3 / MU); }
  build(); const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), posArr = [];
  function place() { const r = (RE + P.alt) / RE, inc = P.inc * Math.PI / 180, np = Math.round(P.planes), ns = Math.round(P.per); sats.forEach((s, i) => { const u = s.m0 + simT / T * Math.PI * 2; const x = Math.cos(u), y = Math.sin(u); const xi = x, yi = y * Math.cos(inc), zi = y * Math.sin(inc); const X = xi * Math.cos(s.raan) - yi * Math.sin(s.raan), Y = xi * Math.sin(s.raan) + yi * Math.cos(s.raan); v.set(X * r, zi * r, -Y * r); posArr[i] = v.clone(); m4.makeTranslation(v.x, v.y, v.z); mesh.setMatrixAt(i, m4); }); mesh.instanceMatrix.needsUpdate = true;
    if (P.links > 0.5) { const seg = []; sats.forEach((s, i) => { const nxt = s.p * ns + (s.s + 1) % ns; seg.push(posArr[i], posArr[nxt]); const side = ((s.p + 1) % np) * ns + s.s; if (s.p + 1 < np) seg.push(posArr[i], posArr[side]); }); lines.geometry.dispose(); lines.geometry = new THREE.BufferGeometry().setFromPoints(seg); lines.visible = true; } else lines.visible = false; }
  place();
  return sim({ st, P, set(k) { if (k === 'planes' || k === 'per' || k === 'alt') build(); place(); },
    step(dt) { simT += dt * P.speed * (mode === 'poster' ? 0 : 1); place(); },
    action(a) { if (a === 'starlink') { P.planes = 22; P.per = 22; P.inc = 53; P.alt = 550; } if (a === 'polar') { P.planes = 6; P.per = 11; P.inc = 86.4; P.alt = 780; } if (a === 'gps') { P.planes = 6; P.per = 4; P.inc = 55; P.alt = 20180; } if (a === 'mega') { P.planes = 40; P.per = 40; } build(); place(); },
    readouts: () => { const a = RE + P.alt, vel = Math.sqrt(MU / a); return [['Satellites', String(Math.round(P.planes) * Math.round(P.per))], ['Altitude', fmt(P.alt, 0) + ' km'], ['Orbital period', fmt(T / 60, 1) + ' min'], ['Orbital speed', fmt(vel, 2) + ' km/s'], ['One-way signal delay to ground', fmt(P.alt / 299792 * 1000, 2) + ' ms']]; } });
}
