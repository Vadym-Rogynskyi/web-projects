// Murmuration — thousands of starlings at dusk. Each bird follows three local rules (separation,
// alignment, cohesion) with its nearest neighbours; a falcon can strike and the wave ripples through.
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1b2350'); g.addColorStop(0.35, '#4a3f78'); g.addColorStop(0.55, '#c76a6a'); g.addColorStop(0.66, '#f2a65a'); g.addColorStop(0.72, '#ffd08a'); g.addColorStop(1, '#2a1c2a');
  x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function create(canvas, { params, mode }) {
  const P = { cohesion: 1, alignment: 1, separation: 1, speed: 1, falcon: 1, ...params };
  const R = renderer(THREE, canvas, { clear: 0x1b2350 });
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1, 0.5, 2000);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 130 : 160, phi: 1.72, theta: 0.3, target: [0, 70, 0], auto: 0.02, min: 60, max: 600 });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(sky);
  scene.fog = new THREE.Fog(0x3a2c44, 350, 900);
  // ground: reed beds and a distant treeline as dark silhouettes
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ color: 0x120c14 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const treeM = new THREE.MeshBasicMaterial({ color: 0x0c080e });
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2, r = 380 + Math.random() * 260, h = 20 + Math.random() * 45;
    const t = new THREE.Mesh(new THREE.ConeGeometry(6 + Math.random() * 10, h, 6), treeM); t.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); scene.add(t);
  }
  const water = new THREE.Mesh(new THREE.CircleGeometry(220, 48), new THREE.MeshBasicMaterial({ color: 0x6a4a5a, transparent: true, opacity: 0.5 }));
  
  // birds
  const N = mode === 'embed' ? 1800 : 3200;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), nb = new Uint16Array(N);
  for (let i = 0; i < N; i++) {
    const u = Math.random(), v = Math.random(), w = Math.random();
    pos[i * 3] = (u - 0.5) * 120; pos[i * 3 + 1] = 60 + (v - 0.5) * 40; pos[i * 3 + 2] = (w - 0.5) * 120;
    vel[i * 3] = 12 + Math.random() * 3; vel[i * 3 + 1] = (Math.random() - 0.5) * 2; vel[i * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  const geo = new THREE.ConeGeometry(0.55, 2.2, 4); geo.rotateX(Math.PI / 2); geo.scale(1, 0.35, 1);
  const wing = new THREE.PlaneGeometry(3.2, 0.7); wing.rotateX(-Math.PI / 2);
  const merged = new THREE.BufferGeometry();
  { // merge body + wings into one tiny silhouette
    const a = geo.toNonIndexed(), b = wing.toNonIndexed();
    const arr = new Float32Array(a.attributes.position.array.length + b.attributes.position.array.length);
    arr.set(a.attributes.position.array); arr.set(b.attributes.position.array, a.attributes.position.array.length);
    merged.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  }
  const birds = new THREE.InstancedMesh(merged, new THREE.MeshBasicMaterial({ color: 0x0b0710, side: THREE.DoubleSide }), N);
  birds.frustumCulled = false; scene.add(birds);
  // falcon
  const falcon = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050305 }));
  scene.add(falcon);
  const F = { p: new THREE.Vector3(400, 150, 0), v: new THREE.Vector3(), t: 0, mode: 'circling' };
  // spatial hash
  const CELL = 9, grid = new Map();
  const key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), fwd = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
  let clock = 0, spread = 0, meanSpeed = 0, avgNb = 0, strikes = 0;
  function strike() { F.mode = 'stoop'; F.t = 0; strikes++; }
  function step(dt) {
    grid.clear();
    for (let i = 0; i < N; i++) {
      const k = key(Math.floor(pos[i * 3] / CELL), Math.floor(pos[i * 3 + 1] / CELL), Math.floor(pos[i * 3 + 2] / CELL));
      let b = grid.get(k); if (!b) grid.set(k, (b = [])); b.push(i);
    }
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < N; i++) { cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2]; } cx /= N; cy /= N; cz /= N;
    const R2 = CELL * CELL, SEP = 1.6 * P.separation, ROOST = [Math.sin(clock * 0.05) * 60, 70 + Math.sin(clock * 0.09) * 20, Math.cos(clock * 0.04) * 60];
    let sp = 0, nsum = 0, sd = 0;
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL), gz = Math.floor(z / CELL);
      let n = 0, ax = 0, ay = 0, az = 0, mx = 0, my = 0, mz = 0, sx = 0, sy = 0, sz = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const b = grid.get(key(gx + dx, gy + dy, gz + dz)); if (!b) continue;
        for (let jj = 0; jj < b.length && n < 7; jj++) { // ~7 neighbours, like real starlings
          const j = b[jj]; if (j === i) continue;
          const ox = pos[j * 3] - x, oy = pos[j * 3 + 1] - y, oz = pos[j * 3 + 2] - z, d2 = ox * ox + oy * oy + oz * oz;
          if (d2 > R2) continue;
          n++; ax += vel[j * 3]; ay += vel[j * 3 + 1]; az += vel[j * 3 + 2]; mx += ox; my += oy; mz += oz;
          if (d2 < SEP * SEP * 4) { const s = 1 / Math.max(0.05, d2); sx -= ox * s; sy -= oy * s; sz -= oz * s; }
        }
      }
      nb[i] = n; nsum += n;
      let vx = vel[i * 3], vy = vel[i * 3 + 1], vz = vel[i * 3 + 2];
      if (n) {
        vx += ((ax / n - vx) * 1.6 * P.alignment + mx / n * 0.9 * P.cohesion + sx * 9 * P.separation) * dt;
        vy += ((ay / n - vy) * 1.6 * P.alignment + my / n * 0.9 * P.cohesion + sy * 9 * P.separation) * dt;
        vz += ((az / n - vz) * 1.6 * P.alignment + mz / n * 0.9 * P.cohesion + sz * 9 * P.separation) * dt;
      }
      // pull toward the roost centre (weak), stay above ground
      vx += (ROOST[0] - x) * 0.03 * dt; vy += (ROOST[1] - y) * 0.05 * dt; vz += (ROOST[2] - z) * 0.03 * dt;
      if (y < 15) vy += (15 - y) * 2 * dt;
      // escape the falcon: a wave of turning
      const fx = x - F.p.x, fy = y - F.p.y, fz = z - F.p.z, fd2 = fx * fx + fy * fy + fz * fz;
      if (P.falcon > 0.5 && fd2 < 900) { const s = 70 / (fd2 + 30); vx += fx * s; vy += fy * s; vz += fz * s; }
      let s = Math.hypot(vx, vy, vz); const target = 13 * P.speed;
      const ns = s + (target - s) * 0.6 * dt; vx *= ns / s; vy *= ns / s; vz *= ns / s; s = ns;
      vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      pos[i * 3] += vx * dt; pos[i * 3 + 1] += vy * dt; pos[i * 3 + 2] += vz * dt;
      sp += s; sd += (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2;
    }
    meanSpeed = sp / N; avgNb = nsum / N; spread = Math.sqrt(sd / N);
    // falcon: circle wide, then stoop through the flock centre
    F.t += dt; const C = new THREE.Vector3(cx, cy, cz);
    if (F.mode === 'circling') {
      const a = clock * 0.25; const goal = new THREE.Vector3(cx + Math.cos(a) * 160, cy + 60, cz + Math.sin(a) * 160);
      F.v.lerp(goal.sub(F.p).multiplyScalar(0.6), Math.min(1, dt * 1.5));
      if (P.falcon > 0.5 && F.t > 9) strike();
    } else {
      const want = C.clone().sub(F.p).setLength(48); F.v.lerp(want, Math.min(1, dt * 2.5));
      if (F.p.distanceTo(C) < 8 || F.t > 6) { F.mode = 'circling'; F.t = 0; }
    }
    if (P.falcon < 0.5) { F.mode = 'circling'; F.p.set(cx + 600, cy + 200, cz); }
    F.p.addScaledVector(F.v, dt);
  }
  function draw() {
    for (let i = 0; i < N; i++) {
      dir.set(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]).normalize();
      q.setFromUnitVectors(fwd, dir);
      const flap = 0.7 + 0.3 * Math.sin(clock * 22 + i);
      sc.set(flap, 1, 1);
      pv.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      m4.compose(pv, q, sc); birds.setMatrixAt(i, m4);
    }
    birds.instanceMatrix.needsUpdate = true;
    falcon.position.copy(F.p); if (F.v.lengthSq() > 0.01) falcon.quaternion.setFromUnitVectors(fwd, F.v.clone().normalize());
  }
  // settle the flock before showing it
  for (let k = 0; k < (mode === 'poster' ? 600 : 240); k++) { clock += 1 / 30; step(1 / 30); }
  
  draw();
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; },
    action(a) {
      if (a === 'strike') strike();
      if (a === 'scatter') for (let i = 0; i < N; i++) { vel[i * 3] += (Math.random() - 0.5) * 30; vel[i * 3 + 1] += (Math.random() - 0.5) * 20; vel[i * 3 + 2] += (Math.random() - 0.5) * 30; }
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      if (mode !== 'poster') { const h = Math.min(dt, 1 / 20); clock += h; step(h); draw(); }
      // camera follows the flock gently
      let cx = 0, cy = 0, cz = 0; for (let i = 0; i < N; i += 16) { cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2]; } const m = Math.ceil(N / 16);
      const tg = ctl.state.target; tg[0] += (cx / m - tg[0]) * 0.03; tg[1] += (cy / m - tg[1]) * 0.03; tg[2] += (cz / m - tg[2]) * 0.03;
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => [
      ['Starlings', N.toLocaleString('en-US')],
      ['Neighbours tracked (avg)', avgNb.toFixed(1)],
      ['Mean speed (scaled)', (meanSpeed * 0.8).toFixed(1) + ' m/s'],
      ['Flock spread', Math.round(spread) + ' m'],
      ['Falcon', P.falcon < 0.5 ? 'Away' : F.mode === 'stoop' ? 'Stooping!' : 'Circling'],
      ['Strikes', String(strikes)],
    ],
  };
}
