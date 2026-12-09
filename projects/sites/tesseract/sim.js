// Tesseract — regular 4D polytopes rotating in six planes, projected 4D → 3D → screen.
import * as THREE from 'three';
import { orbit, renderer, stars, glowTexture } from '../kit/orbit.js';

function shapes() {
  const list = [];
  // Tesseract: vertices (±1,±1,±1,±1), edges differ in one coord
  const tv = []; for (let i = 0; i < 16; i++) tv.push([0, 1, 2, 3].map((b) => (i >> b & 1 ? 1 : -1)));
  const te = []; for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) { const j = i ^ (1 << b); if (i < j) te.push([i, j]); }
  list.push({ name: 'Tesseract', cells: '8 cubes', faces: 24, v: tv, e: te });
  // 16-cell: (±1,0,0,0) permutations; edges between non-opposite vertices
  const cv = []; for (let a = 0; a < 4; a++) for (const s of [1, -1]) { const p = [0, 0, 0, 0]; p[a] = s * 1.6; cv.push(p); }
  const ce = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (Math.floor(i / 2) !== Math.floor(j / 2)) ce.push([i, j]);
  list.push({ name: '16-cell', cells: '16 tetrahedra', faces: 32, v: cv, e: ce });
  // 24-cell: permutations of (±1,±1,0,0); edge length √2
  const fv = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) for (const s of [1, -1]) for (const t of [1, -1]) { const p = [0, 0, 0, 0]; p[a] = s; p[b] = t; fv.push(p.map((x) => x * 1.15)); }
  const fe = []; const d2 = (p, q) => p.reduce((s, x, k) => s + (x - q[k]) ** 2, 0);
  for (let i = 0; i < fv.length; i++) for (let j = i + 1; j < fv.length; j++) if (Math.abs(d2(fv[i], fv[j]) - 2 * 1.15 * 1.15) < 1e-6) fe.push([i, j]);
  list.push({ name: '24-cell', cells: '24 octahedra', faces: 96, v: fv, e: fe });
  // 5-cell (pentachoron)
  const s5 = Math.sqrt(5);
  const pv = [[1, 1, 1, -1 / s5], [1, -1, -1, -1 / s5], [-1, 1, -1, -1 / s5], [-1, -1, 1, -1 / s5], [0, 0, 0, s5 - 1 / s5]].map((p) => p.map((x) => x * 1.1));
  const pe = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) pe.push([i, j]);
  list.push({ name: '5-cell', cells: '5 tetrahedra', faces: 10, v: pv, e: pe });
  // Duoprism 6-6: product of two hexagons
  const dv = []; const n = 6;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) dv.push([Math.cos(2 * Math.PI * i / n) * 1.4, Math.sin(2 * Math.PI * i / n) * 1.4, Math.cos(2 * Math.PI * j / n) * 1.4, Math.sin(2 * Math.PI * j / n) * 1.4]);
  const de = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { de.push([i * n + j, ((i + 1) % n) * n + j]); de.push([i * n + j, i * n + (j + 1) % n]); }
  list.push({ name: '6-6 duoprism', cells: '12 hexagonal prisms', faces: 48, v: dv, e: de });
  return list;
}

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x05030f });
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05030f, 0.03);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  const ctl = orbit(cam, { radius: mode === 'embed' ? 12 : mode === 'poster' ? 7.2 : 10.5, phi: 1.25, auto: 0.12 });
  scene.add(stars(THREE, 1800, 70, 0xb9a8ff, 0.15));
  const P = { ...params };
  R.autoClear = false;
  const fadeScene = new THREE.Scene(), fadeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  fadeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x05030f, transparent: true, opacity: 0.22, depthWrite: false })));
  let first = true;
  const all = shapes();
  let idx = Math.round(P.shape) % all.length;
  const angles = { xw: 0, yw: 0, zw: 0, xy: 0 };

  const group = new THREE.Group(); scene.add(group);
  let lines, pts, posL, colL, posP, colP, shape;
  const glow = glowTexture(THREE);
  function build() {
    group.clear();
    shape = all[idx];
    posL = new Float32Array(shape.e.length * 6); colL = new Float32Array(shape.e.length * 6);
    const gl = new THREE.BufferGeometry();
    gl.setAttribute('position', new THREE.BufferAttribute(posL, 3)); gl.setAttribute('color', new THREE.BufferAttribute(colL, 3));
    lines = new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    posP = new Float32Array(shape.v.length * 3); colP = new Float32Array(shape.v.length * 3);
    const gp = new THREE.BufferGeometry();
    gp.setAttribute('position', new THREE.BufferAttribute(posP, 3)); gp.setAttribute('color', new THREE.BufferAttribute(colP, 3));
    pts = new THREE.Points(gp, new THREE.PointsMaterial({ size: 0.8, map: glow, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    group.add(lines, pts);
  }
  build();
  // translucent "shadow" of the 3D hyperplane
  const plane = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.63, 128), new THREE.MeshBasicMaterial({ color: 0x8f7bff, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
  plane.rotation.x = Math.PI / 2; plane.position.y = -3.6; scene.add(plane);

  const cA = new THREE.Color(), cB = new THREE.Color(0x29e7ff), cC = new THREE.Color(0xff4fd8);
  let wMin = 0, wMax = 0;
  function project(v, out, oi, col) {
    let [x, y, z, w] = v;
    // rotations: XW, YW, ZW, XY
    let c = Math.cos(angles.xw), s = Math.sin(angles.xw); [x, w] = [c * x - s * w, s * x + c * w];
    c = Math.cos(angles.yw); s = Math.sin(angles.yw); [y, w] = [c * y - s * w, s * y + c * w];
    c = Math.cos(angles.zw); s = Math.sin(angles.zw); [z, w] = [c * z - s * w, s * z + c * w];
    c = Math.cos(angles.xy); s = Math.sin(angles.xy); [x, y] = [c * x - s * y, s * x + c * y];
    const d = P.distance; const k = d / (d - w);
    out[oi] = x * k * 0.9; out[oi + 1] = y * k * 0.9; out[oi + 2] = z * k * 0.9;
    const tcol = Math.min(1, Math.max(0, (w + 1.8) / 3.6));
    cA.copy(cB).lerp(cC, tcol); col[oi] = cA.r; col[oi + 1] = cA.g; col[oi + 2] = cA.b;
    wMin = Math.min(wMin, w); wMax = Math.max(wMax, w);
  }
  const tmp = []; const tcol = [];
  let tourClock = 0;
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'shape') { idx = Math.round(v) % all.length; build(); } },
    action(a) {
      if (a === 'next') { idx = (idx + 1) % all.length; P.shape = idx; build(); }
      if (a === 'reset') { angles.xw = angles.yw = angles.zw = angles.xy = 0; }
      if (a === 'inside') { ctl.state.radius = 3.2; }
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k),
    wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      tourClock += dt;
      const sp = P.speed;
      angles.xw += dt * sp * 0.6; angles.yw += dt * sp * 0.37 * P.twist; angles.zw += dt * sp * 0.23 * P.twist; angles.xy += dt * 0.05;
      wMin = 9; wMax = -9;
      for (let i = 0; i < shape.v.length; i++) project(shape.v[i], posP, i * 3, colP);
      for (let i = 0; i < shape.e.length; i++) {
        const [a, b] = shape.e[i];
        for (let k = 0; k < 3; k++) { posL[i * 6 + k] = posP[a * 3 + k]; posL[i * 6 + 3 + k] = posP[b * 3 + k]; colL[i * 6 + k] = colP[a * 3 + k]; colL[i * 6 + 3 + k] = colP[b * 3 + k]; }
      }
      lines.geometry.attributes.position.needsUpdate = true; lines.geometry.attributes.color.needsUpdate = true;
      pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true;
      lines.geometry.computeBoundingSphere();
      plane.rotation.z = t * 0.1;
      ctl.update(dt);
      if (first || mode === 'poster') { R.clear(); first = false; } else R.render(fadeScene, fadeCam);
      R.clearDepth();
      R.render(scene, cam);
    },
    readouts: () => [
      ['Shape', shape.name], ['Cells', shape.cells],
      ['Vertices', shape.v.length], ['Edges', shape.e.length],
      ['XW angle', ((angles.xw * 180 / Math.PI) % 360).toFixed(0) + '°'], ['W depth', `${wMin.toFixed(2)} → ${wMax.toFixed(2)}`],
    ],
  };
}
