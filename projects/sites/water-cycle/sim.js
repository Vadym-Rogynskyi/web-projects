// Water Cycle — thousands of water parcels evaporate from the sea, rise and cool into clouds, drift
// inland on the wind, rain or snow onto the mountains and run back to the sea down a river.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { temp: 15, wind: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x8fc7ea, sky: [[0, '#4a90d0'], [0.5, '#d4ebfa'], [1, '#2a4a5a']], fog: [0xd4ebfa, 140, 340], cam: { radius: 140, posterRadius: 115, phi: 1.2, theta: 0.15, target: [10, 18, 0], auto: 0.012 }, hemi: [0xffffff, 0x3a4a2a, 1.0], sun: [0xfff4dc, 1.8, -60, 100, 40] });
  const { scene } = st;
  const ground = (x, z) => x < -20 ? -6 : Math.max(-6, (x + 20) * 0.08 + (x > 30 ? Math.pow((x - 30) / 30, 2) * 26 * (1 + 0.3 * Math.sin(z * 0.15)) : 0) + Math.sin(x * 0.2 + z * 0.13) * 0.8);
  const tg = new THREE.PlaneGeometry(200, 120, 160, 96); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position.array, c = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const h = ground(p[i], p[i + 2]); p[i + 1] = h; const col = new THREE.Color(); if (h > 22) col.setHSL(0.6, 0.1, 0.95); else if (h > 12) col.setHSL(0.08, 0.15, 0.4); else if (h > -5) col.setHSL(0.26, 0.4, 0.32); else col.setHSL(0.12, 0.4, 0.6); c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; } tg.setAttribute('color', new THREE.BufferAttribute(c, 3)); tg.computeVertexNormals(); }
  scene.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })));
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshPhysicalMaterial({ color: 0x1f6fa8, roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.92 })); sea.rotation.x = -Math.PI / 2; sea.position.set(-60, -0.5, 0); scene.add(sea);
  const riverPts = []; for (let x = 75; x >= -22; x -= 1) riverPts.push(new THREE.Vector3(x, 0, Math.sin(x * 0.09) * 10 + (x > 40 ? (x - 40) * 0.2 : 0)));
  riverPts.forEach((p) => (p.y = ground(p.x, p.z) + 0.3));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPts), 300, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0x3f9fdf, roughness: 0.2 })));
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,250,220,1)', 'rgba(255,220,140,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sunS.scale.setScalar(40); sunS.position.set(-150, 140, -150); scene.add(sunS);
  // parcels: 0 sea, 1 vapour rising, 2 cloud, 3 falling, 4 on land/snowpack, 5 river
  const N = 3600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), state = new Uint8Array(N), t = new Float32Array(N), ri = new Float32Array(N), snow = new Uint8Array(N);
  for (let i = 0; i < N; i++) { state[i] = 0; pos[i * 3] = -100 + Math.random() * 78; pos[i * 3 + 1] = -0.4; pos[i * 3 + 2] = (Math.random() - 0.5) * 110; t[i] = Math.random() * 20; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  const cloudTex = glowTexture(THREE, 'rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'); const puffs = [];
  for (let k = 0; k < 40; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0 })); s.scale.setScalar(26); scene.add(s); puffs.push(s); }
  const COLS = [[0.2, 0.45, 0.75], [0.75, 0.85, 1], [1, 1, 1], [0.45, 0.7, 1], [0.95, 0.95, 1], [0.25, 0.6, 1]];
  let flux = { evap: 0, rain: 0, runoff: 0 }, clock = 0;
  function update(dt) {
    clock += dt; const evapRate = 0.012 * Math.pow(1.07, P.temp - 15), wind = 6 * P.wind; // warmer air: faster evaporation (~7% more vapour per °C)
    let ev = 0, ra = 0, ru = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 3; let x = pos[o], y = pos[o + 1], z = pos[o + 2];
      switch (state[i]) {
        case 0: x += Math.sin(clock + i) * 0.02; if (Math.random() < evapRate * dt * 10) { state[i] = 1; ev++; } break;
        case 1: y += dt * 7; x += wind * dt * 0.4; if (y > 34 + Math.sin(i) * 4) { state[i] = 2; t[i] = 0; } break;
        case 2: x += wind * dt; y += Math.sin(clock * 2 + i) * 0.03; t[i] += dt; { const lift = Math.max(0, ground(x, z) - 6); if ((lift > 4 && Math.random() < dt * 0.9) || Math.random() < dt * 0.04) { state[i] = 3; snow[i] = ground(x, z) > 18 && P.temp < 22 ? 1 : 0; ra++; } } if (x > 98) x = -60; break;
        case 3: y -= dt * (snow[i] ? 8 : 26); x += wind * dt * 0.2; { const gh = ground(x, z); if (y <= gh + 0.3) { if (gh < -1) { state[i] = 0; y = -0.4; } else { state[i] = 4; y = gh + 0.3; t[i] = 0; } } } break;
        case 4: t[i] += dt; if (t[i] > (snow[i] ? 6 + (22 - P.temp) * 0.4 : 1.5)) { state[i] = 5; ri[i] = Math.max(0, Math.min(riverPts.length - 1, Math.round(75 - x))); } break;
        case 5: { ri[i] += dt * 18; const k = Math.min(riverPts.length - 1, Math.floor(ri[i])), p = riverPts[k]; x += (p.x - x) * 0.3; y = p.y + 0.6; z += (p.z - z) * 0.3; if (k >= riverPts.length - 1) { state[i] = 0; x = -22 - Math.random() * 60; y = -0.4; ru++; } } break;
      }
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; const c = COLS[state[i] === 4 && !snow[i] ? 5 : state[i]]; col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
    }
    flux.evap = flux.evap * 0.98 + ev * 0.02 / dt; flux.rain = flux.rain * 0.98 + ra * 0.02 / dt; flux.runoff = flux.runoff * 0.98 + ru * 0.02 / dt;
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    // cloud puffs follow clusters of cloud parcels
    let k = 0; for (let i = 0; i < N && k < puffs.length; i += 41) if (state[i] === 2) { puffs[k].position.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); puffs[k].material.opacity = 0.55; k++; } for (; k < puffs.length; k++) puffs[k].material.opacity *= 0.95;
  }
  for (let k = 0; k < (mode === 'poster' ? 900 : 500); k++) update(1 / 30);
  const count = (s) => { let n = 0; for (let i = 0; i < N; i++) if (state[i] === s) n++; return n; };
  return sim({
    st, P,
    action(a) { if (a === 'warm') P.temp = 25; if (a === 'cool') P.temp = 5; },
    step(dt) { if (mode !== 'poster') update(dt * P.speed); },
    readouts: () => [
      ['Air temperature', fmt(P.temp, 0) + ' °C'],
      ['Parcels in the sea', fmt(count(0) / N * 100, 0) + '%'],
      ['In the air (vapour + cloud)', fmt((count(1) + count(2)) / N * 100, 0) + '%'],
      ['On land and in the river', fmt((count(4) + count(5)) / N * 100, 0) + '%'],
      ['Evaporating now', fmt(flux.evap, 0) + ' parcels/s'],
      ['Raining now', fmt(flux.rain, 0) + ' parcels/s'],
    ],
  });
}
