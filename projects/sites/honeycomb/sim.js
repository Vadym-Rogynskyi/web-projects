// Honeycomb — bees build round wax cells; warmed by the hive, the soft wax is pulled into hexagons.
// Hexagons divide a surface into equal cells with the least wall per cell, which Thomas Hales proved in 1999.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { hex: 0.85, honey: 0.6, build: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x1a0f05, cam: { radius: 26, posterRadius: 19, phi: 0.9, theta: 0.5, auto: 0.025 }, hemi: [0xffe2a8, 0x2a1606, 0.9], sun: [0xfff0c8, 2.0, 8, 20, 10], fog: [0x1a0f05, 26, 60] });
  const { scene } = st;
  const R = 1, ROWS = 14, COLS = 16, cells = [];
  const wax = new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.45, clearcoat: 0.3, side: THREE.DoubleSide, sheen: 0.5, sheenColor: new THREE.Color(0xffe08a) });
  const honeyMat = new THREE.MeshPhysicalMaterial({ color: 0xe08a12, roughness: 0.08, transmission: 0.5, transparent: true, opacity: 0.88, clearcoat: 1, emissive: 0x3a1800 });
  function cellShape(f, r) { // blend a circle into a hexagon: f = 0 circle, 1 hexagon
    const s = new THREE.Shape(), hole = new THREE.Path(), N = 48;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, seg = Math.floor((a + Math.PI / 6) / (Math.PI / 3)), mid = seg * Math.PI / 3, hexR = r / Math.cos(a - mid), cr = r * 1.02, rr = cr + (hexR - cr) * f; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; (i ? s.lineTo(x, y) : s.moveTo(x, y)); const wr = rr * 0.86; (i ? hole.lineTo(Math.cos(a) * wr, Math.sin(a) * wr) : hole.moveTo(Math.cos(a) * wr, Math.sin(a) * wr)); }
    s.holes.push(hole); return s;
  }
  const group = new THREE.Group(); group.rotation.x = -Math.PI / 2; scene.add(group);
  let built = 0, lastF = -1;
  function rebuild() {
    group.clear(); cells.length = 0; const f = P.hex, geo = new THREE.ExtrudeGeometry(cellShape(f, R), { depth: 2.2, bevelEnabled: false, curveSegments: 1 });
    const hgeo = new THREE.CylinderGeometry(R * 0.86, R * 0.86, 1, f > 0.6 ? 6 : 24).rotateX(Math.PI / 2).rotateZ(Math.PI / 6);
    let idx = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = (c - COLS / 2) * R * Math.sqrt(3) + (r % 2) * R * Math.sqrt(3) / 2, y = (r - ROWS / 2) * R * 1.5;
      if (Math.hypot(x, y * 1.1) > 12.5) continue;
      const m = new THREE.Mesh(geo, wax); m.position.set(x, y, 0); group.add(m);
      const h = new THREE.Mesh(hgeo, honeyMat); h.position.set(x, y, 0.1); group.add(h);
      cells.push({ m, h, d: Math.hypot(x, y), fill: Math.random(), i: idx++ });
    }
    lastF = f;
  }
  rebuild();
  const bees = []; const beeMat = new THREE.MeshStandardMaterial({ color: 0x2a1a08 }), stripe = new THREE.MeshStandardMaterial({ color: 0xf4b400 });
  for (let k = 0; k < 10; k++) { const b = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), stripe); body.scale.set(1.4, 0.9, 0.9); b.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), beeMat); head.position.x = 0.5; b.add(head); for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); w.position.set(-0.1, 0.3, 0.3 * s); w.rotation.x = Math.PI / 2; b.add(w); } scene.add(b); bees.push({ b, a: Math.random() * 6.28, r: 3 + Math.random() * 9, h: 2.6 + Math.random() * 1.5, sp: 0.3 + Math.random() * 0.5 }); }
  let clock = 0;
  function update(dt) {
    clock += dt; if (Math.abs(P.hex - lastF) > 0.02) rebuild();
    built = Math.min(cells.length, built + dt * 30 * P.build);
    cells.forEach((c) => { const on = c.i < built; c.m.visible = on; const target = on ? Math.min(1, P.honey * 1.2 - (c.d / 12) * 0.5 + c.fill * 0.3) : 0; const v = Math.max(0.001, target); c.h.scale.set(1, 1, v * 2); c.h.position.z = v + 0.05; c.h.visible = on && target > 0.02; });
    bees.forEach((B) => { B.a += dt * B.sp; B.b.position.set(Math.cos(B.a) * B.r, B.h + Math.sin(clock * 3 + B.r) * 0.3, Math.sin(B.a) * B.r); B.b.rotation.y = -B.a - Math.PI / 2; B.b.children.slice(2).forEach((w, i) => (w.rotation.z = Math.sin(clock * 60) * 0.6 * (i ? 1 : -1))); });
  }
  if (mode === 'poster') built = 9999; update(0.016);
  const per = (f) => { const circ = 2 * Math.sqrt(Math.PI), hex = Math.sqrt(2 * Math.sqrt(3)) * 2; return circ + (hex - circ) * f; }; // wall per unit-area cell (approx. blend)
  return sim({
    st, P,
    action(a) { if (a === 'round') P.hex = 0; if (a === 'hex') P.hex = 1; if (a === 'rebuild') built = 0; },
    step(dt) { update(dt); },
    readouts: () => [
      ['Cell shape', P.hex < 0.2 ? 'Round (fresh wax)' : P.hex > 0.8 ? 'Hexagonal' : 'Rounded hexagon'],
      ['Cells built', `${Math.floor(Math.min(built, cells.length))} of ${cells.length}`],
      ['Wall per cell, hexagon', '3.72 (units of √area)'],
      ['Square / triangle', '4.00 / 4.56: more wax'],
      ['Honey level', fmt(P.honey * 100, 0) + '%'],
    ],
  });
}
