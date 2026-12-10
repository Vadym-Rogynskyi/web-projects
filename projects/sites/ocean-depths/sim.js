// Ocean Depths — ride a submersible from the surface to the bottom of the Challenger Deep, about 10,935 m down.
// Sunlight fades within 200 m, pressure climbs by about one atmosphere every 10 m (over 1,000 atm at the bottom),
// and the water settles near 1–4 °C. Markers show the Titanic, a sperm whale's dive and Everest upside down.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label, text } from '../kit/chart.js';
const Z = [['Sunlight zone', 0, 200, '#3aa8e0'], ['Twilight zone', 200, 1000, '#1a5a9a'], ['Midnight zone', 1000, 4000, '#0c2a5a'], ['Abyssal zone', 4000, 6000, '#06163a'], ['Hadal zone', 6000, 11000, '#030a20']];
const MARK = [[60, 'Scuba recreational limit (~40 m)', 40], [332, 'Deepest scuba dive (332 m)', 332], [2250, 'Sperm whale dive (~2,250 m)', 2250], [3800, 'Titanic wreck (3,800 m)', 3800], [3688, 'Average ocean depth (3,688 m)', 3688], [8336, 'Deepest fish filmed (8,336 m)', 8336], [8849, 'Everest, upside down (8,849 m)', 8849], [10935, 'Challenger Deep (~10,935 m)', 10935]];
export async function create(canvas, { params, mode }) {
  const P = { target: 3800, speed: 1, ...params };
  const S = 1 / 250; // 1 unit = 250 m
  const st = stage(canvas, mode, { clear: 0x020510, cam: { radius: 26, posterRadius: 30, phi: 1.5, theta: 0.5, target: [0, -15, 0], auto: 0, min: 6, max: 80 }, hemi: [0xbfdfff, 0x02040a, 1.2], sun: [0xffffff, 1.3, 5, 30, 10] });
  const { scene } = st; const W = 8;
  Z.forEach(([n, a, b, c]) => { const h = (b - a) * S; const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, W), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false })); m.position.y = -(a * S + h / 2); scene.add(m);
    const t = text(n, { size: 0.9, color: '#cfe8ff', align: 'left' }); t.position.set(W / 2 + 0.6, -(a * S) - Math.min(h, 2.2) / 2 - 0.2, W / 2); scene.add(t); });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.6, W * 1.6, 40, 40), new THREE.MeshStandardMaterial({ color: 0x7ad0ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); surf.rotation.x = -Math.PI / 2; scene.add(surf);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W * 1.4, 0.6, W * 1.4), new THREE.MeshStandardMaterial({ color: 0x2a2620 })); floor.position.y = -10935 * S - 0.3; scene.add(floor);
  MARK.forEach(([d, s]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd27a })); l.position.set(0, -d * S, W / 2 + 0.05); scene.add(l); const t = text(s, { size: 0.6, color: '#ffd27a', align: 'right' }); t.position.set(-W / 2 - 0.4, -d * S, W / 2); scene.add(t); });
  const ev = new THREE.Mesh(new THREE.ConeGeometry(2.2, 8849 * S, 6).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a7a6a, transparent: true, opacity: 0.35, flatShading: true })); ev.position.set(-W * 0.2, -8849 * S / 2, -W * 0.15); scene.add(ev);
  const sub = new THREE.Group(); const hull = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14).scale(1.6, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.3, metalness: 0.3 })); sub.add(hull); const lamp = new THREE.PointLight(0xfff0c0, 30, 12); lamp.position.set(1.2, -0.2, 0); sub.add(lamp); const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4, 20, 1, true).rotateZ(Math.PI / 2).translate(2.8, -0.3, 0), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); sub.add(beam); scene.add(sub);
  const NS = 300, snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: 0xe8f0ff }), NS); snow.frustumCulled = false; scene.add(snow); const sp = []; for (let i = 0; i < NS; i++) sp.push(new THREE.Vector3((Math.random() - 0.5) * W, -Math.random() * 44, (Math.random() - 0.5) * W));
  let depth = mode === 'poster' ? 3800 : 0, t = 0;
  const light = (d) => 100 * Math.exp(-d / 30), temp = (d) => d < 100 ? 20 : d < 1000 ? 20 - 16 * Math.log10(d / 100) : Math.max(1.5, 4 - (d - 1000) / 3000);
  const m4 = new THREE.Matrix4();
  return sim({ st, P,
    step(dt) { t += dt; const g = P.target; const v = 120 * P.speed * (mode === 'poster' ? 0 : 1); depth += Math.sign(g - depth) * Math.min(Math.abs(g - depth), dt * v * (1 + depth / 2000)); sub.position.set(0, -depth * S, 0); sub.rotation.z = Math.sin(t) * 0.05;
      const pos = surf.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 0.8 + t * 1.5) * 0.12 + Math.cos(pos.getY(i) * 0.7 + t) * 0.1); pos.needsUpdate = true;
      sp.forEach((p, i) => { p.y -= dt * 0.15; if (p.y < -44) p.y = 0; m4.makeTranslation(p.x, p.y, p.z); snow.setMatrixAt(i, m4); }); snow.instanceMatrix.needsUpdate = true;
      const ty = -depth * S; st.ctl.state.target[1] += (ty - st.ctl.state.target[1]) * Math.min(1, dt * 1.5); const k = Math.min(1, Math.max(0, depth / 1000)); st.scene.background = null; },
    action(a) { const m = { surface: 0, titanic: 3800, whale: 2250, deep: 10935, twilight: 600 }[a]; if (m !== undefined) P.target = m; },
    readouts: () => [['Depth', fmt(depth, 0) + ' m'], ['Pressure', fmt(1 + depth / 10.06, 0) + ' atm'], ['Sunlight left', depth < 1000 ? (light(depth) < 0.01 ? '< 0.01%' : fmt(light(depth), light(depth) < 1 ? 3 : 1) + '%') : 'none'], ['Water temperature (typical)', '≈ ' + fmt(temp(depth), 1) + ' °C'], ['Zone', (Z.find((z) => depth >= z[1] && depth <= z[2]) || Z[4])[0]]] });
}
