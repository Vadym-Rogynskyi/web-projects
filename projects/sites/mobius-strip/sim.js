// Möbius Strip — give a band a half-twist and it has only one side and one edge. An ant walking along the middle
// returns upside down after one lap and needs two laps to get home. Odd half-twists: one side; even: two sides.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { twists: 1, width: 1, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0812, cam: { radius: 16, posterRadius: 12, phi: 1.0, theta: 0.5, auto: 0.04 }, hemi: [0xffffff, 0x302040, 1], sun: [0xffffff, 1.2, 6, 10, 8] });
  const { scene } = st; const R = 4;
  let strip, edge; const ant = new THREE.Group(); scene.add(ant); ant.scale.setScalar(2.2);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.4, 4, 8), new THREE.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0x601008 })); body.rotation.z = Math.PI / 2; body.position.y = 0.15; ant.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), body.material); head.position.set(0.35, 0.15, 0); ant.add(head);
  const pt = (u, v) => { const n = Math.round(P.twists), a = n * u / 2, W = P.width; return new THREE.Vector3((R + v * W * Math.cos(a)) * Math.cos(u), v * W * Math.sin(a), (R + v * W * Math.cos(a)) * Math.sin(u)); };
  function build() {
    if (strip) { scene.remove(strip, edge); strip.geometry.dispose(); }
    const NU = 240, NV = 12, pos = [], col = [], idx = [];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = i / NU * Math.PI * 2, v = j / NV * 2 - 1, p = pt(u, v); pos.push(p.x, p.y, p.z); const cA = new THREE.Color().setHSL(i / NU, 0.7, 0.55); col.push(cA.r, cA.g, cA.b); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    strip = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4 })); scene.add(strip);
    const ep = []; const laps = Math.round(P.twists) % 2 ? 2 : 1; for (let i = 0; i <= 400 * laps; i++) { const u = i / 400 * Math.PI * 2; ep.push(pt(u, 1.02)); }
    edge = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ep), new THREE.LineBasicMaterial({ color: 0xffffff })); scene.add(edge);
  }
  build(); let s = mode === 'poster' ? 1.2 : 0;
  function place() { const u = s % (Math.PI * 4), p = pt(u, 0), du = 0.01, f = pt(u + du, 0).sub(p).normalize(), side = pt(u, 0.1).sub(p).normalize(), up = new THREE.Vector3().crossVectors(side, f).normalize(); const m = new THREE.Matrix4().makeBasis(f, up, side); ant.quaternion.setFromRotationMatrix(m); ant.position.copy(p).addScaledVector(up, 0.02); }
  place();
  return sim({ st, P, set(k) { if (k !== 'speed') build(); },
    action(a) { if (a === 'mobius') { P.twists = 1; build(); } if (a === 'band') { P.twists = 0; build(); } if (a === 'three') { P.twists = 3; build(); } },
    step(dt) { if (mode === 'poster') return; s += dt * 0.5 * P.speed; place(); },
    readouts: () => { const n = Math.round(P.twists), odd = n % 2 === 1; const lap = s / (Math.PI * 2); return [['Half-twists', String(n)], ['Sides', odd ? '1' : '2'], ['Edges', odd ? '1' : '2'], ['Ant has walked', fmt(lap, 2) + ' laps'], ['Ant is', odd ? (Math.floor(lap) % 2 ? 'upside down (other "side")' : 'on the starting side') : 'always on the same side']]; } });
}
