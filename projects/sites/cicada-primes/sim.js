// Cicada Primes — periodical cicadas spend 13 or 17 years underground, then emerge in their millions.
// The simulation runs the years forward and measures how often each cycle collides with predator cycles.
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0xdfe9d6 });
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xdfe9d6, 30, 70);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 34 : 38, phi: 1.25, theta: 0.65, target: [0, 0.5, 0], auto: 0.03 });
  const P = { ...params };
  scene.add(new THREE.HemisphereLight(0xfffbe8, 0x6b5434, 1.3));
  const sun = new THREE.DirectionalLight(0xffefcf, 2.4); sun.position.set(8, 16, 10); scene.add(sun);
  // soil block cutaway with strata
  const strata = [[0x6b4a2b, 1.2], [0x7a5533, 2.2], [0x8b6a44, 2.6], [0x9a7d58, 3]];
  let y0 = 0; for (const [c, h] of strata) { const m = new THREE.Mesh(new THREE.BoxGeometry(18, h, 12), new THREE.MeshStandardMaterial({ color: c, roughness: 1, transparent: true, opacity: 0.38, depthWrite: false })); m.position.y = y0 - h / 2; scene.add(m); y0 -= h; }
  const grass = new THREE.Mesh(new THREE.BoxGeometry(18, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0x6f9a3e, roughness: 1 })); grass.position.y = 0.09; scene.add(grass);
  // trees with roots
  const trees = [[-5, -2], [1.5, 2.5], [5.5, -3]];
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f7f34, roughness: 0.9 }), barkMat = new THREE.MeshStandardMaterial({ color: 0x5a4026, roughness: 1 });
  const rootMat = new THREE.LineBasicMaterial({ color: 0x3a2814 });
  const canopies = [];
  for (const [x, z] of trees) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 6, 8), barkMat); tr.position.set(x, 3, z); scene.add(tr);
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + Math.random() * 0.8, 1), leafMat); c.position.set(x + (Math.random() - 0.5) * 2.4, 6.2 + Math.random() * 1.6, z + (Math.random() - 0.5) * 2.4); scene.add(c); canopies.push(c.position); }
    for (let r = 0; r < 14; r++) { const pts = [new THREE.Vector3(x, 0, z)]; let p = pts[0].clone(); const a = Math.random() * 6.28; for (let s = 0; s < 6; s++) { p = p.clone().add(new THREE.Vector3(Math.cos(a) * 0.5 + (Math.random() - 0.5) * 0.4, -0.55 - Math.random() * 0.3, Math.sin(a) * 0.5 + (Math.random() - 0.5) * 0.4)); pts.push(p); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), rootMat)); }
  }
  // nymphs (underground) and adults (above) as instanced meshes
  const NN = 260;
  const nymphMat = new THREE.MeshStandardMaterial({ color: 0xfff0cf, roughness: 0.5, emissive: 0x6b4a10, emissiveIntensity: 0.35 });
  const nymphs = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.14, 0.32, 4, 8), nymphMat, NN); scene.add(nymphs);
  const adultMat = new THREE.MeshStandardMaterial({ color: 0x1b140e, roughness: 0.4 });
  const adults = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.15, 0.34, 4, 8), adultMat, NN); scene.add(adults);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd6271b });
  const eyes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 6, 4), eyeMat, NN); scene.add(eyes);
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xffb066, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  const wings = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.4, 0.9), wingMat, NN); scene.add(wings);
  [nymphs, adults, eyes, wings].forEach((m) => (m.frustumCulled = false));
  const bugs = Array.from({ length: NN }, (_, i) => { const t = trees[i % 3]; return { tree: t, depth: -0.6 - Math.random() * 7.5, ang: Math.random() * 6.28, rr: 0.5 + Math.random() * 2.8, phase: Math.random(), canopy: canopies[Math.floor(Math.random() * canopies.length)].clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 - 0.2, Math.random() - 0.5).normalize().multiplyScalar(2.3 + Math.random() * 0.6)) }; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), zero = new THREE.Vector3(0, 0, 0);
  let calYear = 2024, yearF = mode === 'poster' ? 16.6 : 0.0, history = [];
  // predator cycles 2–9 years: how often does an emergence coincide with a predator boom?
  function collisions(cycle, span = 300) { let c = 0; for (let p = 2; p <= 9; p++) c += Math.floor(span / lcm(cycle, p)); return c; }
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, val) { P[k] = val; if (k === 'cycle') yearF = Math.min(yearF, val - 0.01); },
    action(a) { if (a === 'emerge') yearF = Math.round(P.cycle) - 0.5; if (a === 'restart') yearF = 0; },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      const cycle = Math.round(P.cycle);
      const yearsPerSec = P.speed * (yearF % 1 > 0.35 && Math.floor(yearF) === cycle - 1 ? 0.08 : 0.5); // slow down for the emergence summer
      const prevYear = Math.floor(yearF);
      yearF += mode === 'poster' ? 0 : dt * yearsPerSec;
      if (yearF >= cycle) { yearF -= cycle; history.push(calYear); }
      if (Math.floor(yearF) !== prevYear) calYear++;
      const y = Math.floor(yearF), f = yearF - y, emergence = y === cycle - 1 && f > 0.35;
      const growth = Math.min(1, (yearF + 1) / cycle);
      const climb = emergence ? Math.min(1, (f - 0.35) / 0.15) : 0;
      bugs.forEach((b, i) => {
        // nymph: feeding on roots at depth, rising toward the surface in the final year
        const depth = emergence ? 0.1 : b.depth * (y >= cycle - 2 ? 1 - (yearF - (cycle - 2)) * 0.45 : 1);
        const nx = b.tree[0] + Math.cos(b.ang) * b.rr, nz = b.tree[1] + Math.sin(b.ang) * b.rr;
        const sc = (0.5 + growth * 0.9) * (climb > 0.98 ? 0 : 1);
        q.setFromEuler(new THREE.Euler(Math.PI / 2 * (emergence ? 0 : 1), b.ang, 0));
        m4.compose(v.set(nx, Math.min(0.1, depth) + Math.sin(t * 2 + i) * 0.02, nz), q, s1.set(sc, sc, sc)); nymphs.setMatrixAt(i, m4);
        // adults: climb trunks then swarm the canopy; vanish after the summer
        if (emergence && climb > 0.05) {
          const swarm = Math.min(1, (f - 0.5) / 0.1);
          const trunk = new THREE.Vector3(b.tree[0] + Math.cos(b.ang) * 0.32, climb * 5.5, b.tree[1] + Math.sin(b.ang) * 0.32);
          const target = swarm > 0 ? trunk.clone().lerp(b.canopy, swarm) : trunk;
          target.x += Math.sin(t * 3 + i) * 0.25 * swarm; target.y += Math.cos(t * 4 + i * 1.7) * 0.2 * swarm;
          const alive = f < 0.97 ? 1 : 0;
          q.setFromEuler(new THREE.Euler(swarm > 0 ? 0.3 : 0, b.ang, 0)); m4.compose(target, q, s1.setScalar(alive)); adults.setMatrixAt(i, m4);
          m4.compose(v.copy(target).add(new THREE.Vector3(0, 0.22, 0.05)), q, s1.setScalar(alive)); eyes.setMatrixAt(i, m4);
          const flap = swarm > 0 ? Math.sin(t * 60 + i) * 0.6 : 0.2; q.setFromEuler(new THREE.Euler(0.4, b.ang + flap, 0)); m4.compose(v.copy(target).add(new THREE.Vector3(0, -0.05, -0.08)), q, s1.setScalar(alive)); wings.setMatrixAt(i, m4);
        } else { m4.compose(zero, q, s1.setScalar(0)); adults.setMatrixAt(i, m4); eyes.setMatrixAt(i, m4); wings.setMatrixAt(i, m4); }
      });
      nymphs.instanceMatrix.needsUpdate = adults.instanceMatrix.needsUpdate = eyes.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => {
      const cycle = Math.round(P.cycle), y = Math.floor(yearF), f = yearF - y;
      const stage = y === cycle - 1 && f > 0.35 ? (f < 0.5 ? 'Emerging!' : f < 0.97 ? 'Adults singing' : 'Eggs → new nymphs') : `Nymph, instar ${Math.min(5, 1 + Math.floor((yearF / cycle) * 5))}`;
      return [['Year underground', `${Math.min(cycle, y + 1)} of ${cycle}`], ['Stage', stage], ['Cycle length', cycle + ' years' + ([13, 17].includes(cycle) ? ' (prime)' : '')], ['Predator clashes / 300 yr', collisions(cycle)], ['vs. 13 & 17 broods meet', 'every ' + lcm(13, 17) + ' years'], ['Emergences seen', history.length]];
    },
  };
}
