// Old Faithful — a geyser cycle: refill → heat → preplay → eruption → steam, with the NPS-style
// prediction rule (longer eruptions are followed by longer intervals) and real boiling-point physics.
import * as THREE from 'three';
import { orbit, renderer, glowTexture } from '../kit/orbit.js';

const P_SURF = 77.0; // kPa at ~2,240 m elevation
export function boilC(depthM) { const P = P_SURF + 1000 * 9.81 * depthM / 1000; return 1 / (1 / 373.15 - (8.314 * Math.log(P / 101.325)) / 40650) - 273.15; }

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x9ec3e6 });
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x7fb0de); scene.fog = new THREE.Fog(0x9ec3e6, 120, 260); R.setClearColor(0x7fb0de);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 78 : 86, phi: 1.42, theta: 0.32, target: [0, 6, 0], auto: 0.03, max: 140 });
  const P = { ...params };
  scene.add(new THREE.HemisphereLight(0xe8f3ff, 0x6b6250, 1.2));
  const sun = new THREE.DirectionalLight(0xfff2d6, 2.4); sun.position.set(40, 60, 30); scene.add(sun);
  // landscape: sinter mound + forest
  // the land is a diorama block cut through the geyser's conduit (front face at z ≈ 0)
  const rockMat = [new THREE.MeshStandardMaterial({ color: 0x6d5a48, roughness: 1 }), new THREE.MeshStandardMaterial({ color: 0x8b8a6a, roughness: 1 })];
  const block = new THREE.Mesh(new THREE.BoxGeometry(150, 26, 90), [rockMat[0], rockMat[0], rockMat[1], rockMat[0], rockMat[0], rockMat[0]]); block.position.set(0, -13, -45 + 0.2); scene.add(block);
  for (let k = 0; k < 7; k++) { const band = new THREE.Mesh(new THREE.PlaneGeometry(150, 0.5), new THREE.MeshStandardMaterial({ color: k % 2 ? 0x5b4a3a : 0x7a6550, roughness: 1 })); band.position.set(0, -2.5 - k * 3.3, 0.22); scene.add(band); }
  const mound = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 16, Math.PI / 2, Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe6e0cf, roughness: 0.9, side: THREE.DoubleSide })); mound.scale.y = 0.16; mound.position.z = 0.2; scene.add(mound);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x2f4a2c, roughness: 1 });
  for (let i = 0; i < 160; i++) { const a = Math.random() * 6.28, r = 45 + Math.random() * 70, h = 7 + Math.random() * 9; const t = new THREE.Mesh(new THREE.ConeGeometry(1.4 + Math.random(), h, 6), pineMat); t.position.set(Math.cos(a) * r, h / 2, -Math.abs(Math.sin(a) * r) - 4); scene.add(t); }
  // cutaway: a vertical slab of rock showing the plumbing (conduit to ~22 m, side chamber)

  const DEPTH = 22, SEG = 44;
  const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, DEPTH / SEG * 0.98, 0.4), new THREE.MeshBasicMaterial(), SEG + 10); cells.position.z = 0.45; scene.add(cells);
  const chamberCells = []; // side chamber cells (part of the same instanced mesh)
  for (let k = 0; k < 10; k++) chamberCells.push([1.6 + (k % 5) * 1.5, -11 - Math.floor(k / 5) * 1.5]);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  // plume particles
  const glow = glowTexture(THREE);
  const NP = 2600, pp = new Float32Array(NP * 3), pv = new Float32Array(NP * 3), pl = new Float32Array(NP);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const water = new THREE.Points(pg, new THREE.PointsMaterial({ map: glow, color: 0xf8fbff, size: 3.4, transparent: true, depthWrite: false, opacity: 0.95, fog: false }));
  water.frustumCulled = false; scene.add(water);
  const NS = 260, steam = []; const steamMat = new THREE.SpriteMaterial({ map: glow, color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false, fog: false });
  for (let i = 0; i < NS; i++) { const s = new THREE.Sprite(steamMat.clone()); s.userData = { life: 0 }; scene.add(s); steam.push(s); }
  let head = 0, sHead = 0;
  // cycle state (simulated minutes)
  const rnd = (a, b) => a + Math.random() * (b - a);
  const drawDuration = () => (Math.random() < 0.25 ? rnd(1.5, 2.5) : rnd(3.5, 5.0));
  const intervalAfter = (d) => (d < 2.5 ? 65 : 92) + rnd(-8, 8);
  let lastDur = drawDuration(), t = 0, nextAt = intervalAfter(lastDur), erupting = false, eruptT = 0, dur = 0, height = 0, eruptions = 0, history = [];
  if (mode === 'poster') { t = nextAt; }
  let warm = mode === 'poster' ? 220 : 0;
  const heat = () => Math.min(1, Math.pow(Math.max(0, t / nextAt), 1.6));
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; },
    action(a) { if (a === 'erupt' && !erupting) t = nextAt; },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(time, dt) {
      const minutes = dt * P.speed; // 1 s ≈ P.speed simulated minutes
      if (!erupting) {
        t += minutes;
        if (t >= nextAt) { erupting = true; eruptT = 0; dur = drawDuration(); height = rnd(32, 56) * (dur > 2.5 ? 1 : 0.85); eruptions++; }
      } else {
        eruptT += minutes * (mode === 'poster' ? 0 : 1);
        if (mode === 'poster') eruptT = 0.6;
        if (eruptT >= dur) { erupting = false; history.push({ dur, wait: t }); lastDur = dur; t = 0; nextAt = intervalAfter(dur); }
      }
      // water column temperatures (relative to the local boiling point)
      const h = heat();
      for (let i = 0; i < SEG; i++) {
        const depth = (i + 0.5) * DEPTH / SEG; const boil = boilC(depth);
        const level = erupting ? Math.max(0, 1 - eruptT / Math.max(0.5, dur * 0.6)) : Math.min(1, 0.25 + t / (nextAt * 0.35));
        const filled = depth > DEPTH * (1 - level);
        const temp = filled ? boil - (1 - h) * (18 + depth * 0.6) : 0;
        col.setHSL(filled ? 0.62 - 0.62 * Math.max(0, Math.min(1, (temp - 60) / (boil - 60))) : 0, filled ? 0.85 : 0, filled ? 0.5 : 0.08);
        cells.setColorAt(i, col); m4.makeTranslation(Math.sin(i * 1.3) * 0.15, -depth, 0); cells.setMatrixAt(i, m4);
      }
      chamberCells.forEach(([cx, cy], k) => { col.setHSL(0.62 - 0.6 * h, 0.8, erupting ? 0.2 : 0.5); cells.setColorAt(SEG + k, col); m4.makeTranslation(cx, cy, 0); cells.setMatrixAt(SEG + k, m4); });
      cells.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
      // emit plume / preplay splashes
      const preplay = !erupting && h > 0.85;
      let emit = erupting ? (eruptT < dur * 0.75 ? 70 : 20) : preplay && Math.random() < 0.08 ? 25 : 0;
      const G = 9.81, topH = erupting ? height * (eruptT < dur * 0.75 ? 1 : 0.35) : 3;
      const vMax = Math.sqrt(2 * G * topH);
      for (let e = 0; e < emit; e++) { const k = head++ % NP; pp.set([rnd(-0.6, 0.6), 0.5, rnd(-0.6, 0.6)], k * 3); pv.set([rnd(-1, 1) * 1.2, vMax * rnd(0.8, 1.02), rnd(-1, 1) * 1.2], k * 3); pl[k] = 1; }
      const sub = dt * 1.6; // run the plume a little faster than real seconds for drama
      for (let k = 0; k < NP; k++) {
        if (pl[k] <= 0) { pp[k * 3 + 1] = -999; continue; }
        pv[k * 3 + 1] -= G * sub; pv[k * 3] += P.wind * sub * 1.5;
        pp[k * 3] += pv[k * 3] * sub; pp[k * 3 + 1] += pv[k * 3 + 1] * sub; pp[k * 3 + 2] += pv[k * 3 + 2] * sub;
        if (pp[k * 3 + 1] < 0.4 && pv[k * 3 + 1] < 0) pl[k] = 0;
        if (erupting && pv[k * 3 + 1] < 0 && Math.random() < dt * 1.5) { const st = steam[sHead++ % NS]; st.position.set(pp[k * 3], pp[k * 3 + 1], pp[k * 3 + 2]); st.userData.life = 1; st.scale.setScalar(6); }
      }
      pg.attributes.position.needsUpdate = true;
      for (const s of steam) { if (s.userData.life <= 0) { s.material.opacity = 0; continue; } s.userData.life -= dt * 0.12; s.position.y += dt * 3; s.position.x += P.wind * dt * 2.5; s.scale.multiplyScalar(1 + dt * 0.35); s.material.opacity = Math.max(0, s.userData.life) * 0.35; }
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => {
      const avg = history.length ? history.reduce((a, b) => a + b.wait, 0) / history.length : 0;
      return [
        ['Status', erupting ? 'Erupting!' : heat() > 0.85 ? 'Preplay splashes' : heat() > 0.4 ? 'Heating' : 'Refilling'],
        ['Since last eruption', erupting ? '—' : Math.floor(t) + ' min'],
        ['Next predicted', erupting ? 'Now' : 'in ~' + Math.max(0, Math.round(nextAt - t)) + ' min (±10)'],
        ['Last duration', (erupting ? dur : lastDur).toFixed(1) + ' min → ' + ((erupting ? dur : lastDur) < 2.5 ? '~65' : '~92') + ' min wait'],
        ['Plume height', erupting ? Math.round(height) + ' m' : '—'],
        ['Boiling point at 20 m', boilC(20).toFixed(0) + ' °C (surface ' + boilC(0).toFixed(0) + ' °C)'],
        ['Eruptions', eruptions], ['Average interval', avg ? Math.round(avg) + ' min' : '—'],
      ];
    },
  };
}
