// A turbofan in cutaway. The big fan pushes most air around the core (bypass), which gives most of the thrust quietly
// and efficiently. The rest is squeezed by the compressor stages, burned with fuel in the combustor (~2000 °C),
// expands through the turbine (which drives fan and compressor on shared shafts) and leaves through the nozzle.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { throttle: 0.7, bypass: 9, cut: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x0a0b0e, cam: { radius: 19, posterRadius: 15, phi: 1.2, theta: 0.9, auto: 0.015 }, hemi: [0xdfe8ff, 0x202020, 1.0], sun: [0xffffff, 1.6, 10, 14, 8] });
  const { scene } = st; const metal = (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide });
  const eng = new THREE.Group(); eng.rotation.z = -Math.PI / 2; scene.add(eng); // engine axis = x (after rotation y→x)
  const pts = [[2.6, -4], [2.75, -2], [2.6, 1], [2.1, 3.2]].map(([r, y]) => new THREE.Vector2(r, y)); const nacelle = new THREE.Mesh(new THREE.LatheGeometry(pts, 64, 0, Math.PI * 1.25), metal(0xb8c0cc)); nacelle.rotation.y = Math.PI * 0.4; eng.add(nacelle);
  const corePts = [[0.4, -3], [1.35, -2.4], [1.5, -1], [1.35, 1], [1.2, 2.6], [0.8, 4.2]].map(([r, y]) => new THREE.Vector2(r, y)); const core = new THREE.Mesh(new THREE.LatheGeometry(corePts, 64, 0, Math.PI * 1.25), metal(0x8a92a0)); core.rotation.y = Math.PI * 0.4; eng.add(core);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7.5, 16), metal(0xd0d0d0)); eng.add(shaft);
  function rotor(n, r0, r1, y, col, tw) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, r1 - r0), new THREE.MeshStandardMaterial({ color: col, metalness: 0.7, roughness: 0.3 })); b.position.set(0, 0, (r0 + r1) / 2); b.rotation.z = tw; const h = new THREE.Group(); h.rotation.y = i / n * Math.PI * 2; h.add(b); g.add(h); } g.position.y = y; eng.add(g); return g; }
  const fan = rotor(22, 0.4, 2.5, -3.2, 0xc8d0dc, 0.5), comps = [-1.8, -1.3, -0.8, -0.3].map((y, i) => rotor(30, 0.45, 1.3 - i * 0.07, y, 0x9aa8bc, 0.6)), turbs = [2.1, 2.6, 3.1].map((y, i) => rotor(36, 0.45, 1.1 + i * 0.05, y, 0xd8a070, -0.6));
  const flame = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.28, 16, 48), new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })); flame.rotation.x = Math.PI / 2; flame.position.y = 0.8; eng.add(flame); const fl = new THREE.PointLight(0xff7a2a, 6, 6); fl.position.y = 0.8; eng.add(fl);
  const MAX = 2600, geo = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const air = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); air.frustumCulled = false; scene.add(air);
  const parts = Array.from({ length: MAX }, () => ({ x: -6 - Math.random() * 6, r: Math.random(), a: Math.random() * 6.283, core: false }));
  const c = new THREE.Color(); let rot = 0;
  function step(dt) { const th = P.throttle, spd = 2 + 10 * th; rot += dt * (4 + 26 * th); fan.rotation.y = rot; comps.forEach((g) => (g.rotation.y = rot * 2.2)); turbs.forEach((g) => (g.rotation.y = rot * 2.2)); flame.material.opacity = 0.15 + 0.75 * th; fl.intensity = 1 + 10 * th; nacelle.visible = core.visible = true; nacelle.rotation.y = P.cut ? Math.PI * 0.4 : 0; nacelle.geometry.parameters;
    const fc = 1 / (1 + P.bypass);
    parts.forEach((p, i) => { if (p.x < -4.2) { p.core = p.r < Math.sqrt(fc) * 1.2 && Math.random() < 0.9 ? true : p.r < Math.sqrt(fc); } const inCore = p.core; let R, T; if (inCore) { const x = p.x; R = x < -2.4 ? 0.5 + 0.8 * p.r : x < 0.5 ? 0.5 + (0.75 - 0.25 * Math.min(1, (x + 2.4) / 2.9)) * p.r : 0.55 + 0.5 * p.r; T = x < -2.4 ? 0 : x < 0.5 ? (x + 2.4) / 2.9 * 0.35 : x < 1.3 ? 1 : Math.max(0.45, 1 - (x - 1.3) / 6); p.x += dt * spd * (x > 0.5 ? 2.2 : 1); } else { R = 1.6 + 0.85 * p.r; T = 0; p.x += dt * spd * 1.3; } if (p.x > 9) { p.x = -6 - Math.random() * 3; p.r = Math.random(); }
      pos[i * 3] = p.x; pos[i * 3 + 1] = R * Math.cos(p.a); pos[i * 3 + 2] = R * Math.sin(p.a); if (inCore) c.setHSL(0.6 - 0.6 * Math.min(1, T), 1, 0.45 + 0.25 * T); else c.setHSL(0.55, 0.8, 0.55); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; }
  step(0.01); if (mode === 'poster') for (let k = 0; k < 80; k++) step(0.03);
  return sim({ st, P, step(dt) { if (mode !== 'poster') step(dt); },
    action(a) { if (a === 'idle') P.throttle = 0.15; if (a === 'cruise') P.throttle = 0.7; if (a === 'takeoff') P.throttle = 1; if (a === 'lowbp') P.bypass = 1; if (a === 'highbp') P.bypass = 12; },
    readouts: () => { const th = P.throttle; return [['Throttle', fmt(th * 100, 0) + '%'], ['Fan speed', fmt(800 + 2600 * th, 0) + ' rpm'], ['Bypass ratio', fmt(P.bypass, 1) + ' : 1'], ['Combustor', fmt(900 + 1100 * th, 0) + ' °C'], ['Core pressure ratio', fmt(10 + 40 * th, 0) + ' : 1'], ['Thrust (large turbofan)', fmt(30 + 400 * th, 0) + ' kN']]; } });
}
