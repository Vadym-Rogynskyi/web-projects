// Airfoil — a wing turns the air downward and the air pushes back up. Streamlines here come from potential flow
// around a cambered aerofoil (the Joukowski transform with the Kutta condition), so the faster flow over the top and
// the lift both follow real theory: lift coefficient ≈ 2π·sin(α + camber angle), until the wing stalls near 15°.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { alpha: 6, camber: 0.08, speed: 60, ...params };
  const st = stage(canvas, mode, { clear: 0x081018, cam: { radius: 13, posterRadius: 11, phi: 1.35, theta: 0.12, auto: 0.0 }, hemi: [0xffffff, 0x203040, 1.2], sun: [0xffffff, 1.4, 5, 10, 8] });
  const { scene } = st; const a0 = 1, mu = () => [-0.08, P.camber]; const rad = Math.PI / 180;
  // complex helpers
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const J = (z) => { const iz = cd([1, 0], z); return [z[0] + iz[0], z[1] + iz[1]]; };
  let wing = null, R = 1, beta = 0;
  function geom() { const [mx, my] = mu(); R = Math.hypot(1 - mx, my); beta = Math.asin(my / R); const pts = []; for (let i = 0; i <= 160; i++) { const th = i / 160 * Math.PI * 2; const z = [mx + R * Math.cos(th), my + R * Math.sin(th)]; const w = J(z); pts.push(new THREE.Vector2(w[0], w[1])); }
    if (wing) scene.remove(wing); const sh = new THREE.Shape(pts); wing = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }).translate(0, 0, -1.5), new THREE.MeshStandardMaterial({ color: 0xd8dee8, metalness: 0.5, roughness: 0.3 })); scene.add(wing); wing.rotation.z = -P.alpha * rad; }
  // velocity in physical plane: w = J(z); dw/dz = 1 - 1/z²; complex potential F(z) = U[(z-μ)e^{-iα} + R² e^{iα}/(z-μ)] + iΓ/(2π) ln(z-μ)
  function vel(wx, wy) { const al = P.alpha * rad; let z = solveZ([wx, wy]); if (!z) return null; const [mx, my] = mu(); const zz = [z[0] - mx, z[1] - my]; const e1 = [Math.cos(-al), Math.sin(-al)], e2 = [Math.cos(al), Math.sin(al)]; const G = 4 * Math.PI * R * Math.sin(al + beta);
    const dF = [e1[0], e1[1]]; const t = cd(cm([R * R, 0], e2), cm(zz, zz)); dF[0] -= t[0]; dF[1] -= t[1]; const tg = cd([0, G / (2 * Math.PI)], zz); dF[0] += tg[0]; dF[1] += tg[1]; const iz2 = cd([1, 0], cm(z, z)); const dw = [1 - iz2[0], -iz2[1]]; const v = cd(dF, dw); return [v[0], -v[1]]; }
  function solveZ(w) { // invert Joukowski: z = (w ± sqrt(w²-4))/2, choose |z-μ| ≥ R
    const w2 = cm(w, w); const s = [w2[0] - 4, w2[1]]; const r = Math.hypot(s[0], s[1]), ph = Math.atan2(s[1], s[0]) / 2; const sq = [Math.sqrt(r) * Math.cos(ph), Math.sqrt(r) * Math.sin(ph)]; const [mx, my] = mu(); const c1 = [(w[0] + sq[0]) / 2, (w[1] + sq[1]) / 2], c2 = [(w[0] - sq[0]) / 2, (w[1] - sq[1]) / 2]; const d1 = Math.hypot(c1[0] - mx, c1[1] - my), d2 = Math.hypot(c2[0] - mx, c2[1] - my); const z = d1 >= d2 ? c1 : c2; return Math.max(d1, d2) < R ? null : z; }
  const NP = 1400, parts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), NP); parts.frustumCulled = false; scene.add(parts); const pp = [];
  const spawn = (p, x) => { p.x = x ?? -6 - Math.random() * 2; p.y = (Math.random() - 0.5) * 6; p.z = [-1.2, -0.4, 0.4, 1.2][Math.floor(Math.random() * 4)]; };
  for (let i = 0; i < NP; i++) { const p = {}; spawn(p, -6 + Math.random() * 12); pp.push(p); }
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1.8), 2, 0x3aff8a, 0.5, 0.3); scene.add(arrow);
  geom(); const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const cl = () => { const al = P.alpha; const ideal = 2 * Math.PI * Math.sin(al * rad + beta); return al > 15 ? ideal * Math.max(0.35, 1 - (al - 15) * 0.09) : ideal; };
  return sim({ st, P, set() { geom(); },
    step(dt) { const al = P.alpha * rad, ca = Math.cos(-al), sa = Math.sin(-al), stall = P.alpha > 15; pp.forEach((p, i) => { // rotate into wing frame (wing at angle α ≡ flow at α)
        const wx = p.x, wy = p.y; const v = vel(wx * Math.cos(al) - wy * Math.sin(al), wx * Math.sin(al) + wy * Math.cos(al)); let vx = 1, vy = 0; if (v) { vx = v[0] * Math.cos(-al) - v[1] * Math.sin(-al); vy = v[0] * Math.sin(-al) + v[1] * Math.cos(-al); } else { spawn(p); }
        if (stall && p.x > 0 && p.y > -0.2 && p.y < 1.5) { vx *= 0.4; vy += (Math.random() - 0.5) * 2; }
        const sp = Math.hypot(vx, vy); p.x += vx * dt * 1.6; p.y += vy * dt * 1.6; if (p.x > 6 || Math.abs(p.y) > 3.5 || !isFinite(p.x)) spawn(p); m4.makeTranslation(p.x, p.y, p.z); parts.setMatrixAt(i, m4); col.setHSL(0.62 - Math.min(0.62, (sp - 0.6) * 0.6), 0.9, 0.6); parts.setColorAt(i, col); });
      parts.instanceMatrix.needsUpdate = true; parts.instanceColor.needsUpdate = true; arrow.setLength(Math.max(0.2, cl() * 1.4), 0.5, 0.3); },
    action(a) { if (a === 'cruise') P.alpha = 3; if (a === 'climb') P.alpha = 10; if (a === 'stall') P.alpha = 18; if (a === 'flat') { P.camber = 0; geom(); } if (a === 'curved') { P.camber = 0.15; geom(); } },
    readouts: () => { const L = 0.5 * 1.225 * P.speed ** 2 * cl(); return [['Angle of attack', fmt(P.alpha, 1) + '°' + (P.alpha > 15 ? ' (stalled!)' : '')], ['Lift coefficient C_L', fmt(cl(), 2)], ['Lift per m² of wing', fmt(L, 0) + ' N at ' + fmt(P.speed, 0) + ' m/s'], ['Zero-lift angle', fmt(-beta / rad, 1) + '° (from camber)'], ['Colour', 'blue slow · orange fast']]; } });
}
