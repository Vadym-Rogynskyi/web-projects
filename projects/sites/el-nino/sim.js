// El Niño — across the tropical Pacific, trade winds normally pile warm water in the west and pull cold water up off
// South America. In El Niño the winds weaken, warm water sloshes east and storms follow it; La Niña is the reverse.
// A schematic ocean: surface temperature and the thermocline (the boundary to cold deep water) respond to the winds.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { state: 0, speed: 1, ...params }; // −1 La Niña … +1 El Niño
  const st = stage(canvas, mode, { clear: 0x070a12, cam: { radius: 40, posterRadius: 32, phi: 1.12, theta: 0.35, target: [0, -2, 0], auto: 0.01 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xfff2dc, 1.3, 10, 30, 20] });
  const { scene } = st; const W = 40, D = 14, NX = 120, NZ = 30;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(W, D, NX, NZ).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1 })); scene.add(sea);
  const sc = new Float32Array(sea.geometry.attributes.position.count * 3); sea.geometry.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const thermo = new THREE.Mesh(new THREE.PlaneGeometry(W, D, NX, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a5aaa, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); scene.add(thermo);
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, 10, D)), new THREE.LineBasicMaterial({ color: 0x3a4a6a })); box.position.y = -5; scene.add(box);
  const land = (x, w, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3, D), new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); m.position.set(x, 0.5, 0); scene.add(m); };
  land(-W / 2 - 2, 4, 0x4a6a3a); land(W / 2 + 2, 4, 0x8a6a4a);
  const clouds = []; for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshStandardMaterial({ color: 0xdfe4ee, roughness: 1, transparent: true, opacity: 0.9 })); c.scale.y = 0.7; scene.add(c); clouds.push(c); }
  const arrows = []; for (let i = 0; i < 10; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); a.rotation.z = Math.PI / 2; scene.add(a); arrows.push(a); }
  let s = 0, t = 0; const c = new THREE.Color();
  const sst = (x) => { const u = (x + W / 2) / W; return 28.5 - (1 - s) * 4.5 * Math.pow(u, 2) + s * 1.5 * u; }; // west→east
  function update(dt) {
    t += dt; s += (P.state - s) * Math.min(1, dt * 0.8 * P.speed);
    const pa = sea.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), u = (x + W / 2) / W; pa.setY(i, 0.5 * (1 - s) * (0.5 - u) + 0.12 * Math.sin(x * 1.3 + t * 2 + z)); const T = sst(x); c.setHSL(0.66 - Math.max(0, Math.min(0.66, (T - 22) / 8 * 0.66)), 0.8, 0.5); sc[i * 3] = c.r; sc[i * 3 + 1] = c.g; sc[i * 3 + 2] = c.b; } pa.needsUpdate = true; sea.geometry.attributes.color.needsUpdate = true; sea.geometry.computeVertexNormals();
    const tp = thermo.geometry.attributes.position; for (let i = 0; i < tp.count; i++) { const u = (tp.getX(i) + W / 2) / W; tp.setY(i, -(2 + 6 * (1 - u) * (1 - s * 0.8) + 2 * u * Math.max(0, s))); } tp.needsUpdate = true;
    clouds.forEach((cl, i) => { const u = i / 14, peak = 0.15 + 0.6 * (s + 1) / 2; cl.position.set(-W / 2 + (peak + (u - 0.5) * 0.35) * W, 6 + Math.sin(i * 2.3) * 0.8, (Math.sin(i * 1.7)) * 4); cl.scale.setScalar(1 + 0.3 * Math.sin(i)); });
    arrows.forEach((a, i) => { const str = Math.max(0, 1 - s); a.visible = str > 0.15; a.position.set(W / 2 - ((t * 4 * str + i * 4) % W), 2.5, (i % 3 - 1) * 4); a.scale.setScalar(0.6 + str); });
  }
  if (mode === 'poster') { P.state = 1; s = 1; } update(0.016);
  return sim({ st, P, action(a) { if (a === 'nino') P.state = 1; if (a === 'nina') P.state = -1; if (a === 'neutral') P.state = 0; },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => [['State', s > 0.5 ? 'El Niño' : s < -0.5 ? 'La Niña' : 'Neutral'], ['Trade winds', fmt(Math.max(0, 1 - s) * 100, 0) + '% of normal'], ['East Pacific surface', fmt(sst(W / 2 - 1), 1) + ' °C (schematic)'], ['Warm pool / rain centre', s > 0.3 ? 'central–eastern Pacific' : 'western Pacific'], ['Niño 3.4 anomaly (illustrative)', (s >= 0 ? '+' : '') + fmt(s * 2, 1) + ' °C']] });
}
