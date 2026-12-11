// Logic Gates — a 4-bit ripple-carry adder built from 20 real gates (XOR, AND, OR). Change the two numbers and
// watch the signals propagate gate by gate; the carry ripples from the lowest bit to the highest, which is why
// adders are a speed limit in processors and why real chips use carry-lookahead tricks.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { a: 11, b: 6, delay: 0.35, ...params };
  const st = stage(canvas, mode, { clear: 0x050a08, cam: { radius: 40, posterRadius: 33, phi: 0.85, theta: 0.15, target: [0, 0, 1], auto: 0.006 }, hemi: [0xffffff, 0x10201a, 1.1], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st;
  const board = new THREE.Mesh(new THREE.BoxGeometry(34, 0.4, 22), new THREE.MeshStandardMaterial({ color: 0x0c3a22, roughness: 0.6 })); board.position.y = -0.25; scene.add(board);
  const G = [], W = [], ON = new THREE.Color(0x3aff9a), OFF = new THREE.Color(0x1c2a24);
  const mk = (kind, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 1.6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x222a28, emissive: 0x000000, roughness: 0.35, metalness: 0.4 })); m.position.set(x, 0, z); scene.add(m); const t = text(kind, { size: 0.55, color: '#cfe' }); t.position.set(x, 1.4, z); scene.add(t); const g = { kind, m, pos: new THREE.Vector3(x, 0.5, z), v: 0, d: 0 }; G.push(g); return g; };
  const wire = (from, to) => { const a = from.clone ? from : from.pos, b = to.pos; const pts = [a.clone().setY(0.08), new THREE.Vector3(a.x, 0.08, (a.z + b.z) / 2), new THREE.Vector3(b.x, 0.08, (a.z + b.z) / 2), b.clone().setY(0.08)]; const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.01), 30, 0.09, 6), new THREE.MeshBasicMaterial({ color: 0x1c2a24 })); scene.add(l); const w = { l, src: from }; W.push(w); return w; };
  const pins = []; const bits = [];
  for (let i = 0; i < 4; i++) { const x = (1.5 - i) * 8; const pa = { pos: new THREE.Vector3(x - 2, 0.5, -9), v: 0, d: 0, kind: 'A' + i }, pb = { pos: new THREE.Vector3(x + 2, 0.5, -9), v: 0, d: 0, kind: 'B' + i };
    [pa, pb].forEach((p, k) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0x223, emissive: 0 })); m.position.copy(p.pos); scene.add(m); p.m = m; const t = text((k ? 'B' : 'A') + i, { size: 0.55, color: '#9cf' }); t.position.set(p.pos.x, 1.4, p.pos.z); scene.add(t); });
    const x1 = mk('XOR', x - 2, -4), a1 = mk('AND', x + 2, -4), x2 = mk('XOR', x - 2, 1), a2 = mk('AND', x + 1.5, 1.5), o1 = mk('OR', x + 2.5, 5.5);
    const out = { pos: new THREE.Vector3(x - 2, 0.5, 9), v: 0, kind: 'S' + i }; const om = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), new THREE.MeshStandardMaterial({ color: 0x223, emissive: 0 })); om.position.copy(out.pos); scene.add(om); out.m = om; const t = text('S' + i, { size: 0.6, color: '#ffd27a' }); t.position.set(out.pos.x, 1.6, 9); scene.add(t);
    bits.push({ pa, pb, x1, a1, x2, a2, o1, out }); pins.push(pa, pb);
    wire(pa, x1); wire(pb, x1); wire(pa, a1); wire(pb, a1); wire(x1, x2); wire(x1, a2); wire(a1, o1); wire(a2, o1); wire(x2, out); }
  const cin = { pos: new THREE.Vector3(14, 0.5, 1), v: 0, d: 0, kind: 'Cin' };
  for (let i = 0; i < 4; i++) { const c = i === 0 ? cin : bits[i - 1].o1; wire(c, bits[i].x2); wire(c, bits[i].a2); }
  const cout = { pos: new THREE.Vector3(-15, 0.5, 5.5), v: 0, kind: 'Cout' }; const cm = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), new THREE.MeshStandardMaterial({ color: 0x223 })); cm.position.copy(cout.pos); scene.add(cm); cout.m = cm; wire(bits[3].o1, cout); const ct = text('Carry out', { size: 0.55, color: '#ffd27a' }); ct.position.set(-15, 1.7, 5.5); scene.add(ct);
  let t = 0, maxD = 0;
  function compute() { const A = Math.round(P.a), B = Math.round(P.b); let c = 0, cd = 0;
    bits.forEach((b, i) => { b.pa.v = (A >> i) & 1; b.pb.v = (B >> i) & 1; b.x1.v = b.pa.v ^ b.pb.v; b.x1.d = 1; b.a1.v = b.pa.v & b.pb.v; b.a1.d = 1; b.x2.v = b.x1.v ^ c; b.x2.d = Math.max(1, cd) + 1; b.a2.v = b.x1.v & c; b.a2.d = Math.max(1, cd) + 1; b.o1.v = b.a1.v | b.a2.v; b.o1.d = b.a2.d + 1; b.out.v = b.x2.v; b.out.d = b.x2.d; c = b.o1.v; cd = b.o1.d; });
    cout.v = c; cout.d = cd; maxD = cd; t = 0; }
  compute(); if (mode === 'poster') t = 99;
  const shown = (o) => t >= (o.d || 0) * P.delay;
  function paint() { G.forEach((g) => { const on = shown(g) && g.v; g.m.material.emissive.set(on ? 0x1f8a4a : 0x000000); g.m.material.color.set(shown(g) ? (g.v ? 0x3aff9a : 0x3a4a44) : 0x222a28); });
    pins.forEach((p) => p.m.material.emissive.set(p.v ? 0x2a6aff : 0x000000)); bits.forEach((b) => b.out.m.material.emissive.set(shown(b.out) && b.out.v ? 0xffb020 : 0)); cout.m.material.emissive.set(shown(cout) && cout.v ? 0xffb020 : 0);
    W.forEach((w) => { const s = w.src; const on = s.v && shown(s); w.l.material.color.copy(on ? ON : OFF); }); }
  return sim({ st, P, set(k) { if (k !== 'delay') compute(); },
    step(dt) { t += dt; paint(); },
    action(a) { if (a === 'max') { P.a = 15; P.b = 15; } if (a === 'ripple') { P.a = 15; P.b = 1; } if (a === 'zero') { P.a = 0; P.b = 0; } if (a === 'random') { P.a = Math.floor(Math.random() * 16); P.b = Math.floor(Math.random() * 16); } compute(); },
    readouts: () => { const A = Math.round(P.a), B = Math.round(P.b), S = A + B; const bin = (n, w) => n.toString(2).padStart(w, '0'); return [['A + B', A + ' + ' + B + ' = ' + S], ['In binary', bin(A, 4) + ' + ' + bin(B, 4) + ' = ' + bin(S, 5)], ['Gates', '20 (8 XOR, 8 AND, 4 OR)'], ['Gate delays to settle', String(maxD)], ['Status', t >= maxD * P.delay ? 'settled ✓' : 'signals propagating…']]; } });
}
