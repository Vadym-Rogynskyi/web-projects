// Carbon Cycle — carbon moves between air, plants, soils, oceans and rocks. Big natural flows roughly balance; burning
// fossil fuels adds a one-way flow. Land and ocean absorb about half of it; the rest stays in the air. Stocks and flows
// are rounded from the IPCC AR6 global carbon budget (GtC). The response to emissions is a simple sink model.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { emit: 10, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x070a10, cam: { radius: 40, posterRadius: 32, phi: 1.15, theta: 0.3, target: [0, 2, 0], auto: 0.02 }, hemi: [0xffffff, 0x202030, 0.9], sun: [0xffffff, 1.2, 10, 30, 20] });
  const { scene } = st;
  const RES = { air: [0, 12, 0, 875, 0xbfe0ff, 'Atmosphere'], plants: [-12, 2, 2, 450, 0x5fbf5f, 'Vegetation'], soil: [-12, -6, 2, 1700, 0x8a6a3a, 'Soils'], surf: [12, 2, 0, 900, 0x4a9ad8, 'Surface ocean'], deep: [12, -8, 0, 37100, 0x1a3a7a, 'Deep ocean'], fossil: [0, -10, 6, 930, 0x3a3a3a, 'Fossil reserves'] };
  const balls = {}; const label = (t) => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.font = '600 34px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(t, 256, 40); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); s.scale.set(8, 1.5, 1); s.userData.c = c; return s; };
  for (const [k, [x, y, z, v, col, name]] of Object.entries(RES)) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, transparent: true, opacity: 0.85 })); m.position.set(x, y, z); scene.add(m); const l = label(name); scene.add(l); balls[k] = { m, l, v, name }; }
  const FL = [['air', 'plants', 113, 0x7fff7f], ['plants', 'air', 56, 0xffffff], ['plants', 'soil', 57, 0xbf9a5f], ['soil', 'air', 54, 0xffffff], ['air', 'surf', 80, 0x7fbfff], ['surf', 'air', 78, 0xffffff], ['surf', 'deep', 11, 0x4a7aff], ['deep', 'surf', 9, 0x4a7aff], ['fossil', 'air', 0, 0xff5a3a]];
  const N = 1200, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3), pf = new Int16Array(N), pt = new Float32Array(N); pf.fill(-1);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const parts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.45, vertexColors: true, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); parts.frustumCulled = false; scene.add(parts);
  let air = 875, extraLand = 0, extraOcean = 0, years = 0, acc = new Float32Array(FL.length);
  const rad = (v) => 0.9 * Math.cbrt(v / 100);
  function paintLabels() { for (const b of Object.values(balls)) { const v = b === balls.air ? air : b === balls.plants ? 450 + extraLand * 0.4 : b === balls.soil ? 1700 + extraLand * 0.6 : b === balls.surf ? 900 + extraOcean * 0.3 : b === balls.deep ? 37100 + extraOcean * 0.7 : 930; const r = rad(v); b.m.scale.setScalar(r); b.l.position.copy(b.m.position).add(new THREE.Vector3(0, r + 1, 0)); const g = b.l.userData.c.getContext('2d'); g.clearRect(0, 0, 512, 96); g.font = '600 32px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(b.name, 256, 36); g.fillStyle = '#9fd8ff'; g.fillText(Math.round(v).toLocaleString('en-US') + ' GtC', 256, 80); b.l.material.map.needsUpdate = true; } }
  paintLabels();
  function update(dt) {
    const yr = dt * 2 * P.speed; years += yr; const excess = air - 590, sinkL = 0.0105 * excess, sinkO = 0.0095 * excess; // ~3 and ~2.6 GtC/yr at today's excess
    air += (P.emit - sinkL - sinkO) * yr; extraLand += sinkL * yr; extraOcean += sinkO * yr; FL[8][2] = P.emit;
    FL.forEach(([a, b, f, col], i) => { acc[i] += f * yr * 0.6; while (acc[i] >= 1) { acc[i]--; for (let j = 0; j < N; j++) if (pf[j] < 0) { pf[j] = i; pt[j] = 0; const c = new THREE.Color(col); pc[j * 3] = c.r; pc[j * 3 + 1] = c.g; pc[j * 3 + 2] = c.b; break; } } });
    for (let j = 0; j < N; j++) { const i = pf[j]; if (i < 0) { pp[j * 3 + 1] = -999; continue; } pt[j] += dt * 0.5; if (pt[j] >= 1) { pf[j] = -1; continue; } const A = balls[FL[i][0]].m.position, B = balls[FL[i][1]].m.position, f = pt[j], side = (i % 2 ? 1 : -1) * 1.2, mid = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5).add(new THREE.Vector3(side, side, (i - 4) * 0.4)); const p = new THREE.Vector3().copy(A).multiplyScalar((1 - f) ** 2).addScaledVector(mid, 2 * f * (1 - f)).addScaledVector(B, f * f); pp[j * 3] = p.x; pp[j * 3 + 1] = p.y; pp[j * 3 + 2] = p.z; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; if (Math.random() < 0.2) paintLabels();
  }
  for (let i = 0; i < (mode === 'poster' ? 90 : 1); i++) update(1 / 30);
  return sim({ st, P, action(a) { if (a === 'reset') { air = 875; extraLand = extraOcean = 0; years = 0; } if (a === 'zero') P.emit = 0; if (a === 'today') P.emit = 10; if (a === 'double') P.emit = 20; paintLabels(); },
    step(dt) { if (mode !== 'poster') update(dt); },
    readouts: () => { const ex = air - 590; return [['CO₂ in the air', fmt(air / 2.124, 0) + ' ppm'], ['Human emissions', fmt(P.emit, 1) + ' GtC per year'], ['Taken up by land + ocean', fmt(0.02 * ex, 1) + ' GtC per year'], ['Model years from today', fmt(years, 0)], ['Pre-industrial', '≈ 280 ppm']]; } });
}
